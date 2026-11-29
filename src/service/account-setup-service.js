import crypto from 'crypto';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/user-model';
import { Customer } from '@/models/customer-model';
import { Booking } from '@/models/booking-model';
import { AccountSetupOtp } from '@/models/account-setup-otp-model';
import { syncCustomerFromUser } from '@/lib/customers';
import { parseLoginIdentifier, maskEmail } from '@/service/auth-service';
import { getSmsConfig, sendSms } from '@/service/sms-service';
import { isDeliverableEmail, isMailConfigured, sendEmailOtp } from '@/utils/mail';

/**
 * "First time? Set your password."
 * People who booked a slot (at the counter, online as a guest, a fixed slot, a tournament entry...) are in the
 * customer list but have no login account. They prove they own the mobile number (SMS code) or email (email
 * code), choose a password, and get a customer (player) login linked to their customer record. After that they
 * sign in like everyone else with mobile number or email + password.
 *
 * Investor, staff and admin logins are still created only by an admin.
 */

const OTP_RE = /^\d{6}$/;
const OTP_TTL_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const NAME_RE = /[\p{L}]/u; // a real name has at least one letter (customer names default to the phone number)

const generateCode = () => String(crypto.randomInt(100000, 1000000));
const hashCode = (code) => crypto.createHash('sha256').update(String(code), 'utf8').digest('hex');
const sameHash = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length
    && crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
const maskPhone = (p) => (p && p.length >= 11 ? `${p.slice(0, 3)}*****${p.slice(-3)}` : p);
const fail = (status, error, code) => ({ ok: false, status, error, code });

/** Is there already a login account for this mobile number or email? */
async function existingAccount(parsed) {
    if (parsed.type === 'phone') return User.findOne({ phone: parsed.value }).select('_id disabled');
    return User.findOne({ email: parsed.value }).select('_id disabled');
}

/**
 * The customer behind a mobile number or email, if they have dealt with the arena: the customer list first,
 * then any real booking under that mobile number (bookings older than the customer list).
 * Returns { phone, name, email } or null.
 */
export async function findSetupCustomer(parsed) {
    await connectToDatabase();
    if (parsed.type === 'email') {
        const c = await Customer.findOne({ email: parsed.value }).select('phone name email').lean();
        return c ? { phone: c.phone, name: c.name, email: c.email || '' } : null;
    }
    const c = await Customer.findOne({ phone: parsed.value }).select('phone name email').lean();
    if (c) return { phone: c.phone, name: c.name, email: c.email || '' };
    const b = await Booking.findOne({
        captainPhone: parsed.value,
        paymentStatus: { $ne: 'pending_payment' },
        notes: { $not: /^Gateway init failed/ }
    }).sort({ createdAt: -1 }).select('captainName captainPhone').lean();
    return b ? { phone: parsed.value, name: b.captainName || '', email: '' } : null;
}

/** For the login form: true when this identifier has bookings but no account yet. */
export async function needsAccountSetup(identifier) {
    const parsed = parseLoginIdentifier(identifier);
    if (parsed.error) return false;
    await connectToDatabase();
    if (await existingAccount(parsed)) return false;
    return Boolean(await findSetupCustomer(parsed));
}

/** Step 1: send a 6-digit code to the customer's mobile (SMS) or email. */
export async function requestAccountSetup(identifier) {
    const parsed = parseLoginIdentifier(identifier);
    if (parsed.error) return fail(400, parsed.error);
    await connectToDatabase();

    if (await existingAccount(parsed)) {
        return fail(409, 'You already have an account. Sign in with your password, or use "Forgot password?" to set a new one.', 'has_account');
    }
    const customer = await findSetupCustomer(parsed);
    if (!customer) {
        return fail(404, parsed.type === 'phone'
            ? 'We could not find any booking with this mobile number. Create a new customer account instead.'
            : 'We could not find a customer with this email. Try the mobile number you booked with, or create a new account.', 'not_found');
    }

    // Pick how to deliver the code: what they typed first, the other channel as a fallback
    const sms = await getSmsConfig();
    const mailOk = isMailConfigured();
    const customerEmail = isDeliverableEmail(customer.email) ? customer.email.toLowerCase() : '';
    let channel = '';
    let destination = '';
    if (parsed.type === 'email' && mailOk) { channel = 'email'; destination = parsed.value; }
    else if (sms.configured) { channel = 'sms'; destination = customer.phone; }
    else if (mailOk && customerEmail) { channel = 'email'; destination = customerEmail; }

    const devFallback = !channel && process.env.NODE_ENV !== 'production';
    if (!channel && !devFallback) {
        return fail(503, 'We cannot send verification codes right now. Please contact the arena desk on WhatsApp to set up your login.', 'no_channel');
    }

    const code = generateCode();
    await AccountSetupOtp.deleteMany({ phone: customer.phone, usedAt: null });
    await AccountSetupOtp.create({
        phone: customer.phone,
        channel: channel || 'sms',
        destination: destination || customer.phone,
        codeHash: hashCode(code),
        expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000),
        createdBy: 'Account setup',
        updatedBy: 'Account setup'
    });

    if (devFallback) {
        // Development only: no SMS gateway or mail server is configured, so print the code for testing.
        console.warn(`[ACCOUNT SETUP] Dev code for ${customer.phone}: ${code} (no SMS or email delivery configured)`);
        return { ok: true, status: 200, channel: 'dev', expiresInMinutes: OTP_TTL_MINUTES, message: 'Development mode: the code was printed in the server console (no SMS or email is configured).' };
    }

    const name = NAME_RE.test(customer.name || '') ? customer.name : 'there';
    if (channel === 'sms') {
        const res = await sendSms({
            to: customer.phone,
            msg: `Crossbar Metro Arena: ${code} is your code to set your account password. Valid for ${OTP_TTL_MINUTES} minutes. Do not share it.`,
            logMeta: false // never store a login code in the SMS log
        });
        if (!res.ok) {
            await AccountSetupOtp.deleteMany({ phone: customer.phone, usedAt: null });
            return fail(502, 'The SMS could not be sent right now. Please try again in a minute or contact the arena desk.', 'send_failed');
        }
        return { ok: true, status: 200, channel, expiresInMinutes: OTP_TTL_MINUTES, message: `We sent a 6-digit code by SMS to ${maskPhone(customer.phone)}. It is valid for ${OTP_TTL_MINUTES} minutes.` };
    }

    try {
        await sendEmailOtp({ toEmail: destination, fullName: name, code, expiresInMinutes: OTP_TTL_MINUTES, purpose: 'account-setup' });
    } catch (err) {
        console.error('[ACCOUNT SETUP] Email failed:', err?.message || err);
        await AccountSetupOtp.deleteMany({ phone: customer.phone, usedAt: null });
        return fail(502, 'The email could not be sent right now. Please try again in a minute or contact the arena desk.', 'send_failed');
    }
    return { ok: true, status: 200, channel, expiresInMinutes: OTP_TTL_MINUTES, message: `We sent a 6-digit code to ${maskEmail(destination)}. It is valid for ${OTP_TTL_MINUTES} minutes.` };
}

