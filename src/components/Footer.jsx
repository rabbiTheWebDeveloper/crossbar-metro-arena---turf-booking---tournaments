'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CrossbarLogo } from './CrossbarLogo';
import { Phone, Mail, Train, ArrowUp, Smartphone, MessageSquare, Facebook, Instagram, Clock, MapPin } from 'lucide-react';
import { useArena, cleanPhone } from '../context/ArenaContext';
import { GOOGLE_MAPS_URL, SLOT_COUNT } from '../data/initialData';
import { POLICY_LINKS } from '../data/policyLinks';
import { advanceOf, bdt } from '../lib/rateCard';
import { usesMainDesign } from './home/routes';

export const Footer = () => {
    const pathname = usePathname();
    const { setShowInstallModal, siteSettings, pricing, isVisitor, isAdmin, isInvestor, canAccessAdmin } = useArena();
    const scrollToTop = () => {
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const telHref = siteSettings.phone ? `tel:${cleanPhone(siteSettings.phone)}` : null;
    const year = new Date().getFullYear();
    const dashboards = [
        ...(!isVisitor && !isInvestor ? [{ href: '/customer', label: 'Customer Panel (passes, teams, post scores)' }] : []),
        ...(canAccessAdmin ? [{ href: '/admin', label: 'Admin Panel (bookings, pricing, expenses)' }] : []),
        ...(isAdmin || isInvestor ? [{ href: '/investor', label: 'Investor Dashboard (monthly reports)' }] : [])
    ];

    // Pages in the main design render their own footer (src/components/home/InfoSections.jsx)
    if (usesMainDesign(pathname)) return null;

    return (<footer className="bg-[#05080b] border-t border-white/10 pt-12 pb-24 md:pb-8 text-slate-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-white/10">
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block" aria-label="Crossbar Metro Arena home">
              <CrossbarLogo variant="stacked" size="md"/>
            </Link>
            <p className="text-slate-400 text-xs sm:text-sm max-w-sm leading-relaxed mt-2">
              {siteSettings.businessName || 'Crossbar Metro Arena'} is a floodlit outdoor football turf beside Uttara Metro Center, Dhaka. {SLOT_COUNT} daily 90-minute slots, bookable up to {pricing.bookingWindowDays || 60} days ahead with a {bdt(advanceOf(pricing))} online advance.
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 pt-1">
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <Train className="w-3.5 h-3.5"/>
                <span>{siteSettings.metroStation || 'Uttara Center Metro Station (MRT Line-6)'}</span>
              </span>
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => setShowInstallModal(true)} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-xs transition-colors cursor-pointer">
                <Smartphone className="w-3.5 h-3.5"/>
                <span>Install web app</span>
              </button>
              {siteSettings.facebookUrl && (<a href={siteSettings.facebookUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-bold text-xs transition-colors">
                  <Facebook className="w-3.5 h-3.5 text-sky-400"/>
                  <span>Facebook</span>
                </a>)}
              {siteSettings.instagramUrl && (<a href={siteSettings.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-bold text-xs transition-colors">
                  <Instagram className="w-3.5 h-3.5 text-pink-400"/>
                  <span>Instagram</span>
                </a>)}
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-white font-bold uppercase tracking-wider font-mono text-xs">Arena Pages</div>
            <ul className="space-y-0.5 md:space-y-2">
              <li><Link href="/" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Home</Link></li>
              <li><Link href="/booking" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors text-emerald-400 font-medium">Book a Slot ({SLOT_COUNT} slots · 90 min)</Link></li>
              <li><Link href="/booking-guide" lang="bn" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">বাংলা বুকিং গাইড</Link></li>
              <li><Link href="/results" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Match Results &amp; Standings</Link></li>
              <li><Link href="/matches" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Fixtures &amp; Squad Challenges</Link></li>
              <li><Link href="/events" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Events &amp; Tournaments</Link></li>
              <li><Link href="/shop" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Shop (reserve &amp; pick up)</Link></li>
              <li><Link href="/gallery" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Gallery</Link></li>
              <li><Link href="/about" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">About &amp; Price Table</Link></li>
              <li><Link href="/venue" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Venue &amp; Metro Guide</Link></li>
              <li><Link href="/turf-in-uttara" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Football Turf in Uttara</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="text-white font-bold uppercase tracking-wider font-mono text-xs">{dashboards.length ? 'Your Dashboards' : 'Your Account'}</div>
            <ul className="space-y-0.5 md:space-y-2">
              {dashboards.length === 0 ? (<>
                  <li><Link href="/login" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Log in</Link></li>
                  <li><Link href="/register" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Create a player account</Link></li>
                  <li><Link href="/booking" className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">Find my booking</Link></li>
                </>) : dashboards.map(d => (<li key={d.href}>
                  <Link href={d.href} className="inline-block py-1.5 md:py-0 hover:text-emerald-400 transition-colors">{d.label}</Link>
                </li>))}
              <li className="pt-2">
                <span className="text-[12px] text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400"/>
                  <span>{siteSettings.openingHours || 'Open daily'}</span>
                </span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="text-white font-bold uppercase tracking-wider font-mono text-xs">Turf Hotline</div>
            <ul className="space-y-1 md:space-y-2.5">
              {telHref && (<li>
                  <a href={telHref} className="flex items-center gap-2 py-1.5 md:py-0 hover:text-emerald-400 transition-colors text-white font-mono font-bold">
                    <Phone className="w-3.5 h-3.5 text-emerald-400"/>
                    <span>{siteSettings.phoneFormatted || siteSettings.phone}</span>
                  </a>
                </li>)}
              {siteSettings.whatsappUrl && (<li>
                  <a href={siteSettings.whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-1.5 md:py-0 text-[#25D366] hover:underline font-semibold">
                    <MessageSquare className="w-3.5 h-3.5"/>
                    <span>WhatsApp booking chat</span>
                  </a>
                </li>)}
              {siteSettings.email && (<li>
                  <a href={`mailto:${siteSettings.email}`} className="flex items-center gap-2 py-1.5 md:py-0 hover:text-emerald-400 transition-colors">
                    <Mail className="w-3.5 h-3.5 text-emerald-400"/>
                    <span>{siteSettings.email}</span>
                  </a>
                </li>)}
              {siteSettings.address && (<li>
                  <a href={siteSettings.googleMapsUrl || GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 text-[12px] text-slate-400 leading-relaxed py-1.5 hover:text-emerald-400">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5"/>
                    <span>{siteSettings.address}</span>
                  </a>
                </li>)}
            </ul>
          </div>
        </div>

        <nav aria-label="Policies" className="pt-6 flex flex-wrap justify-center sm:justify-start gap-x-6 gap-y-1 text-[13px]">
          {POLICY_LINKS.map(link => (<Link key={link.href} href={link.href} className="py-1.5 text-slate-300 hover:text-emerald-400 transition-colors">{link.label}</Link>))}
        </nav>
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-slate-400">
          <span>© {year} {siteSettings.businessName || 'Crossbar Metro Arena'} ({siteSettings.website || 'bookcrossbar.com'}). All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span className="text-emerald-400/80">Payments via bKash, Nagad &amp; card (EPS)</span>
            <button type="button" onClick={scrollToTop} className="flex items-center gap-1 text-slate-400 hover:text-emerald-400 transition-colors px-2 py-2 -mx-2 cursor-pointer" title="Back to top">
              <span>Back to Top</span>
              <ArrowUp className="w-3 h-3"/>
            </button>
          </div>
        </div>
      </div>
    </footer>);
};
