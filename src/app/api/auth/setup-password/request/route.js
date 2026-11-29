import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/apiAuth';
import { parseLoginIdentifier } from '@/service/auth-service';
import { requestAccountSetup } from '@/service/account-setup-service';

/**
 * POST /api/auth/setup-password/request
 * Body: { identifier } (mobile number or email used for a booking)
 * Sends a 6-digit code so a customer who booked without an account can set a password.
 */
export async function POST(request) {
    try {
        const ipLimited = rateLimit(request, 'setup-pw-ip', 10, 15 * 60 * 1000);
        if (ipLimited) return ipLimited;

        const body = await request.json().catch(() => ({}));
        const identifier = typeof body.identifier === 'string' ? body.identifier : '';
        const parsed = parseLoginIdentifier(identifier);
        if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });

        // At most 3 codes per number every 15 minutes (each one costs an SMS)
        const idLimited = rateLimit(request, 'setup-pw-id', 3, 15 * 60 * 1000, parsed.value);
        if (idLimited) return idLimited;

        const result = await requestAccountSetup(identifier);
        if (!result.ok) return NextResponse.json({ error: result.error, code: result.code }, { status: result.status });
        return NextResponse.json({ success: true, message: result.message, channel: result.channel, expiresInMinutes: result.expiresInMinutes });
    } catch (err) {
        console.error('Setup password request error:', err);
        return NextResponse.json({ error: 'Could not send the code right now. Please try again.' }, { status: 500 });
    }
}
