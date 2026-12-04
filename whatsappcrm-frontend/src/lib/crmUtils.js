import { normalizeRoleKey } from '../store/useStore';

export const normalizeEmail = (val) => String(val || '').trim().toLowerCase();

export const normalizePhoneDigits = (val) => String(val || '').replace(/\D/g, '');

export const normalizePhoneToE164 = (val, defaultCountryCode = '+1') => {
    const raw = String(val || '').trim();
    if (!raw) return '';
    const digits = normalizePhoneDigits(raw);
    if (!digits) return '';
    if (raw.startsWith('+')) return `+${digits}`;
    if (digits.length === 10) {
        const prefix = String(defaultCountryCode || '+1').replace(/[^\d+]/g, '') || '+1';
        return `${prefix.startsWith('+') ? prefix : `+${prefix}`}${digits}`;
    }
    return `+${digits}`;
};

export const phonesMatch = (a, b) => {
    const da = normalizePhoneDigits(a);
    const db = normalizePhoneDigits(b);
    if (da.length < 7 || db.length < 7) return false;
    if (da === db) return true;
    const tailA = da.slice(-9);
    const tailB = db.slice(-9);
    return tailA.length >= 7 && tailA === tailB;
};

/**
 * Checks existing leads and contacts for duplicate email or phone matches.
 * Strictly tenant-scoped when customerId is passed so matching phones across workspaces never collide.
 */
export const detectDuplicateLead = (
    { email, phone, excludeLeadId = null, customerId = null },
    leads = [],
    contacts = []
) => {
    const targetEmail = normalizeEmail(email);

    const matchedLead = leads.find((item) => {
        if (customerId && item.customerId && item.customerId !== customerId) return false;
        if (excludeLeadId != null && String(item.id) === String(excludeLeadId)) return false;
        const emailHit = Boolean(targetEmail && normalizeEmail(item.email) === targetEmail);
        const phoneHit = phonesMatch(phone, item.phone);
        return emailHit || phoneHit;
    });

    const matchedContact = contacts.find((item) => {
        if (customerId && item.customerId && item.customerId !== customerId) return false;
        const emailHit = Boolean(targetEmail && normalizeEmail(item.email) === targetEmail);
        const phoneHit = phonesMatch(phone, item.phone);
        return emailHit || phoneHit;
    });

    if (!matchedLead && !matchedContact) return null;

    const reasons = [];
    const emailMatchesLead = matchedLead && targetEmail && normalizeEmail(matchedLead.email) === targetEmail;
    const emailMatchesContact = matchedContact && targetEmail && normalizeEmail(matchedContact.email) === targetEmail;
    if (emailMatchesLead || emailMatchesContact) reasons.push('Email');

    const phoneMatchesLead = matchedLead && phonesMatch(phone, matchedLead.phone);
    const phoneMatchesContact = matchedContact && phonesMatch(phone, matchedContact.phone);
    if (phoneMatchesLead || phoneMatchesContact) reasons.push('Phone');

    return {
        existingLead: matchedLead || null,
        existingContact: matchedContact || null,
        matchedBy: reasons.join(' & ') || 'Email / Phone',
    };
};

/**
 * Resolves the active customer ID filter based on role and optional explicit filter.
 * Fails closed for non-Super-Admin roles (never defaults to cust-001 when missing).
 */
export const resolveScopedCustomerId = (role, selectedAccount, explicitCustomerId = 'All', user = null) => {
    const key = normalizeRoleKey(role);
    if (key === 'SUPER_ADMIN') {
        return explicitCustomerId;
    }
    if (selectedAccount?.id && selectedAccount.id !== 'platform') {
        return selectedAccount.id;
    }
    const userTenant = user?.accountId && user.accountId !== 'platform' ? user.accountId : user?.customerId;
    return userTenant || '__unassigned__';
};

export const ROLE_ROUTE_ALLOWLIST = {
    SUPER_ADMIN: null, // All routes allowed
    ADMIN: new Set([
        'dashboard', 'contacts', 'leads', 'my-leads', 'inbox', 'reports', 'users', 'settings',
        'integrations', 'integration', 'sales-agent', 'comments', 'meta-ads', 'notifications',
        'wallet', 'lead-sources', 'external-integrations', 'google-scraper', 'google-business',
    ]),
    CUSTOMER_ADMIN: null, // Normalized to ADMIN check below
    AGENT: new Set([
        'dashboard', 'contacts', 'leads', 'my-leads', 'inbox', 'reports', 'settings', 'notifications',
    ]),
};

export const canAccessRoute = (role, pathname = '') => {
    const key = normalizeRoleKey(role);
    const normalized = (key === 'CUSTOMER_ADMIN') ? 'ADMIN' : key;
    if (normalized === 'SUPER_ADMIN') return true;
    const segments = String(pathname || '').split('/').filter(Boolean);
    const moduleSlug = segments[1] || segments[0] || 'dashboard';
    const allowSet = ROLE_ROUTE_ALLOWLIST[normalized];
    if (!allowSet) return false;
    return allowSet.has(moduleSlug);
};

export const exportRowsToCsv = (headers, rows, filename) => {
    const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [
        headers.map(escapeCell).join(','),
        ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
