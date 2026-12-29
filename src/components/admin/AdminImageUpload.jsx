'use client';

import React, { useRef, useState } from 'react';
import { Upload, Loader2, X, Image as ImageIcon, Link2, CheckCircle2 } from 'lucide-react';

/** Vercel rejects request bodies over 4.5 MB, and many phone photos are bigger, so large ones are shrunk in the browser first. */
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const SHRINK_ABOVE_BYTES = 1.5 * 1024 * 1024;
const MAX_SIDE = 2400;

const encode = (canvas, type) => new Promise(resolve => canvas.toBlob(resolve, type, 0.86));

/** A copy of the photo at most 2400px on its longest side, or the file itself when it is small, animated or cannot be read. */
async function shrinkPhoto(file) {
    if (file.size <= SHRINK_ABOVE_BYTES || file.type === 'image/gif') return file;
    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        let blob = await encode(canvas, 'image/webp');
        // Safari cannot write WebP and returns a PNG; use JPEG there, which has no transparency to lose for a JPEG photo
        if (blob?.type !== 'image/webp' && file.type === 'image/jpeg') blob = await encode(canvas, 'image/jpeg');
        return blob && blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
    } catch {
        return file;
    }
}

export function AdminImageUpload({
    label = 'Image',
    value = '',
    onChange,
    folder = 'general',
    required = false,
    placeholder = 'https://res.cloudinary.com/...',
    helperText = '',
    aspectClass = 'aspect-video',
    accent = 'emerald',
}) {
    const fileInputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [error, setError] = useState('');
    const [uploadedJustNow, setUploadedJustNow] = useState(false);
    const [previewFailed, setPreviewFailed] = useState(false);

    const accentBorder = accent === 'lime'
        ? 'border-lime-400/50 bg-lime-400/5'
        : 'border-emerald-500/50 bg-emerald-500/5';
    const accentText = accent === 'lime' ? 'text-lime-400' : 'text-emerald-400';
    const accentFocus = accent === 'lime' ? 'focus:border-lime-400' : 'focus:border-emerald-500';

    const uploadFile = async (file) => {
        if (!file) return;
        setError('');
        setUploadedJustNow(false);

        if (!file.type || !file.type.startsWith('image/')) {
            setError('Please select a valid image file (JPG, PNG, WebP, GIF, or AVIF).');
            return;
        }
        setUploading(true);
        try {
            const photo = await shrinkPhoto(file);
            if (photo.size > MAX_UPLOAD_BYTES) throw new Error('This picture is still over 4 MB. Please save a smaller copy and try again.');
            const body = new FormData();
            body.append('file', photo);
            body.append('folder', folder);

            const res = await fetch('/api/upload', {
                method: 'POST',
                body,
                credentials: 'same-origin',
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.url) {
                throw new Error(data.error || 'Upload failed. Please try again.');
            }
            setPreviewFailed(false);
            setUploadedJustNow(true);
            onChange?.(data.url);
        } catch (err) {
            setError(err?.message || 'Upload failed. Please try again.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) uploadFile(file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setDragOver(false);
        if (uploading) return;
        const file = e.dataTransfer?.files?.[0];
        if (file) uploadFile(file);
    };

    const handleClear = () => {
        setError('');
        setUploadedJustNow(false);
        setPreviewFailed(false);
        onChange?.('');
    };

    const trimmedUrl = String(value || '').trim();

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <label className="font-bold text-slate-300">
                    {label} {required ? '*' : <span className="text-slate-500 font-normal">optional</span>}
                </label>
                {uploadedJustNow && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded to Cloudinary
                    </span>
                )}
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={handleFileChange}
                className="hidden"
            />

            {/* Drag-and-drop upload zone */}
            <div
                onDragOver={(e) => { e.preventDefault(); if (!uploading) setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => { if (!uploading) fileInputRef.current?.click(); }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
                        e.preventDefault();
                        fileInputRef.current?.click();
                    }
                }}
                className={`rounded-2xl border border-dashed p-3.5 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    dragOver
                        ? accentBorder
                        : 'border-white/15 bg-[#080d12]/80 hover:border-white/30 hover:bg-white/[0.03]'
                } ${uploading ? 'opacity-70 pointer-events-none' : ''}`}
            >
                <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 ${accentText}`}>
                        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                            {uploading ? 'Uploading image to Cloudinary…' : trimmedUrl ? 'Click or drop a new image to replace' : 'Click to upload or drag & drop'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                            JPG, PNG, WebP, GIF or AVIF. Large photos are made smaller for you.
                        </div>
                    </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-white text-[11px] font-bold shrink-0">
                    {uploading ? 'Uploading…' : 'Browse'}
                </span>
            </div>

            {error && (
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px]">
                    {error}
                </div>
            )}

            {/* Preview */}
            {trimmedUrl && (
                <div className="p-2 rounded-2xl bg-black/60 border border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-mono text-slate-400 inline-flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" /> Preview
                        </span>
                        <button
                            type="button"
                            onClick={handleClear}
                            className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                            <X className="w-3 h-3" /> Remove
                        </button>
                    </div>
                    <div className={`relative ${aspectClass} max-h-48 w-full rounded-xl overflow-hidden bg-slate-900 border border-white/5 flex items-center justify-center`}>
                        {previewFailed ? (
                            <span className="text-[11px] text-rose-300 px-3 text-center">
                                Could not load this image. Check that the URL is public.
                            </span>
                        ) : (
                            <img
                                src={trimmedUrl}
                                alt="Preview"
                                className="w-full h-full object-cover"
                                onError={() => setPreviewFailed(true)}
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Manual URL input (kept for flexibility + shows uploaded Cloudinary URL) */}
            <div className="relative">
                <Link2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                    type="url"
                    required={required}
                    value={value}
                    onChange={(e) => {
                        setError('');
                        setUploadedJustNow(false);
                        setPreviewFailed(false);
                        onChange?.(e.target.value);
                    }}
                    placeholder={placeholder}
                    className={`w-full bg-[#080d12] border border-white/10 ${accentFocus} rounded-xl py-2 pl-8 pr-3 text-white text-[12px] font-mono outline-none`}
                />
            </div>

            {helperText && (
                <p className="text-[11px] text-slate-500">{helperText}</p>
            )}
        </div>
    );
}

export default AdminImageUpload;
