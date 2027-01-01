'use client';
import React, { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { DEFAULT_THEME, getTheme, setTheme, subscribeTheme } from '../lib/theme';

/** Switches the whole site between light and dark. Size, border and colours come from `className`. */
export function ThemeToggle({ className = '' }) {
    const theme = useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME);
    const next = theme === 'dark' ? 'light' : 'dark';
    const label = `Switch to ${next} mode`;
    const Icon = theme === 'dark' ? Sun : Moon;
    return (
        <button
            type="button"
            onClick={() => setTheme(next)}
            className={`inline-flex shrink-0 items-center justify-center transition-colors cursor-pointer ${className}`}
            title={label}
            aria-label={label}
        >
            <Icon className="w-4 h-4" />
        </button>
    );
}
