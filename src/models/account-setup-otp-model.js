import mongoose, { Schema } from 'mongoose';
import { AUDIT_SCHEMA_FIELDS } from '../lib/audit.js';

/**
 * One-time codes for "first time? set your password": a customer who has booked (so they are in the customer
 * list) but has no login account proves they own the mobile number or email, then chooses a password.
 * Only the SHA-256 hash of the code is stored. Expired codes are purged automatically.
 */
const AccountSetupOtpSchema = new Schema({
    // Mobile number of the customer the new account is for (the account's identity)
    phone: { type: String, required: true, trim: true, index: true },
    channel: { type: String, enum: ['sms', 'email'], required: true },
    // Where the code was sent (phone number or email address)
    destination: { type: String, required: true, trim: true, lowercase: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    // Audit trail (userId is filled with the new account's id once the code is used)
    ...AUDIT_SCHEMA_FIELDS
}, { timestamps: true });

AccountSetupOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
AccountSetupOtpSchema.index({ phone: 1, createdAt: -1 });

export const AccountSetupOtp = mongoose.models.AccountSetupOtp || mongoose.model('AccountSetupOtp', AccountSetupOtpSchema);
export default AccountSetupOtp;