/**
 * Step 2: check the code and create the customer login with the chosen password.
 * Body: { identifier, code, password, name? } -> { ok, identifier } (the client then signs in normally).
 */
export async function confirmAccountSetup({ identifier, code, password, name }) {
    const parsed = parseLoginIdentifier(identifier);
    if (parsed.error) return fail(400, parsed.error);
    const cleanCode = String(code || '').replace(/\s+/g, '');
    if (!OTP_RE.test(cleanCode)) return fail(400, 'Please enter the 6-digit code we sent you.');
    const pass = String(password || '');
    if (pass.length < 6) return fail(400, 'Password must be at least 6 characters long.');
    if (pass.length > 100) return fail(400, 'Password is too long.');
    const typedName = String(name || '').trim().replace(/\s+/g, ' ');
    if (typedName && (typedName.length < 2 || typedName.length > 100)) return fail(400, 'Name must be between 2 and 100 characters.');

    await connectToDatabase();
    if (await existingAccount(parsed)) {
        return fail(409, 'This account already has a password. Please sign in.', 'has_account');
    }
    const customer = await findSetupCustomer(parsed);
    if (!customer) return fail(400, 'Invalid or expired code. Please request a new one.');

    const otp = await AccountSetupOtp.findOne({ phone: customer.phone, usedAt: null }).sort({ createdAt: -1 });
    if (!otp || otp.expiresAt < new Date()) return fail(400, 'This code has expired. Please request a new one.', 'expired');
    if (otp.attempts >= MAX_OTP_ATTEMPTS) return fail(429, 'Too many wrong codes. Please request a new one.', 'too_many');
    if (!sameHash(otp.codeHash, hashCode(cleanCode))) {
        otp.attempts += 1;
        await otp.save();
        return fail(400, 'That code is not correct. Please check it and try again.', 'wrong_code');
    }

    const finalName = typedName || (NAME_RE.test(customer.name || '') ? customer.name.trim() : '');
    if (!finalName) return fail(400, 'Please enter your name to finish setting up your account.', 'name_required');

    // The phone number is the account identity, so a mobile number already taken by another login is a clash
    if (await User.findOne({ phone: customer.phone }).select('_id')) {
        return fail(409, 'This mobile number already has an account. Please sign in.', 'has_account');
    }

    otp.usedAt = new Date();
    await otp.save();

    const verifiedEmail = otp.channel === 'email' && isDeliverableEmail(otp.destination) ? otp.destination : '';
    const knownEmail = verifiedEmail || (isDeliverableEmail(customer.email) ? customer.email.toLowerCase() : '');
    const label = `${finalName} (Account setup)`;
    const user = new User({
        name: finalName,
        phone: customer.phone,
        password: pass, // hashed by the pre-save hook
        role: 'player',
        email: knownEmail || `${customer.phone}@bookcrossbar.com`,
        emailVerified: Boolean(verifiedEmail),
        emailVerifiedAt: verifiedEmail ? new Date() : null,
        disabled: false,
        createdBy: label,
        updatedBy: label
    });
    await user.save();
    await AccountSetupOtp.updateOne({ _id: otp._id }, { $set: { userId: String(user._id), updatedBy: label, updatedById: String(user._id) } });
    await syncCustomerFromUser(user, { source: 'signup', actor: user }); // links the existing customer record

    return {
        ok: true,
        status: 201,
        // Sign in with what they typed (mobile or email) so the next step is an ordinary login
        identifier: parsed.value,
        message: `Your password is set, ${finalName}. Signing you in…`
    };
}
