'use client';
import React, { useState } from 'react';
import { cleanPhone } from '@/lib/phone';
import { Phone, Lock, KeyRound, User, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, RotateCcw, MessageSquare } from 'lucide-react';

const PHONE_RE = /^01[3-9]\d{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const inputCls = 'w-full bg-[#080d12] border border-white/10 focus:border-emerald-500 rounded-xl py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 outline-none';

function normalizeIdentifier(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return { error: 'Enter the mobile number (or email) you booked with.' };
    if (trimmed.includes('@')) {
        const email = trimmed.toLowerCase();
        return EMAIL_RE.test(email) ? { value: email } : { error: 'Please enter a valid email address.' };
    }
    const digits = cleanPhone(trimmed);
    return PHONE_RE.test(digits) ? { value: digits } : { error: 'Enter a valid 11-digit mobile number (01XXXXXXXXX) or email address.' };
}

async function post(url, body) {
    try {
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, data, error: res.ok ? '' : (data.error || `Request failed (${res.status})`) };
    } catch {
        return { ok: false, data: {}, error: 'Network error. Please check your connection and try again.' };
    }
}

/**
 * "First time? Set your password" for customers who booked without an account.
 * 1. Enter the mobile/email used for booking -> a 6-digit code is sent by SMS (or email).
 * 2. Enter the code, your name (if we don't have it) and a password -> the account is created.
 * 3. onDone(identifier, password) lets the caller sign in with the new password.
 */
export function SetupPasswordFlow({ initialIdentifier = '', whatsappUrl = '', onDone, onBackToLogin, onHasAccount }) {
    const [step, setStep] = useState('request'); // 'request' | 'confirm'
    const [identifier, setIdentifier] = useState(initialIdentifier);
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [needName, setNeedName] = useState(false);
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [errorCode, setErrorCode] = useState('');
    const [info, setInfo] = useState('');

    const sendCode = async (e) => {
        if (e) e.preventDefault();
        setError(''); setErrorCode(''); setInfo('');
        const parsed = normalizeIdentifier(identifier);
        if (parsed.error) { setError(parsed.error); return; }
        setBusy(true);
        const r = await post('/api/auth/setup-password/request', { identifier: parsed.value });
        setBusy(false);
        if (!r.ok) { setError(r.error); setErrorCode(r.data.code || ''); return; }
        setIdentifier(parsed.value);
        setInfo(r.data.message);
        setStep('confirm');
    };

    const submit = async (e) => {
        e.preventDefault();
        setError(''); setErrorCode('');
        if (!/^\d{6}$/.test(code)) { setError('Please enter the 6-digit code.'); return; }
        if (needName && name.trim().length < 2) { setError('Please enter your name.'); return; }
        if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
        if (password !== confirmPassword) { setError('The two passwords do not match.'); return; }
        setBusy(true);
        const r = await post('/api/auth/setup-password/confirm', { identifier, code, password, name: name.trim() || undefined });
        if (!r.ok) {
            setBusy(false);
            if (r.data.code === 'name_required') setNeedName(true);
            setError(r.error); setErrorCode(r.data.code || '');
            return;
        }
        setInfo(r.data.message);
        try {
            await onDone?.(r.data.identifier || identifier, password);
        } finally {
            setBusy(false);
        }
    };

    return (<div className="space-y-4 text-xs">
      {error && (<div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5"/>
          <div className="flex-1 space-y-1.5">
            <span className="block leading-relaxed">{error}</span>
            {errorCode === 'has_account' && onHasAccount && (<button type="button" onClick={() => onHasAccount(identifier)} className="font-bold text-emerald-300 hover:underline cursor-pointer">Go to sign in →</button>)}
            {errorCode === 'no_channel' && whatsappUrl && (<a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#25D366] hover:underline"><MessageSquare className="w-3.5 h-3.5"/> WhatsApp the arena desk</a>)}
          </div>
        </div>)}
      {info && !error && (<div role="status" className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5"/>
          <span className="flex-1 leading-relaxed">{info}</span>
        </div>)}

      {step === 'request' && (<form onSubmit={sendCode} className="space-y-3.5">
          <p className="text-slate-300 leading-relaxed">
            Booked a slot with us before but never made an account? Enter the mobile number you booked with. We&apos;ll send you a 6-digit code so you can set your password.
          </p>
          <div className="space-y-1.5">
            <label htmlFor="sp-identifier" className="block font-bold text-slate-300">Mobile number or email</label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-emerald-400 absolute left-3.5 pointer-events-none"/>
              <input id="sp-identifier" type="text" required autoComplete="username" value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="01XXXXXXXXX or name@email.com" className={inputCls}/>
            </div>
          </div>
          <button type="submit" disabled={busy} className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50">
            <span>{busy ? 'Sending code…' : 'Send me a code'}</span>
            {!busy && <ArrowRight className="w-4 h-4"/>}
          </button>
        </form>)}

      {step === 'confirm' && (<form onSubmit={submit} className="space-y-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="sp-code" className="font-bold text-slate-300">6-digit code</label>
              <button type="button" disabled={busy} onClick={sendCode} className="text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50">
                <RotateCcw className="w-3 h-3"/> <span>Resend code</span>
              </button>
            </div>
            <div className="relative flex items-center">
              <KeyRound className="w-4 h-4 text-emerald-400 absolute left-3.5 pointer-events-none"/>
              <input id="sp-code" type="text" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} placeholder="000000" className={`${inputCls} font-mono tracking-[0.3em] placeholder:tracking-normal`}/>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sp-name" className="block font-bold text-slate-300">Your name {needName ? '' : <span className="font-normal text-slate-500">(optional, we use the name from your booking)</span>}</label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-emerald-400 absolute left-3.5 pointer-events-none"/>
              <input id="sp-name" type="text" autoComplete="name" required={needName} value={name} onChange={e => setName(e.target.value)} placeholder="Full name" className={inputCls}/>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sp-pw" className="block font-bold text-slate-300">Choose a password</label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-emerald-400 absolute left-3.5 pointer-events-none"/>
              <input id="sp-pw" type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters" className={`${inputCls} pr-10`}/>
              <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-3 text-slate-400 hover:text-white cursor-pointer" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="sp-pw2" className="block font-bold text-slate-300">Confirm password</label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-emerald-400 absolute left-3.5 pointer-events-none"/>
              <input id="sp-pw2" type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete="new-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className={inputCls}/>
            </div>
          </div>

          <button type="submit" disabled={busy} className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black uppercase tracking-wider text-xs transition-colors cursor-pointer disabled:opacity-50">
            {busy ? 'Setting password…' : 'Set password & sign in'}
          </button>
          <button type="button" onClick={() => { setStep('request'); setCode(''); setError(''); setInfo(''); }} className="w-full text-slate-400 hover:text-white cursor-pointer">Use a different number</button>
        </form>)}

      {onBackToLogin && (<button type="button" onClick={onBackToLogin} className="w-full text-center text-slate-400 hover:text-white cursor-pointer pt-1">← Back to sign in</button>)}
    </div>);
}

export default SetupPasswordFlow;
