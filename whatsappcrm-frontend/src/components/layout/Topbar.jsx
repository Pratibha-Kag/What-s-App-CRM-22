import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Bell, Search, Command, User, LogOut, Building2, Menu, Target, UserSquare, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import useAppStore, { getRolePath, normalizeRoleKey } from '../../store/useStore';
import { DEFAULT_BRANDING, isValidHexColor } from '../../lib/brandingUtils';
import { canAccessRoute, resolveScopedCustomerId } from '../../lib/crmUtils';

const PRESENCE_STYLES = {
    Online: { dot: '#10B981', text: '#059669' },
    Away: { dot: '#F59E0B', text: '#D97706' },
    Busy: { dot: '#EF4444', text: '#DC2626' },
};

const QUICK_NAV_ITEMS = [
    { label: 'Dashboard', slug: 'dashboard' },
    { label: 'Leads Pipeline', slug: 'leads' },
    { label: 'Contacts Directory', slug: 'contacts' },
    { label: 'Unified Inbox', slug: 'inbox' },
    { label: 'Wallet & Billing', slug: 'wallet' },
    { label: 'Platform Billing', slug: 'billing' },
    { label: 'AI Sales Agent', slug: 'sales-agent' },
    { label: 'Meta & Google Ads', slug: 'meta-ads' },
    { label: 'Lead Sources', slug: 'lead-sources' },
    { label: 'External Software', slug: 'external-integrations' },
    { label: 'Google Scraper', slug: 'google-scraper' },
    { label: 'Social Comments', slug: 'comments' },
    { label: 'Reports & Analytics', slug: 'reports' },
    { label: 'Customers Management', slug: 'customers' },
    { label: 'Meta Tech Partner', slug: 'meta-onboarding' },
    { label: 'Team Users', slug: 'users' },
    { label: 'Settings', slug: 'settings' },
];

