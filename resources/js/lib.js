import { usePage } from '@inertiajs/react';

/** Returns a function that formats a number with the store's currency symbol. */
export function useMoney() {
    const currency = usePage().props.store?.currency ?? '$';

    return (amount) => {
        const n = Number(amount) || 0;
        return (n < 0 ? '-' : '') + currency + num(Math.abs(n));
    };
}

export function num(n) {
    return (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** "2026-12-06" (or a full timestamp) to "Dec 6, 2026" without time-zone drift. */
export function fdate(value) {
    if (!value) return '';
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return String(value);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function cap(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

export function plural(count, word) {
    return `${count} ${word}${Number(count) === 1 ? '' : 's'}`;
}

export function kb(bytes) {
    return bytes > 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

/** Laravel's CSRF token for our own fetch / XHR calls (Inertia sends it by itself). */
export function xsrf() {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

/** Drop empty values so URLs stay short. */
export function clean(params) {
    return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
}
