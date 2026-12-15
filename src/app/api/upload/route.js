import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/apiAuth';
import cloudinary, { isCloudinaryConfigured } from '@/utlis/cloudinary';

export const runtime = 'nodejs';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
]);
const ALLOWED_FOLDERS = new Set(['gallery', 'products', 'events', 'general']);

function uploadBufferToCloudinary(buffer, options) {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
            if (err) return reject(err);
            resolve(result);
        });
        stream.end(buffer);
    });
}

export async function POST(request) {
    try {
        const { denied } = await requirePermission(request, ['gallery', 'products', 'events', 'settings']);
        if (denied) return denied;

        if (!isCloudinaryConfigured()) {
            return NextResponse.json(
                { error: 'Cloudinary is not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.' },
                { status: 503 }
            );
        }

        let formData;
        try {
            formData = await request.formData();
        } catch {
            return NextResponse.json({ error: 'Invalid upload request. Expected multipart/form-data.' }, { status: 400 });
        }

        const file = formData.get('file');
        if (!file || typeof file.arrayBuffer !== 'function') {
            return NextResponse.json({ error: 'Please select an image file to upload.' }, { status: 400 });
        }

        const mimeType = String(file.type || '').toLowerCase();
        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
            return NextResponse.json(
                { error: 'Unsupported file type. Please upload a JPG, PNG, WebP, GIF, or AVIF image.' },
                { status: 400 }
            );
        }

        const fileSize = Number(file.size || 0);
        if (fileSize <= 0) {
            return NextResponse.json({ error: 'Uploaded image file is empty.' }, { status: 400 });
        }
        if (fileSize > MAX_FILE_BYTES) {
            return NextResponse.json(
                { error: 'Image is too large. Maximum allowed size is 10 MB.' },
                { status: 400 }
            );
        }

        const requestedFolder = String(formData.get('folder') || 'general').trim().toLowerCase();
        const safeFolder = ALLOWED_FOLDERS.has(requestedFolder) ? requestedFolder : 'general';

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const result = await uploadBufferToCloudinary(buffer, {
            folder: `crossbar/${safeFolder}`,
            resource_type: 'image',
            unique_filename: true,
            overwrite: false,
            transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        });

        return NextResponse.json({
            success: true,
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
        });
    } catch (err) {
        console.error('POST /api/upload error:', err);
        const msg = err?.message || 'Image upload failed. Please try again.';
        return NextResponse.json({ error: msg }, { status: 500 });
    }
}