const Topbar = () => {
    const navigate = useNavigate();
    const searchInputRef = useRef(null);
    const profileMenuRef = useRef(null);
    const notifMenuRef = useRef(null);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [notifPanelMode, setNotifPanelMode] = useState('closed'); // 'closed' | 'dropdown' | 'all'
    const [notifFilter, setNotifFilter] = useState('All');
    const [showPresenceMenu, setShowPresenceMenu] = useState(false);
    const [showSearchDropdown, setShowSearchDropdown] = useState(false);
    const isNotifOpen = notifPanelMode !== 'closed';
    const {
        logout,
        user,
        role,
        selectedAccount,
        branding,
        leads,
        contacts,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        userPresenceStatus,
        setUserPresenceStatus,
        searchTerm,
        setSearchTerm,
        mobileMenuOpen,
        setMobileMenuOpen,
    } = useAppStore();

    const normalizedRole = normalizeRoleKey(role);
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN';
    const isAgent = ['AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'].includes(normalizedRole);
    const isAdminView = ['ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT', 'MANAGER', 'COUNSELOR', 'TEAM_LEADER'].includes(normalizedRole);
    const isGlassTopbar = isSuperAdmin || isAdminView;

    const rolePath = getRolePath(role);
    const scopedTenantId = resolveScopedCustomerId(role, selectedAccount, 'All', user);
    const activeBranding = { ...DEFAULT_BRANDING, ...(branding || {}) };
    const accentColor = isValidHexColor(activeBranding.accentColor)
        ? activeBranding.accentColor
        : DEFAULT_BRANDING.accentColor;
    const presence = PRESENCE_STYLES[userPresenceStatus] || PRESENCE_STYLES.Online;

    useEffect(() => {
        const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                searchInputRef.current?.focus();
                setShowSearchDropdown(true);
            } else if (e.key === 'Escape') {
                setShowSearchDropdown(false);
                setShowPresenceMenu(false);
                setNotifPanelMode('closed');
                setShowProfileMenu(false);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        if (!showProfileMenu) return undefined;
        const handleClickOutside = (e) => {
            if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
                setShowProfileMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showProfileMenu]);

    useEffect(() => {
        if (!isNotifOpen) return undefined;
        const handleClickOutside = (e) => {
            if (notifMenuRef.current && !notifMenuRef.current.contains(e.target)) {
                setNotifPanelMode('closed');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('touchstart', handleClickOutside, { passive: true });
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, [isNotifOpen]);

    const searchResults = useMemo(() => {
        const q = String(searchTerm || '').trim().toLowerCase();
        if (!q) return { modules: [], leads: [], contacts: [] };
        const modules = QUICK_NAV_ITEMS
            .filter((m) => canAccessRoute(role, `/${rolePath}/${m.slug}`) && m.label.toLowerCase().includes(q))
            .slice(0, 4);

        const visibleLeads = (leads || []).filter((l) => {
            if (!isSuperAdmin && scopedTenantId !== 'All' && l.customerId !== scopedTenantId) return false;
            if (isAgent && l.assigned_to && l.assigned_to !== user?.id) return false;
            return (
                String(l.name || '').toLowerCase().includes(q) ||
                String(l.phone || '').toLowerCase().includes(q) ||
                String(l.email || '').toLowerCase().includes(q)
            );
        }).slice(0, 4);

        const visibleContacts = (contacts || []).filter((c) => {
            if (!isSuperAdmin && scopedTenantId !== 'All' && c.customerId !== scopedTenantId) return false;
            if (isAgent && c.assigned_to && c.assigned_to !== user?.id) return false;
            return (
                String(c.name || '').toLowerCase().includes(q) ||
                String(c.phone || '').toLowerCase().includes(q) ||
                String(c.email || '').toLowerCase().includes(q)
            );
        }).slice(0, 4);

        return { modules, leads: visibleLeads, contacts: visibleContacts };
    }, [searchTerm, role, rolePath, leads, contacts, isSuperAdmin, isAgent, scopedTenantId, user?.id]);

    const scopedNotifications = useMemo(() => {
        if (!isSuperAdmin && scopedTenantId === '__unassigned__') return [];
        return (notifications || []).filter((n) => {
            if (!isSuperAdmin && n.customerId !== scopedTenantId && n.customerId !== 'platform') return false;
            if (isAgent && n.userId && n.userId !== user?.id) return false;
            if (!isSuperAdmin && n.targetRole === 'SUPER_ADMIN') return false;
            if (isAgent && n.targetRole === 'ADMIN') return false;
            return true;
        });
    }, [notifications, isSuperAdmin, isAgent, scopedTenantId, user?.id]);

    const unreadNotifCount = useMemo(
        () => scopedNotifications.filter((n) => !n.read).length,
        [scopedNotifications]
    );

    const activeCompanyName =
        selectedAccount?.companyName ||
        user?.companyName ||
        activeBranding.companyName ||
        'WhatsApp CRM Platform';
    const activeWorkspaceCode = selectedAccount?.workspaceCode || 'DEMO';

    return (
        <div className={`h-[60px] flex items-center justify-between px-3 sm:px-4 md:px-6 gap-2 sm:gap-3 shrink-0 relative z-30 transition-all duration-300 ${
            isGlassTopbar
                ? 'glass-topbar text-[#182B36]'
                : 'bg-[#111318] border-b border-[#1E232B] text-white'
        }`}>
            {/* Left: Mobile Hamburger + Brand & Active Customer Account Identity */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                    type="button"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    aria-label="Open navigation menu"
                    aria-expanded={mobileMenuOpen}
                    className={`lg:hidden h-10 w-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                        isGlassTopbar
                            ? 'text-[#182B36] hover:text-[#0085F5] hover:bg-white/80 border border-white/80'
                            : 'text-slate-300 hover:text-white hover:bg-[#1C1F26] border border-[#2D333B]'
                    }`}
                >
                    <Menu size={19} />
                </button>

                <Link
                    to={`/${rolePath}/dashboard`}
                    className={`flex items-center gap-2 text-[15px] font-bold transition-colors min-w-0 lg:shrink-0 ${
                        isGlassTopbar ? 'text-[#182B36] hover:text-[#0085F5]' : 'text-white hover:text-slate-300'
                    }`}
                >
                    {activeBranding.logoDataUrl && (
                        <img
                            src={activeBranding.logoDataUrl}
                            alt={`${activeBranding.appName} logo`}
                            className={`h-7 w-7 rounded-lg object-contain p-0.5 shrink-0 ${
                                isGlassTopbar ? 'bg-white/80 border border-white/90 shadow-sm' : 'bg-white/5'
                            }`}
                        />
                    )}
                    <span className="truncate whitespace-nowrap">
                        {activeBranding.appName || 'WhatsApp CRM'}
                    </span>
                </Link>

                <div
                    className={`hidden sm:flex items-center gap-2 px-2.5 py-1 text-xs min-w-0 max-w-[220px] lg:max-w-[180px] xl:max-w-[210px] 2xl:max-w-[220px] ${
                        isGlassTopbar
                            ? 'glass-pill rounded-xl bg-white/85 border border-[#BAE3FF] text-[#182B36]'
                            : 'rounded-lg bg-[#16181D] border border-[#2D333B] text-slate-200'
                    }`}
                    title={`${activeCompanyName} (${activeWorkspaceCode})`}
                >
                    <Building2 size={13} className={isGlassTopbar ? 'text-[#0085F5] shrink-0' : 'text-[#8B5CF6] shrink-0'} />
                    <span className={`truncate ${
                        isGlassTopbar ? 'font-bold text-[#182B36]' : 'font-semibold text-slate-200'
                    }`}>{activeCompanyName}</span>
                </div>
            </div>

            {/* Center: Search Bar + Instant Role-Scoped Quick Results */}
            <div className="hidden md:flex flex-1 max-w-[380px] lg:max-w-[260px] xl:max-w-[380px] 2xl:max-w-[440px] relative mx-2 xl:mx-4">
                <div className={`w-full flex items-center gap-3 transition-colors rounded-[12px] px-3 py-1.5 group cursor-text ${
                    isGlassTopbar
                        ? 'glass-input bg-white/80 border border-[#BAE3FF]'
                        : 'bg-[#16181D] border border-[#2D333B] hover:border-[#4B5563] focus-within:border-[#8B5CF6]'
                }`}>
                    <Search size={16} className={`shrink-0 transition-colors ${
                        isGlassTopbar
                            ? 'text-[#627D98] group-hover:text-[#0085F5] group-focus-within:text-[#0085F5]'
                            : 'text-slate-500 group-hover:text-slate-400 group-focus-within:text-[#8B5CF6]'
                    }`} />
                    <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search leads, contacts or modules..."
                        value={searchTerm}
                        onFocus={() => setShowSearchDropdown(true)}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setShowSearchDropdown(true);
                        }}
                        className={`flex-1 min-w-0 bg-transparent border-none text-[13px] font-medium focus:outline-none ${
                            isGlassTopbar
                                ? 'text-[#182B36] placeholder:text-[#8FA7B5]'
                                : 'text-white placeholder:text-slate-500'
                        }`}
                    />
                    {searchTerm ? (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchTerm('');
                                setShowSearchDropdown(false);
                            }}
                            className={`text-[12px] font-semibold px-2.5 py-1 rounded-md transition-colors ${
                                isGlassTopbar
                                    ? 'glass-pill text-[#182B36] hover:bg-white'
                                    : 'text-slate-300 hover:text-white bg-[#111318] border border-[#2D333B] hover:border-[#4B5563]'
                            }`}
                        >
                            Clear
                        </button>
                    ) : (
                        <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md shrink-0 ${
                            isGlassTopbar
                                ? 'glass-pill text-[#627D98] bg-white/60 border border-[#BAE3FF]/60'
                                : 'bg-[#111318] border border-[#2D333B]'
                        }`}>
                            <Command size={11} className={isGlassTopbar ? 'text-[#627D98]' : 'text-slate-500'} />
                            <span className={`text-[10px] font-bold ${isGlassTopbar ? 'text-[#627D98]' : 'text-slate-500'}`}>K</span>
                        </div>
                    )}
                </div>

                {showSearchDropdown && searchTerm.trim() && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setShowSearchDropdown(false)} />
                        <div className="absolute top-full left-0 right-0 mt-2 rounded-2xl bg-white/95 backdrop-blur-xl border border-sky-200/90 shadow-2xl p-2 z-50 max-h-80 overflow-y-auto space-y-2">
                            {searchResults.modules.length === 0 && searchResults.leads.length === 0 && searchResults.contacts.length === 0 ? (
                                <div className="p-4 text-center text-xs text-slate-500">
                                    No accessible records matching "{searchTerm}" in your workspace.
                                </div>
                            ) : (
                                <>
                                    {searchResults.modules.length > 0 && (
                                        <div>
                                            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Modules</div>
                                            {searchResults.modules.map((mod) => (
                                                <button
                                                    key={mod.slug}
                                                    type="button"
                                                    onClick={() => {
                                                        setShowSearchDropdown(false);
                                                        navigate(`/${rolePath}/${mod.slug}`);
                                                    }}
                                                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#182B36] hover:bg-sky-50"
                                                >
                                                    <span>{mod.label}</span>
                                                    <ArrowRight size={13} className="text-[#0085F5]" />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {searchResults.leads.length > 0 && (
                                        <div>
                                            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Leads</div>
                                            {searchResults.leads.map((lead) => (
                                                <button
                                                    key={lead.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setShowSearchDropdown(false);
                                                        navigate(`/${rolePath}/leads`);
                                                    }}
                                                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-sky-50"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <Target size={13} className="text-[#0085F5] shrink-0" />
                                                        <span className="text-xs font-bold text-[#182B36] truncate">{lead.name}</span>
                                                    </div>
                                                    <span className="text-[11px] text-slate-500 shrink-0">{lead.phone}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {searchResults.contacts.length > 0 && (
                                        <div>
                                            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Contacts</div>
                                            {searchResults.contacts.map((c) => (
                                                <button
                                                    key={c.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setShowSearchDropdown(false);
                                                        navigate(`/${rolePath}/contacts`);
                                                    }}
                                                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left hover:bg-sky-50"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <UserSquare size={13} className="text-emerald-600 shrink-0" />
                                                        <span className="text-xs font-bold text-[#182B36] truncate">{c.name}</span>
                                                    </div>
                                                    <span className="text-[11px] text-slate-500 shrink-0">{c.phone}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Right: User Actions */}
            <div className="flex items-center justify-end gap-2 sm:gap-3 shrink-0">
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setShowPresenceMenu((prev) => !prev)}
                        aria-expanded={showPresenceMenu}
                        className={`hidden sm:flex rounded-full px-3 py-1.5 items-center gap-2 text-[12px] transition-colors ${
                            isGlassTopbar
                                ? 'glass-pill bg-white/85 border border-[#BAE3FF]'
                                : 'bg-transparent border border-[#2D333B] hover:border-[#4B5563]'
                        }`}
                    >
                        <div
                            className="w-2 h-2 rounded-full"
                            style={{
                                backgroundColor: presence.dot,
                                boxShadow: `0 0 8px ${presence.dot}80`,
                            }}
                        />
                        <span className="font-bold tracking-wide" style={{ color: presence.text }}>
                            {userPresenceStatus || 'Online'}
                        </span>
                        <ChevronDown size={14} style={{ color: presence.text }} />
                    </button>

                    {showPresenceMenu && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowPresenceMenu(false)} />
                            <div className="absolute right-0 mt-2 w-36 rounded-xl bg-white/95 backdrop-blur-xl border border-sky-200/90 shadow-xl py-1 z-50">
                                {Object.keys(PRESENCE_STYLES).map((statusKey) => (
                                    <button
                                        key={statusKey}
                                        type="button"
                                        onClick={() => {
                                            setUserPresenceStatus(statusKey);
                                            setShowPresenceMenu(false);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-[#182B36] hover:bg-sky-50"
                                    >
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PRESENCE_STYLES[statusKey].dot }} />
                                        <span>{statusKey}</span>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>

                {/* Bell Icon -> Desktop Notifications Page / Mobile Toggleable Dropdown */}
                <Link
                    to={`/${rolePath}/notifications`}
                    aria-label="Open notifications"
                    className={`hidden md:flex relative h-10 w-10 items-center justify-center rounded-full transition-colors ${
                        isGlassTopbar
                            ? 'glass-pill text-[#486581] hover:text-[#0085F5] hover:bg-white/80 border border-[#BAE3FF]'
                            : 'bg-transparent hover:bg-[#1C1F26]'
                    }`}
                >
                    <Bell size={18} className={isGlassTopbar ? 'text-[#486581] hover:text-[#0085F5] transition-colors' : 'text-slate-400 hover:text-white transition-colors'} />
                    {unreadNotifCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border border-white">
                            {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                        </span>
                    )}
                </Link>

                <div className="relative md:hidden" ref={notifMenuRef}>
                    <button
                        type="button"
                        onClick={() => {
                            setNotifPanelMode((prev) => (prev === 'closed' ? 'dropdown' : 'closed'));
                            setShowProfileMenu(false);
                            setShowPresenceMenu(false);
                        }}
                        aria-label="Toggle notifications"
                        aria-expanded={isNotifOpen}
                        className={`relative z-50 h-10 w-10 flex items-center justify-center rounded-full transition-colors ${
                            isGlassTopbar
                                ? 'glass-pill text-[#486581] hover:text-[#0085F5] hover:bg-white/80 border border-[#BAE3FF]'
                                : 'bg-transparent hover:bg-[#1C1F26]'
                        }`}
                    >
                        <Bell size={18} className={isGlassTopbar ? 'text-[#486581] hover:text-[#0085F5] transition-colors' : 'text-slate-400 hover:text-white transition-colors'} />
                        {unreadNotifCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border border-white">
                                {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                            </span>
                        )}
                    </button>

                    {notifPanelMode === 'dropdown' && (
                        <div
                            style={{ backgroundColor: '#FFFFFF' }}
                            className={`fixed left-3 right-3 top-[68px] rounded-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200 ${
                                isGlassTopbar
                                    ? 'glass-profile-dropdown glass-modal-dialog bg-white border border-sky-200/90 shadow-[0_20px_50px_-10px_rgba(15,42,74,0.25)]'
                                    : 'bg-[#1C1F26] border border-[#2D333B] shadow-2xl'
                            }`}
                        >
                            <div className={`px-4 py-3 flex items-center justify-between gap-2 ${
                                isGlassTopbar ? 'border-b border-sky-100 bg-[#F0F7FF]/80' : 'border-b border-[#2D333B]'
                            }`}>
                                <div className="min-w-0">
                                    <p className={`text-sm font-bold leading-snug ${isGlassTopbar ? 'text-[#182B36]' : 'text-white'}`}>
                                        Notifications
                                    </p>
                                    <p className={`text-xs font-semibold ${isGlassTopbar ? 'text-[#486581]' : 'text-slate-400'}`}>
                                        {unreadNotifCount} unread {unreadNotifCount === 1 ? 'alert' : 'alerts'}
                                    </p>
                                </div>
                                {unreadNotifCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => markAllNotificationsRead?.(isSuperAdmin ? null : scopedTenantId)}
                                        className="text-xs font-bold text-[#0085F5] hover:underline shrink-0 py-1 px-2"
                                    >
                                        Mark all read
                                    </button>
                                )}
                            </div>

                            <div className="max-h-[55dvh] overflow-y-auto divide-y divide-sky-100/70">
                                {scopedNotifications.length === 0 ? (
                                    <div className="p-6 text-center text-xs font-semibold text-[#627D98]">
                                        No notifications in this workspace.
                                    </div>
                                ) : (
                                    scopedNotifications.slice(0, 6).map((notif) => (
                                        <button
                                            key={notif.id}
                                            type="button"
                                            onClick={() => {
                                                setNotifPanelMode('closed');
                                                markNotificationRead?.(notif.id);
                                                navigate(notif.route ? `/${rolePath}${notif.route}` : `/${rolePath}/notifications`);
                                            }}
                                            className={`w-full text-left px-4 py-3 transition-colors flex flex-col gap-1 ${
                                                notif.read ? 'bg-white/40 hover:bg-sky-50/70' : 'bg-[#0085F5]/5 hover:bg-sky-50'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-bold text-[#182B36] truncate">{notif.title}</span>
                                                {!notif.read && (
                                                    <span className="h-2 w-2 rounded-full bg-[#0085F5] shrink-0" />
                                                )}
                                            </div>
                                            <p className="text-xs text-[#486581] line-clamp-2 leading-snug">{notif.message}</p>
                                            <span className="text-[11px] font-semibold text-[#627D98]">{notif.time}</span>
                                        </button>
                                    ))
                                )}
                            </div>

                            <div className="border-t border-sky-100 bg-[#F0F7FF]/50">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setNotifFilter('All');
                                        setNotifPanelMode('all');
                                    }}
                                    className="w-full min-h-[44px] px-4 py-2.5 text-xs font-bold text-[#0085F5] hover:bg-sky-50/80 transition-colors flex items-center justify-center gap-1.5"
                                >
                                    <span>View All Notifications</span>
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}

                    {notifPanelMode === 'all' && (
                        <div
                            style={{ backgroundColor: '#FFFFFF' }}
                            className={`fixed left-3 right-3 top-[68px] rounded-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200 ${
                                isGlassTopbar
                                    ? 'glass-profile-dropdown glass-modal-dialog bg-white border border-sky-200/90 shadow-[0_20px_50px_-10px_rgba(15,42,74,0.25)]'
                                    : 'bg-[#1C1F26] border border-[#2D333B] shadow-2xl'
                            }`}
                        >
                            <div className={`px-4 py-3 flex items-center justify-between gap-2 ${
                                isGlassTopbar ? 'border-b border-sky-100 bg-[#F0F7FF]/80' : 'border-b border-[#2D333B]'
                            }`}>
                                <div className="min-w-0">
                                    <p className={`text-sm font-bold leading-snug ${isGlassTopbar ? 'text-[#182B36]' : 'text-white'}`}>
                                        All Notifications
                                    </p>
                                    <p className={`text-xs font-semibold ${isGlassTopbar ? 'text-[#486581]' : 'text-slate-400'}`}>
                                        {unreadNotifCount} unread of {scopedNotifications.length}
                                    </p>
                                </div>
                                {unreadNotifCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => markAllNotificationsRead?.(isSuperAdmin ? null : scopedTenantId)}
                                        className="text-xs font-bold text-[#0085F5] hover:underline shrink-0 py-1 px-2"
                                    >
                                        Mark all read
                                    </button>
                                )}
                            </div>

                            <div className="px-4 py-2 border-b border-sky-100/70 bg-white/60 flex items-center gap-2">
                                {['All', 'Unread'].map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setNotifFilter(tab)}
                                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                                            notifFilter === tab
                                                ? 'bg-[#0085F5] text-white'
                                                : 'text-[#486581] hover:bg-sky-50'
                                        }`}
                                    >
                                        {tab === 'All' ? `All (${scopedNotifications.length})` : `Unread (${unreadNotifCount})`}
                                    </button>
                                ))}
                            </div>

                            <div className="max-h-[62dvh] overflow-y-auto divide-y divide-sky-100/70">
                                {scopedNotifications.filter((n) => (notifFilter === 'Unread' ? !n.read : true)).length === 0 ? (
                                    <div className="p-6 text-center text-xs font-semibold text-[#627D98]">
                                        No {notifFilter === 'Unread' ? 'unread ' : ''}notifications in this workspace.
                                    </div>
                                ) : (
                                    scopedNotifications
                                        .filter((n) => (notifFilter === 'Unread' ? !n.read : true))
                                        .map((notif) => (
                                            <button
                                                key={notif.id}
                                                type="button"
                                                onClick={() => {
                                                    setNotifPanelMode('closed');
                                                    markNotificationRead?.(notif.id);
                                                    navigate(notif.route ? `/${rolePath}${notif.route}` : `/${rolePath}/notifications`);
                                                }}
                                                className={`w-full text-left px-4 py-3 transition-colors flex flex-col gap-1 ${
                                                    notif.read ? 'bg-white/40 hover:bg-sky-50/70' : 'bg-[#0085F5]/5 hover:bg-sky-50'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        {notif.type && (
                                                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider shrink-0 ${
                                                                notif.type === 'Alert' || notif.type === 'Warning'
                                                                    ? 'bg-amber-500/12 text-amber-700'
                                                                    : notif.type === 'Success'
                                                                    ? 'bg-emerald-500/12 text-emerald-700'
                                                                    : 'bg-[#0085F5]/12 text-[#0085F5]'
                                                            }`}>
                                                                {notif.type}
                                                            </span>
                                                        )}
                                                        <span className="text-xs font-bold text-[#182B36] truncate">{notif.title}</span>
                                                    </div>
                                                    {!notif.read && (
                                                        <span className="h-2 w-2 rounded-full bg-[#0085F5] shrink-0" />
                                                    )}
                                                </div>
                                                <p className="text-xs text-[#486581] leading-snug">{notif.message}</p>
                                                <span className="text-[11px] font-semibold text-[#627D98]">{notif.time}</span>
                                            </button>
                                        ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Profile Dropdown */}
                <div className="relative" ref={profileMenuRef}>
                    <button
                        type="button"
                        onClick={() => {
                            setNotifPanelMode('closed');
                            setShowProfileMenu((prev) => !prev);
                        }}
                        aria-label="Open session menu"
                        aria-expanded={showProfileMenu}
                        className={`h-10 w-10 rounded-full flex items-center justify-center text-[13px] font-bold text-white cursor-pointer relative hover:brightness-110 transition-all ${
                            isGlassTopbar
                                ? 'bg-gradient-to-r from-[#0085F5] to-[#0072D6] border-2 border-white shadow-[0_4px_16px_rgba(0,133,245,0.30)]'
                                : 'bg-[#312E81] border border-[#4F46E5]/30'
                        }`}
                    >
                        {(user?.name || 'M').charAt(0).toUpperCase()}
                        <div
                            className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-2 rounded-full ${
                                isGlassTopbar ? 'border-white' : 'border-[#111318]'
                            }`}
                            style={{ backgroundColor: accentColor }}
                        />
                    </button>

                    {showProfileMenu && (
                        <>
                            <div
                                className="fixed inset-0 z-40"
                                onClick={() => setShowProfileMenu(false)}
                            />
                            <div
                                style={{ backgroundColor: '#FFFFFF' }}
                                className={`absolute right-0 mt-2 w-64 max-w-[calc(100vw-24px)] rounded-2xl py-1.5 sm:py-2 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200 ${
                                    isGlassTopbar
                                        ? 'glass-profile-dropdown glass-modal-dialog bg-white border border-sky-200/90 shadow-[0_20px_50px_-10px_rgba(15,42,74,0.25)]'
                                        : 'bg-[#1C1F26] border border-[#2D333B] shadow-2xl'
                                }`}
                            >
                                <div className={`px-4 py-3 sm:py-2.5 space-y-1 ${
                                    isGlassTopbar ? 'border-b border-sky-100 bg-[#F0F7FF]/70' : 'border-b border-[#2D333B]'
                                }`}>
                                    <p className={`text-sm sm:text-xs font-bold leading-snug truncate ${isGlassTopbar ? 'text-[#182B36]' : 'text-white'}`}>{user?.name || 'Demo User'}</p>
                                    <p className={`text-xs sm:text-[11px] font-semibold leading-snug truncate ${isGlassTopbar ? 'text-[#0085F5]' : 'text-[#8B5CF6]'}`}>{role}</p>
                                    <div className={`flex items-center gap-1.5 pt-1 text-xs sm:text-[11px] ${isGlassTopbar ? 'text-[#486581]' : 'text-slate-400'}`}>
                                        <Building2 size={13} className={`shrink-0 sm:w-3 sm:h-3 ${isGlassTopbar ? 'text-[#486581]' : 'text-slate-400'}`} />
                                        <span className="truncate text-xs sm:text-[11px] font-medium">{activeCompanyName}</span>
                                    </div>
                                </div>
                                <Link
                                    to={`/${rolePath}/settings`}
                                    onClick={() => setShowProfileMenu(false)}
                                    className={`min-h-[44px] sm:min-h-0 flex items-center gap-3 px-4 py-3 sm:py-2.5 text-sm sm:text-[13px] font-medium transition-colors ${
                                        isGlassTopbar
                                            ? 'text-[#182B36] hover:bg-sky-50/80 hover:text-[#0085F5]'
                                            : 'text-slate-300 hover:bg-[#111318] hover:text-white'
                                    }`}
                                >
                                    <User size={16} className={`shrink-0 ${isGlassTopbar ? 'text-[#486581]' : 'text-slate-400'}`} />
                                    Profile Settings
                                </Link>
                                <div className={`h-px my-1 mx-2 ${isGlassTopbar ? 'bg-sky-100' : 'bg-[#2D333B]'}`} />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowProfileMenu(false);
                                        logout();
                                    }}
                                    className="w-full min-h-[44px] sm:min-h-0 flex items-center gap-3 px-4 py-3 sm:py-2.5 text-sm sm:text-[13px] font-medium text-rose-600 hover:bg-rose-500/10 transition-colors"
                                >
                                    <LogOut size={16} className="shrink-0" />
                                    Logout
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Topbar;
