'use client';
import React, { useState, useTransition, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useArena, cleanPhone } from '@/context/ArenaContext';
import { resolvePostLoginPath } from '@/lib/permissions';
import { advanceOf, bdt } from '@/lib/rateCard';
import { User, Phone, Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle2, AlertCircle, Trophy } from 'lucide-react';

// Only same-origin relative paths are accepted as a post-signup destination.
const SAFE_PATH = /^\/(?![\/\\])/;
const safeCallback = (raw) => (raw && SAFE_PATH.test(raw) ? raw : null);

function RegisterForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = safeCallback(searchParams.get('callbackUrl'));
    const { signup, pricing } = useArena();
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [agreeTerms, setAgreeTerms] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [, startTransition] = useTransition();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        if (!name.trim() || name.trim().length < 2) {
            setError('Please enter your full name (minimum 2 characters).');
            return;
        }
        const digits = cleanPhone(phone);
        if (!/^01[3-9]\d{8}$/.test(digits)) {
            setError('Please enter a valid 11-digit Bangladeshi mobile number starting with 01.');
            return;
        }
        const cleanEmail = email.trim().toLowerCase();
        if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setError('Please enter a valid email address.');
            return;
        }
        if (!password || password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match. Please re-check.');
            return;
        }
        if (!agreeTerms) {
            setError('Please accept the arena turf rules and fair play pledge to continue.');
            return;
        }
        setIsSubmitting(true);
        try {
            const res = await signup({ name: name.trim(), phone: digits, email: cleanEmail || undefined, password });
            if (res.success) {
                setSuccess(res.message || 'Customer account created. Welcome to Crossbar Metro Arena!');
                const dest = resolvePostLoginPath(res.user, callbackUrl);
                startTransition(() => {
                    router.replace(dest);
                    router.refresh();
                });
            }
            else {
                setError(res.message || 'Registration failed. Please try again.');
            }
        }
        catch {
            setError('Something went wrong while creating your account. Please try again.');
        }
        finally {
            setIsSubmitting(false);
        }
    };

    return (<div className="w-full space-y-6">
      <div className="bg-[#0c131a]/95 border border-emerald-500/25 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"/>

        <div className="text-center space-y-2 mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-mono font-bold tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/30">
            <Trophy className="w-3 h-3 text-emerald-400"/>
            <span>JOIN CROSSBAR METRO ARENA</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-display">
            Create Customer Profile
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
            Book 90-minute floodlit turf slots, manage your bookings &amp; passes, and join tournaments in Dhaka.
          </p>
        </div>

        {error && (<div role="alert" className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400"/>
            <span className="flex-1 font-medium">{error}</span>
          </div>)}

        {success && (<div role="status" className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400"/>
            <span className="flex-1 font-medium">{success}</span>
          </div>)}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="text-xs font-bold text-slate-300">Full Name</label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400">
                <User className="w-4 h-4 text-emerald-400"/>
              </div>
              <input id="reg-name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" className="w-full bg-[#080d12] border border-white/10 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-3 pl-11 pr-4 text-base sm:text-sm text-white placeholder:text-slate-500 transition-colors outline-none"/>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-phone" className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Mobile Number</span>
              <span className="text-[11px] font-mono text-emerald-400 font-normal">Bangladesh (+880)</span>
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 flex items-center gap-1.5 pointer-events-none text-slate-400">
                <Phone className="w-4 h-4 text-emerald-400"/>
                <span className="text-xs font-mono font-bold text-slate-400 border-r border-white/10 pr-2">+88</span>
              </div>
              <input id="reg-phone" type="tel" inputMode="numeric" autoComplete="tel-national" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className="w-full bg-[#080d12] border border-white/10 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-3 pl-20 pr-4 text-base sm:text-sm text-white placeholder:text-slate-500 font-mono transition-colors outline-none"/>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="text-xs font-bold text-slate-300 flex items-center justify-between">
              <span>Email Address</span>
              <span className="text-[11px] text-slate-400 font-normal">For welcome email &amp; password reset</span>
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400">
                <Mail className="w-4 h-4 text-emerald-400"/>
              </div>
              <input id="reg-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com (optional)" className="w-full bg-[#080d12] border border-white/10 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-3 pl-11 pr-4 text-base sm:text-sm text-white placeholder:text-slate-500 transition-colors outline-none"/>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="text-xs font-bold text-slate-300">Password</label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4 text-emerald-400"/>
                </div>
                <input id="reg-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" className="w-full bg-[#080d12] border border-white/10 focus:border-emerald-500 rounded-xl py-3 pl-10 pr-9 text-base sm:text-sm text-white placeholder:text-slate-500 outline-none"/>
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 text-slate-400 hover:text-white cursor-pointer" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reg-confirm" className="text-xs font-bold text-slate-300">Confirm Password</label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4 text-emerald-400"/>
                </div>
                <input id="reg-confirm" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter" className="w-full bg-[#080d12] border border-white/10 focus:border-emerald-500 rounded-xl py-3 pl-10 pr-3 text-base sm:text-sm text-white placeholder:text-slate-500 outline-none"/>
              </div>
            </div>
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2.5 text-xs text-slate-400 cursor-pointer select-none">
              <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} className="mt-0.5 w-4 h-4 rounded border-white/20 bg-[#080d12] text-emerald-500 focus:ring-emerald-500 focus:ring-offset-0 cursor-pointer"/>
              <span>
                I agree to the <a href="/terms" target="_blank" rel="noopener" className="font-semibold text-emerald-300 underline underline-offset-2 hover:text-emerald-200">terms and conditions</a>, including the turf rules and the {bdt(advanceOf(pricing))} booking advance, and I have read the <a href="/privacy-policy" target="_blank" rel="noopener" className="font-semibold text-emerald-300 underline underline-offset-2 hover:text-emerald-200">privacy policy</a>.
              </span>
            </label>
          </div>

          <button type="submit" disabled={isSubmitting} className="w-full mt-2 py-3.5 px-6 rounded-xl font-black text-sm tracking-wide text-slate-950 bg-gradient-to-r from-emerald-500 via-emerald-400 to-lime-400 hover:brightness-110 active:scale-[0.99] shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
            {isSubmitting ? (<>
                <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"/>
                <span>Creating your account...</span>
              </>) : (<>
                <span>Create Customer Account</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]"/>
              </>)}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-emerald-500/15 text-center">
          <p className="text-xs text-slate-400">
            Already have an arena account?{' '}
            <Link href={callbackUrl ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}` : '/login'} className="text-emerald-400 hover:text-emerald-300 font-bold hover:underline transition-colors ml-1">
              Sign in →
            </Link>
          </p>
        </div>
      </div>
    </div>);
}

export default function RegisterPage() {
    return (<Suspense fallback={<div className="w-full min-h-[400px] flex items-center justify-center text-slate-400 font-mono text-xs">Loading registration...</div>}>
      <RegisterForm />
    </Suspense>);
}
