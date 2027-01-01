/**
 * Light / dark theme. The choice lives in localStorage and on <html data-theme="…">; globals.css holds
 * the two sets of colours. Dark is the brand default for anyone who has not chosen.
 */
export const THEME_KEY = 'crossbar_theme';
export const DEFAULT_THEME = 'dark';

const isTheme = (value) => value === 'light' || value === 'dark';

/** Inline script for <head>: applies the saved theme before the first paint. */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;

export const getTheme = () => {
    const current = document.documentElement.dataset.theme;
    return isTheme(current) ? current : DEFAULT_THEME;
};

const listeners = new Set();
const apply = (theme) => {
    document.documentElement.dataset.theme = theme;
    listeners.forEach(fn => fn());
};

export const setTheme = (theme) => {
    try {
        window.localStorage.setItem(THEME_KEY, theme);
    } catch {
        // storage blocked: the theme still changes for this page view
    }
    apply(theme);
};

/** Notifies on theme changes, including those made in another tab. */
export const subscribeTheme = (fn) => {
    const onStorage = (e) => {
        if (e.key === THEME_KEY) apply(isTheme(e.newValue) ? e.newValue : DEFAULT_THEME);
    };
    listeners.add(fn);
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(fn);
        window.removeEventListener('storage', onStorage);
    };
};
