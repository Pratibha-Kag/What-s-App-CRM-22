import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Building2,
    Users,
    CheckCircle2,
    MessageSquare,
    Wallet,
    Package,
    Activity,
    Search,
    ChevronDown,
    ChevronRight,
    ArrowUpRight,
    Filter,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
} from 'recharts';
import useAppStore from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import { mockCustomerActivityFeed, mockWalletConfig } from '../mock/mockData';
import { formatCurrency, getWalletHealth } from '../lib/walletUtils';
import '../styles/glassmorphismLanding.css';

const STATUS_STYLES = {
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Inactive: 'bg-slate-100 text-slate-700 border-slate-200',
    Suspended: 'bg-rose-50 text-rose-700 border-rose-200',
};

const FilterDropdown = ({ label, value, options, onChange, align = 'left', className = '' }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const handleOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        const handleKey = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open]);

    const current = options.find((o) => o.value === value) || options[0];

    return (
        <div ref={ref} className={`relative ${className}`}>
            <button
                type="button"
                aria-label={label}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="w-full min-h-[40px] bg-white/90 hover:bg-white border border-slate-200/90 rounded-xl px-3 py-2 text-xs text-[#182B36] font-bold flex items-center justify-between gap-2 focus:outline-none focus:border-[#0085F5] focus:ring-2 focus:ring-[#0085F5]/20 cursor-pointer shadow-sm transition-colors"
            >
                <span className="truncate">{current?.label}</span>
                <ChevronDown size={14} className={`shrink-0 text-[#486581] transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div
                    role="listbox"
                    className={`absolute top-full mt-1.5 ${align === 'right' ? 'right-0' : 'left-0'} w-56 sm:w-60 max-w-[calc(100vw-2.5rem)] bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-[0_12px_30px_rgba(15,42,74,0.14)] p-1 z-40`}
                >
                    {options.map((opt) => {
                        const active = opt.value === value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => {
                                    onChange(opt.value);
                                    setOpen(false);
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold whitespace-normal break-words transition-colors ${
                                    active
                                        ? 'bg-[#0085F5] text-white'
                                        : 'text-[#182B36] hover:bg-sky-50/90'
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

const SuperAdminDashboard = () => {
    const { customers, walletTransactions, fetchCustomers } = useAppStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [softwareFilter, setSoftwareFilter] = useState('All');

    useEffect(() => {
        if (isApiAuthEnabled()) {
            fetchCustomers().catch(() => {});
        }
    }, [fetchCustomers]);

    const metrics = useMemo(() => {
        const total = customers.length;
        const active = customers.filter((c) => c.status === 'Active').length;
        const inactive = customers.filter((c) => c.status === 'Inactive').length;
        const suspended = customers.filter((c) => c.status === 'Suspended').length;

        const totalContacts = customers.reduce((sum, c) => sum + (Number(c.contactsCount) || 0), 0);
        const totalConversions = customers.reduce((sum, c) => sum + (Number(c.conversionsCount) || 0), 0);
        const totalMessages = customers.reduce((sum, c) => sum + (Number(c.messagesSent) || 0), 0);
        const totalQuota = customers.reduce((sum, c) => sum + (Number(c.monthlyQuotaCount) || 0), 0);
        const totalWallet = customers.reduce((sum, c) => sum + (Number(c.walletBalance) || 0), 0);
        const lowWalletsCount = customers.filter(
            (c) => (Number(c.walletBalance) || 0) <= mockWalletConfig.lowBalanceThreshold
        ).length;
        const totalRecharged = (walletTransactions || [])
            .filter((t) => (t.type === 'Recharge' || t.type === 'Credit') && t.status === 'Success')
            .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        const activeResellMrr = customers
            .filter((c) => (c.reselling?.status || c.status) === 'Active')
            .reduce((sum, c) => sum + (Number(c.reselling?.monthlyPrice) || 0), 0);

        return {
            total,
            active,
            inactive,
            suspended,
            totalContacts,
            totalConversions,
            totalMessages,
            totalQuota,
            totalWallet,
            lowWalletsCount,
            totalRecharged,
            activeResellMrr,
        };
    }, [customers, walletTransactions]);

    const softwareOptions = useMemo(
        () => ['All', ...new Set(customers.map((c) => c.assignedSoftware).filter(Boolean))],
        [customers]
    );

    const filteredCustomers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return customers.filter((c) => {
            if (statusFilter !== 'All' && c.status !== statusFilter) return false;
            if (softwareFilter !== 'All' && c.assignedSoftware !== softwareFilter) return false;
            if (q) {
                return (
                    (c.companyName || '').toLowerCase().includes(q) ||
                    (c.workspaceCode || '').toLowerCase().includes(q) ||
                    (c.contactPerson || '').toLowerCase().includes(q) ||
                    (c.assignedSoftware || '').toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [customers, searchQuery, statusFilter, softwareFilter]);

    const chartData = useMemo(
        () =>
            customers.map((c) => ({
                name: c.companyName.split(' ')[0],
                messagesK: Number(((c.messagesSent || 0) / 1000).toFixed(1)),
                conversions: c.conversionsCount || 0,
            })),
        [customers]
    );

    const resellingBreakdown = useMemo(() => {
        const map = {};
        customers.forEach((c) => {
            const prod = c.reselling?.product || c.assignedSoftware || 'Standard';
            if (!map[prod]) {
                map[prod] = { product: prod, count: 0, mrr: 0 };
            }
            map[prod].count += 1;
            if ((c.reselling?.status || c.status) === 'Active') {
                map[prod].mrr += Number(c.reselling?.monthlyPrice) || 0;
            }
        });
        return Object.values(map);
    }, [customers]);

    const cards = [
        {
            title: 'Customers Overview',
            value: metrics.total,
            subtitle: `${metrics.active} Active • ${metrics.inactive} Inactive • ${metrics.suspended} Suspended`,
            icon: Building2,
            bgLight: 'bg-indigo-50/90',
            textLight: 'text-indigo-600',
        },
        {
            title: 'Contacts & Conversions',
            value: metrics.totalContacts.toLocaleString(),
            subtitle: `${metrics.totalConversions.toLocaleString()} Successful Conversions`,
            icon: CheckCircle2,
            bgLight: 'bg-emerald-50/90',
            textLight: 'text-emerald-600',
        },
        {
            title: 'WhatsApp Message Usage',
            value: `${(metrics.totalMessages / 1000).toFixed(1)}k`,
            subtitle: `of ${(metrics.totalQuota / 1000).toFixed(0)}k monthly platform quota`,
            icon: MessageSquare,
            bgLight: 'bg-sky-50/90',
            textLight: 'text-[#0085F5]',
        },
        {
            title: 'Platform Wallet Pool',
            value: formatCurrency(metrics.totalWallet),
            subtitle: `${metrics.lowWalletsCount} low/insufficient • +${formatCurrency(metrics.totalRecharged)} recharged`,
            icon: Wallet,
            bgLight: 'bg-amber-50/90',
            textLight: 'text-amber-600',
        },
    ];

    return (
        <div className="super-admin-glass-root p-4 sm:p-6 md:p-8 space-y-6 max-w-[1600px] mx-auto pb-20 text-[#182B36] min-w-0 relative">
            <div className="relative z-10 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="min-w-0">
                        <h1 className="text-[24px] sm:text-[28px] font-bold text-[#182B36] tracking-tight mb-1">
                            Super Admin Dashboard
                        </h1>
                        <p className="text-[12px] sm:text-[13px] font-bold text-[#486581] uppercase tracking-widest">
                            Platform Customers, Usage, Reselling & Wallet Summary
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto shrink-0">
                        <Link
                            to="/super-admin/billing"
                            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl glass-card border border-white/80 hover:border-[#0085F5] text-[#182B36] hover:text-[#0085F5] text-xs font-black uppercase tracking-widest transition-all shadow-sm w-full sm:w-auto shrink-0"
                        >
                            <Wallet size={15} />
                            <span>Wallet & Billing</span>
                        </Link>
                        <Link
                            to="/super-admin/customers"
                            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl glass-button-primary text-white text-xs font-black uppercase tracking-widest transition-all shadow-md w-full sm:w-auto shrink-0"
                        >
                            <span>Manage Customers</span>
                            <ArrowUpRight size={15} />
                        </Link>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 min-[340px]:grid-cols-2 xl:grid-cols-4 auto-rows-fr gap-2.5 sm:gap-6">
                    {cards.map((card, i) => (
                        <div
                            key={i}
                            className="glass-card h-full flex flex-col justify-between rounded-2xl sm:rounded-[20px] p-3.5 sm:p-6 border border-white/80 hover:border-sky-300 shadow-[0_4px_20px_rgba(35,115,185,0.06)] transition-all min-w-0"
                        >
                            <div>
                                <div className="flex items-center justify-between mb-2.5 sm:mb-4">
                                    <div className={`h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl ${card.bgLight} ${card.textLight} flex items-center justify-center border border-white/80 shrink-0 shadow-sm`}>
                                        <card.icon className="w-[18px] h-[18px] sm:w-[22px] sm:h-[22px]" />
                                    </div>
                                </div>
                                <h3 className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] mb-1 leading-snug break-words">
                                    {card.title}
                                </h3>
                                <div className="text-[22px] sm:text-[32px] font-black text-[#182B36] tracking-tight sm:tracking-tighter mb-1 leading-tight break-words">
                                    {card.value}
                                </div>
                            </div>
                            <p className="text-[11px] sm:text-xs font-medium text-[#627D98] leading-snug break-words sm:truncate">{card.subtitle}</p>
                        </div>
                    ))}
                </div>

                {/* Charts & Software Reselling Overview */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* Customer Usage Chart */}
                    <div className="xl:col-span-7 glass-card rounded-[20px] border border-white/80 p-5 sm:p-6 min-w-0 shadow-[0_4px_20px_rgba(35,115,185,0.06)]">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                            <div>
                                <h2 className="text-[16px] font-bold text-[#182B36]">Customer Usage & Conversions</h2>
                                <p className="text-xs text-[#486581]">WhatsApp messages (k) vs. conversions per account</p>
                            </div>
                            <span className="text-[11px] font-bold uppercase tracking-widest text-[#0085F5] bg-[#EAF5FE] border border-sky-200 px-3 py-1 rounded-full">
                                {customers.length} Accounts
                            </span>
                        </div>
                        <div className="h-[260px] w-full min-w-0">
                            <ResponsiveContainer width="100%" height={260} minWidth={0}>
                                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 133, 245, 0.12)" vertical={false} />
                                    <XAxis dataKey="name" stroke="#627D98" fontSize={12} tickLine={false} />
                                    <YAxis stroke="#627D98" fontSize={12} tickLine={false} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                            borderColor: '#BAE3FF',
                                            borderRadius: '12px',
                                            color: '#182B36',
                                            boxShadow: '0 8px 24px rgba(35, 115, 185, 0.12)',
                                        }}
                                    />
                                    <Bar dataKey="messagesK" name="Messages (k)" fill="#0085F5" radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="conversions" name="Conversions" fill="#10B981" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Software Reselling Overview */}
                    <div className="xl:col-span-5 glass-card rounded-[20px] border border-white/80 p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0 shadow-[0_4px_20px_rgba(35,115,185,0.06)]">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200 shrink-0 shadow-sm">
                                    <Package size={20} />
                                </div>
                                <div>
                                    <h2 className="text-[16px] font-bold text-[#182B36]">Software Reselling Overview</h2>
                                    <p className="text-xs text-[#486581]">Active subscriptions & product mix</p>
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <p className="text-[10px] font-black uppercase tracking-widest text-[#486581]">Active MRR</p>
                                <p className="text-lg font-black text-emerald-600">${metrics.activeResellMrr.toLocaleString()}/mo</p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {resellingBreakdown.map((item) => (
                                <div
                                    key={item.product}
                                    className="p-3.5 rounded-xl glass-card-subtle flex items-center justify-between gap-3 transition-all"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-[#182B36] truncate">{item.product}</p>
                                        <p className="text-xs text-[#627D98]">{item.count} assigned {item.count === 1 ? 'account' : 'accounts'}</p>
                                    </div>
                                    <span className="text-xs font-black text-[#0085F5] bg-[#EAF5FE] border border-sky-200 px-2.5 py-1 rounded-lg shrink-0">
                                        ${item.mrr}/mo
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Customer Performance Table + Recent Activity */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* Customer Performance & Wallet Table */}
                    <div className="xl:col-span-8 glass-card rounded-[20px] border border-white/80 overflow-hidden flex flex-col min-w-0 shadow-[0_4px_20px_rgba(35,115,185,0.06)]">
                        <div className="p-4 sm:p-6 border-b border-white/70 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="h-8 w-8 rounded-lg bg-sky-50 text-[#0085F5] flex items-center justify-center border border-sky-200 shrink-0 shadow-sm">
                                        <Users size={16} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h2 className="text-[16px] font-bold text-[#182B36] break-words">Customer Performance & Wallet Overview</h2>
                                        <p className="text-xs text-[#486581]">Live customer balances, message usage, and wallet health</p>
                                    </div>
                                </div>
                                <Link
                                    to="/super-admin/billing"
                                    className="text-xs font-bold uppercase tracking-widest text-[#0085F5] hover:text-[#0072D6] inline-flex items-center gap-1 transition-colors"
                                >
                                    Wallet & Billing <ChevronRight size={14} />
                                </Link>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <div className="relative flex-1 min-w-0">
                                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0085F5]" />
                                    <input
                                        type="text"
                                        placeholder="Search company, code, contact, or software..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full min-h-[40px] bg-white/90 border border-slate-200/90 rounded-xl pl-9 pr-3 py-2 text-xs text-[#182B36] font-medium placeholder:text-[#627D98] placeholder:font-bold focus:outline-none focus:border-[#0085F5] focus:ring-2 focus:ring-[#0085F5]/20 shadow-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-2 sm:flex sm:flex-nowrap gap-2 w-full sm:w-auto">
                                    <FilterDropdown
                                        label="Filter by customer status"
                                        value={statusFilter}
                                        onChange={setStatusFilter}
                                        align="left"
                                        className="min-w-0 sm:min-w-[125px]"
                                        options={[
                                            { value: 'All', label: 'All Status' },
                                            { value: 'Active', label: 'Active' },
                                            { value: 'Inactive', label: 'Inactive' },
                                            { value: 'Suspended', label: 'Suspended' },
                                        ]}
                                    />
                                    <FilterDropdown
                                        label="Filter by software product"
                                        value={softwareFilter}
                                        onChange={setSoftwareFilter}
                                        align="right"
                                        className="min-w-0 sm:max-w-[200px]"
                                        options={softwareOptions.map((sw) => ({
                                            value: sw,
                                            label: sw === 'All' ? 'All Software' : sw,
                                        }))}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[740px]">
                                <thead className="bg-slate-50/80">
                                    <tr>
                                        {['Customer', 'Status', 'Contacts / Conv.', 'WA Usage', 'Wallet Balance', 'Software'].map((h) => (
                                            <th key={h} className="py-3.5 px-4 sm:px-5 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-slate-200/80">
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCustomers.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="py-10 text-center text-sm text-[#486581]">
                                                No customers match the current search or filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredCustomers.map((cust) => {
                                            const pct = cust.monthlyQuotaCount
                                                ? Math.min(100, Math.round(((cust.messagesSent || 0) / cust.monthlyQuotaCount) * 100))
                                                : 0;
                                            return (
                                                <tr key={cust.id} className="border-b border-slate-200/60 hover:bg-white/90 transition-colors">
                                                    <td className="py-3.5 px-4 sm:px-5">
                                                        <p className="text-sm font-bold text-[#182B36]">{cust.companyName}</p>
                                                        <p className="text-xs text-[#627D98]">{cust.workspaceCode} • {cust.contactPerson}</p>
                                                    </td>
                                                    <td className="py-3.5 px-4 sm:px-5">
                                                        <span className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border ${STATUS_STYLES[cust.status] || STATUS_STYLES.Active}`}>
                                                            {cust.status}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 sm:px-5 text-xs text-[#182B36]">
                                                        <span className="font-bold">{(cust.contactsCount || 0).toLocaleString()}</span>
                                                        <span className="text-slate-400 mx-1">/</span>
                                                        <span className="text-emerald-600 font-bold">{(cust.conversionsCount || 0).toLocaleString()}</span>
                                                    </td>
                                                    <td className="py-3.5 px-4 sm:px-5">
                                                        <div className="w-28 space-y-1">
                                                            <div className="flex justify-between text-[11px] text-[#486581]">
                                                                <span>{((cust.messagesSent || 0) / 1000).toFixed(1)}k</span>
                                                                <span>{pct}%</span>
                                                            </div>
                                                            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/80">
                                                                <div
                                                                    className="h-full bg-[#0085F5] rounded-full"
                                                                    style={{ width: `${pct}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3.5 px-4 sm:px-5">
                                                        <span className={`text-sm font-bold block ${getWalletHealth(cust.walletBalance).textClass}`}>
                                                            {formatCurrency(cust.walletBalance)}
                                                        </span>
                                                        {getWalletHealth(cust.walletBalance).key !== 'Healthy' && (
                                                            <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${getWalletHealth(cust.walletBalance).badgeClass}`}>
                                                                {getWalletHealth(cust.walletBalance).label}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="py-3.5 px-4 sm:px-5 text-xs text-[#486581] font-semibold">
                                                        {cust.assignedSoftware}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Customer Activity */}
                    <div className="xl:col-span-4 glass-card rounded-[20px] border border-white/80 p-5 sm:p-6 flex flex-col min-w-0 shadow-[0_4px_20px_rgba(35,115,185,0.06)]">
                        <div className="flex items-center gap-3 mb-5">
                            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200 shrink-0 shadow-sm">
                                <Activity size={16} />
                            </div>
                            <h2 className="text-[16px] font-bold text-[#182B36]">Recent Customer Activity</h2>
                        </div>

                        <div className="space-y-3 flex-1">
                            {mockCustomerActivityFeed.map((item) => (
                                <div
                                    key={item.id}
                                    className="p-3.5 rounded-xl glass-card-subtle space-y-1 transition-all"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-[#182B36] truncate">{item.customerName}</span>
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#0085F5] bg-[#EAF5FE] border border-sky-200 px-2 py-0.5 rounded shrink-0">
                                            {item.category}
                                        </span>
                                    </div>
                                    <p className="text-xs text-[#334E68] leading-snug font-medium">{item.event}</p>
                                    <p className="text-[11px] text-[#627D98] font-semibold">{item.time}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SuperAdminDashboard;
