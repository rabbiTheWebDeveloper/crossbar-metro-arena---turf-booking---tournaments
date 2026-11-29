import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/apiAuth';
import { confirmAccountSetup } from '@/service/account-setup-service';

/**
 * POST /api/auth/setup-password/confirm
 * Body: { identifier, code, password, name? }
 * Checks the code and creates the customer login. The client then signs in with the new password.
 */
export async function POST(request) {
    try {
        const ipLimited = rateLimit(request, 'setup-pw-confirm-ip', 20, 15 * 60 * 1000);
        if (ipLimited) return ipLimited;

        const body = await request.json().catch(() => ({}));
        const result = await confirmAccountSetup({
            identifier: typeof body.identifier === 'string' ? body.identifier : '',
            code: body.code,
            password: body.password,
            name: body.name
        });
        if (!result.ok) return NextResponse.json({ error: result.error, code: result.code }, { status: result.status });
        return NextResponse.json({ success: true, message: result.message, identifier: result.identifier }, { status: 201 });
    } catch (err) {
        console.error('Setup password confirm error:', err);
        return NextResponse.json({ error: 'Could not set your password right now. Please try again.' }, { status: 500 });
    }
}
