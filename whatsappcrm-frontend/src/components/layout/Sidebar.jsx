import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import useAppStore, { getRolePath, normalizeRoleKey } from '../../store/useStore';
import { DEFAULT_BRANDING, getContrastTextColor, isValidHexColor } from '../../lib/brandingUtils';
import {
    LayoutDashboard, MessageSquare, LogOut,
    ChevronLeft, ChevronRight, Link2, Bot,
    UserSquare, MessageCircle, Megaphone, Settings, X, Building2, Users as UsersIcon, Wallet, Target, Globe, Layers, Compass, Award, BarChart3
} from 'lucide-react';

const Sidebar = () => {
    const {
        logout,
        role,
        branding,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileMenuOpen,
        setMobileMenuOpen,
    } = useAppStore();

    // Base menu structure with Role-Based Access Control (RBAC) — 3-Tier Consolidated Architecture
    const allMenuItems = [
        {
            path: '/dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT']
        },
        {
            path: '/contacts',
            label: 'Contacts',
            icon: UserSquare,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT']
        },
        {
            path: '/leads',
            label: 'Leads',
            icon: Target,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT']
        },
        {
            path: '/inbox',
            label: 'Inbox / Connect',
            icon: MessageSquare,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT']
        },
        {
            path: '/integrations',
            label: 'Integrations',
            icon: Link2,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/sales-agent',
            label: 'Sales Agent',
            icon: Bot,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/meta-ads',
            label: 'Meta & Google Ads',
            icon: Megaphone,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/lead-sources',
            label: 'Lead Sources',
            icon: Globe,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/comments',
            label: 'Social Comments',
            icon: MessageCircle,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/external-integrations',
            label: 'External Software',
            icon: Layers,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/google-scraper',
            label: 'Google Scraper',
            icon: Compass,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/customers',
            label: 'Customers',
            icon: Building2,
            roles: ['SUPER_ADMIN']
        },
        {
            path: '/meta-onboarding',
            label: 'Meta Tech Partner',
            icon: Award,
            roles: ['SUPER_ADMIN']
        },
        {
            path: '/billing',
            label: 'Wallet & Billing',
            icon: Wallet,
            roles: ['SUPER_ADMIN']
        },
        {
            path: '/wallet',
            label: 'Wallet & Billing',
            icon: Wallet,
            roles: ['ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/reports',
            label: 'Reports',
            icon: BarChart3,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT']
        },
        {
            path: '/users',
            label: 'Users',
            icon: UsersIcon,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN']
        },
        {
            path: '/settings',
            label: 'Settings',
            icon: Settings,
            roles: ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT']
        }
    ];

    const normalizedRole = normalizeRoleKey(role);
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN';
    const isAgentRole = ['AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'].includes(normalizedRole);
    const isAdminView = ['ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT', 'MANAGER', 'COUNSELOR', 'TEAM_LEADER'].includes(normalizedRole);
    const isGlassSidebar = isSuperAdmin || isAdminView;

    const menuItems = allMenuItems.filter((item) => item.roles.includes(normalizedRole));
    const rolePath = getRolePath(role);

    const activeBranding = { ...DEFAULT_BRANDING, ...(branding || {}) };
    const brandPrimary = isValidHexColor(activeBranding.primaryColor)
        ? activeBranding.primaryColor
        : DEFAULT_BRANDING.primaryColor;
    const isCustomPrimary = brandPrimary.toUpperCase() !== DEFAULT_BRANDING.primaryColor.toUpperCase();
    const primaryFg = getContrastTextColor(brandPrimary);

    // Close mobile/tablet drawer on Escape key & lock background scroll while open
    useEffect(() => {
        if (!mobileMenuOpen) return undefined;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [mobileMenuOpen, setMobileMenuOpen]);

    return (
        <>
            {/* Mobile & Tablet Drawer Backdrop */}
            {mobileMenuOpen && (
                <div
                    role="presentation"
                    aria-hidden="true"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`fixed inset-0 z-40 backdrop-blur-sm lg:hidden ${
                        isGlassSidebar ? 'bg-slate-900/30' : 'bg-black/60'
                    }`}
                />
            )}

            <aside
                aria-label="Primary navigation"
                className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 w-72 ${
                    isAgentRole ? 'max-lg:h-[100dvh] max-lg:max-h-[100dvh]' : ''
                } ${
                    isGlassSidebar
                        ? `glass-sidebar text-[#182B36] ${isAgentRole ? 'max-lg:!bg-[#EFF8FF]/95 max-lg:backdrop-blur-xl' : ''}`
                        : 'bg-[#111318] border-r border-slate-800 shadow-2xl text-white'
                } ${
                    sidebarCollapsed ? 'lg:w-20' : 'lg:w-60 xl:w-64 2xl:w-72'
                } ${
                    mobileMenuOpen
                        ? 'translate-x-0 pointer-events-auto'
                        : '-translate-x-full pointer-events-none lg:translate-x-0 lg:pointer-events-auto'
                }`}
            >
                {/* Header / Logo */}
                <div className={`flex items-center justify-between h-[72px] px-4 lg:px-5 relative overflow-hidden shrink-0 gap-2 ${
                    isGlassSidebar ? 'border-b border-white/80' : 'border-b border-slate-800/50'
                }`}>
                    <div
                        className={`flex items-center gap-2.5 overflow-hidden transition-all duration-300 h-full min-w-0 ${
                            sidebarCollapsed ? 'lg:opacity-0 lg:w-0' : 'opacity-100 w-full'
                        }`}
                    >
                        {activeBranding.logoDataUrl && (
                            <img
                                src={activeBranding.logoDataUrl}
                                alt={`${activeBranding.appName} logo`}
                                className={`h-8 w-8 rounded-lg object-contain p-0.5 shrink-0 ${
                                    isGlassSidebar ? 'bg-white shadow-sm border border-white/90' : 'bg-white/5'
                                }`}
                            />
                        )}
                        <div className="min-w-0 flex flex-col">
                            <span className={`text-[18px] font-black tracking-tight whitespace-nowrap truncate ${
                                isGlassSidebar ? 'text-[#182B36]' : 'text-white'
                            }`}>
                                {activeBranding.appName || 'WhatsApp CRM'}
                            </span>
                            {activeBranding.companyName &&
                                activeBranding.companyName !== activeBranding.appName && (
                                    <span className={`text-[11px] font-semibold truncate ${
                                        isGlassSidebar ? 'text-[#486581]' : 'text-slate-400'
                                    }`}>
                                        {activeBranding.companyName}
                                    </span>
                                )}
                        </div>
                    </div>

                    {/* Desktop Collapse Button */}
                    <button
                        type="button"
                        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                        className={`hidden lg:flex h-8 w-8 rounded-lg items-center justify-center transition-colors z-10 shrink-0 ${
                            sidebarCollapsed ? 'mx-auto' : ''
                        } ${
                            isGlassSidebar
                                ? 'text-[#627D98] hover:text-[#0085F5] hover:bg-white/80'
                                : 'text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                    >
                        {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                    </button>

                    {/* Mobile & Tablet Close Button */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-label="Close navigation menu"
                        className={`lg:hidden rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                            isAgentRole
                                ? 'h-11 w-11 text-[#182B36] bg-white/85 border border-sky-200/80 shadow-sm hover:text-[#0085F5] hover:bg-white'
                                : isGlassSidebar
                                    ? 'h-9 w-9 text-[#627D98] hover:text-[#0085F5] hover:bg-white/80'
                                    : 'h-9 w-9 text-slate-400 hover:text-white hover:bg-slate-800'
                        }`}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Navigation Links */}
                <nav className={`flex-1 min-h-0 px-3 py-5 space-y-2 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]`}>
                    {menuItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={`/${rolePath}${item.path}`}
                            onClick={() => setMobileMenuOpen(false)}
                            style={({ isActive }) =>
                                isActive && isCustomPrimary && !isGlassSidebar
                                    ? {
                                          backgroundColor: brandPrimary,
                                          color: primaryFg,
                                      }
                                    : undefined
                            }
                            className={({ isActive }) =>
                                `flex items-center min-h-[44px] px-4 py-3 rounded-xl transition-all duration-200 group relative overflow-hidden ${
                                    isActive
                                        ? isGlassSidebar
                                            ? 'bg-gradient-to-r from-[#0085F5] to-[#0072D6] text-white shadow-[0_4px_14px_rgba(0,133,245,0.28)] font-bold'
                                            : 'bg-[#1C1F26] text-white shadow-sm'
                                        : isGlassSidebar
                                            ? `${isAgentRole ? 'max-lg:text-[#1E3A5F]' : ''} text-[#486581] hover:bg-white/80 hover:text-[#0085F5] font-medium`
                                            : 'text-slate-400 hover:bg-[#1C1F26]/50 hover:text-slate-200'
                                }`
                            }
                            title={sidebarCollapsed ? item.label : undefined}
                        >
                            {({ isActive }) => (
                                <>
                                    <div
                                        className={`w-5 h-5 flex items-center justify-center transition-transform duration-200 shrink-0 ${
                                            sidebarCollapsed ? 'lg:mx-auto' : ''
                                        } ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}
                                    >
                                        <item.icon size={20} />
                                    </div>
                                    <span
                                        className={`ml-4 ${isAgentRole ? 'max-lg:text-[14px]' : ''} text-[13px] whitespace-nowrap ${
                                            sidebarCollapsed ? 'lg:hidden' : ''
                                        } ${isGlassSidebar ? (isActive ? 'font-bold' : 'font-semibold') : 'font-medium'}`}
                                    >
                                        {item.label}
                                    </span>
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* Logout Button */}
                <div className={`p-4 pb-safe shrink-0 ${
                    isGlassSidebar ? 'border-t border-white/80' : 'border-t border-slate-800/50'
                }`}>
                    <button
                        type="button"
                        onClick={() => {
                            setMobileMenuOpen(false);
                            logout();
                        }}
                        className={`flex items-center min-h-[44px] px-4 py-3.5 rounded-xl transition-all duration-200 w-full group overflow-hidden relative ${
                            sidebarCollapsed ? 'lg:justify-center' : ''
                        } ${
                            isGlassSidebar
                                ? 'text-rose-600 hover:bg-rose-50/80 hover:text-rose-700'
                                : 'text-slate-400 hover:bg-rose-500/10 hover:text-rose-400'
                        }`}
                        title={sidebarCollapsed ? 'Terminate Session' : undefined}
                    >
                        <div className="flex items-center justify-center transition-transform duration-200 group-hover:scale-110 shrink-0">
                            <LogOut size={20} />
                        </div>
                        <span
                            className={`ml-4 text-xs font-bold uppercase tracking-widest whitespace-nowrap ${
                                sidebarCollapsed ? 'lg:hidden' : ''
                            }`}
                        >
                            Terminate Session
                        </span>
                    </button>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
