import { Investor } from '@/models/investor-model';
import { isObjectId, cleanPhone } from '@/lib/apiAuth';

/**
 * Resolve which Investor record belongs to a logged-in user: userId link first, exact phone second.
 * The caller must have connected to the database already.
 */
export async function findInvestorForUser(user) {
    if (!user) return null;
    const uid = user.userId || user.id;
    let inv = null;
    if (isObjectId(uid)) inv = await Investor.findOne({ userId: String(uid) });
    if (!inv && user.phone) {
        const phone = cleanPhone(user.phone);
        const all = await Investor.find({ phone: { $exists: true, $ne: '' } });
        inv = all.find(i => cleanPhone(i.phone) === phone) || null;
    }
    return inv;
}

/**
 * Make sure an investor login account has a matching Investor (partner) record.
 * - An existing record for this account (userId, then phone) is linked to it if it is not linked yet.
 * - Otherwise a new partner record is created with 0% share and no capital, for the admin to fill in on
 *   the Investors page (0% keeps the active share total valid).
 * Returns { investor, created, linked }, or null when the account is not an investor.
 * The caller must have connected to the database already.
 */
export async function ensureInvestorForUser(userDoc) {
    if (!userDoc || userDoc.role !== 'investor') return null;
    const userId = String(userDoc._id || userDoc.id || '');
    const existing = await findInvestorForUser({ id: userId, phone: userDoc.phone });
    if (existing) {
        if (existing.userId === userId) return { investor: existing, created: false, linked: false };
        if (existing.userId && isObjectId(existing.userId)) {
            // Already belongs to another login: leave it alone rather than steal it
            return { investor: existing, created: false, linked: false };
        }
        existing.userId = userId;
        if (!existing.email && userDoc.email) existing.email = String(userDoc.email).trim().toLowerCase();
        await existing.save();
        return { investor: existing, created: false, linked: true };
    }
    const investor = await Investor.create({
        name: userDoc.name,
        phone: cleanPhone(userDoc.phone) || userDoc.phone,
        email: String(userDoc.email || '').trim().toLowerCase(),
        sharePercentage: 0,
        capitalInvested: 0,
        userId,
        status: 'active'
    });
    return { investor, created: true, linked: false };
}

/** Short note for the admin about what ensureInvestorForUser did. */
export function investorSyncNote(result) {
    if (!result) return '';
    if (result.created) return ' An investor partner record was also created (0% share): set the share and capital on the Investors page.';
    if (result.linked) return ' It was linked to the existing investor partner record with the same mobile number.';
    return '';
}
