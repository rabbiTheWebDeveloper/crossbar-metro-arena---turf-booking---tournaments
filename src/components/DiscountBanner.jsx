'use client';
import React, { useMemo } from 'react';
import Link from 'next/link';
import { Pencil, Tag } from 'lucide-react';
import { useArena, todayDhaka } from '../context/ArenaContext';
import { discountSummary } from '../lib/pricing';

const LOOKS = {
    // light text on the dark pages, dark text on the home page's paper and neon surfaces
    site: { box: 'border border-emerald-500/40 bg-emerald-500/10 text-fg', label: 'text-emerald-300', headline: 'font-display font-black', edit: 'text-emerald-300 hover:text-fg' },
    neon: { box: 'bg-neon text-ink shadow-lg shadow-black/30', label: 'text-ink', headline: 'font-bigs font-bold', edit: 'text-paper hover:text-neon' },
    ink: { box: 'theme-dark bg-ink text-paper', label: 'text-neon', headline: 'font-bigs font-bold', edit: 'text-ink hover:text-pitch' }
};

/**
 * The running (or upcoming) discount, for the public pages. Staff who may change prices also get a link to
 * the editor; with no discount to show, that link is all that renders.
 */
export function DiscountBanner({ look = 'site', className = '' }) {
    const { pricing, can } = useArena();
    const summary = useMemo(() => discountSummary(pricing, todayDhaka()), [pricing]);
    const canEdit = can('pricing');
    if (!summary && !canEdit) return null;
    const style = LOOKS[look];
    return (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${className}`}>
            {summary ? (
                <div className={`inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl px-4 py-2.5 ${style.box}`}>
                    <span className={`text-[12px] font-semibold uppercase tracking-[0.12em] ${style.label}`}>{summary.label}</span>
                    <span className={`text-[22px] uppercase leading-none ${style.headline}`}>{summary.headline}</span>
                    <span className="basis-full text-[13px] leading-snug">{summary.detail}</span>
                </div>
            ) : null}
            {canEdit ? (
                <Link href="/admin/slot-pricing#discount" className={`inline-flex items-center gap-1.5 text-[13px] font-semibold underline underline-offset-4 ${style.edit}`}>
                    {summary ? <Pencil className="h-3.5 w-3.5" /> : <Tag className="h-3.5 w-3.5" />}
                    <span>{summary ? 'Edit discount' : 'Add a discount'}</span>
                </Link>
            ) : null}
        </div>
    );
}
