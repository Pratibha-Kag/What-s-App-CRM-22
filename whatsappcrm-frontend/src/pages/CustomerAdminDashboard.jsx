import React, { useEffect, useMemo, useState } from 'react';
import {
    Users,
    Target,
    CheckCircle2,
    MessageSquare,
    Wallet,
    Activity,
    Building2,
    ChevronRight,
    UserCheck,
    ShieldCheck,
    BarChart3,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
} from 'recharts';
import useAppStore from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import {
    formatCurrency,
    getCustomerWalletSummary,
    getWalletHealth,
} from '../lib/walletUtils';

const CustomerAdminDashboard = () => {
    const { customers, selectedAccount, walletTransactions, messagePricing, fetchCustomers } = useAppStore();
    const [chartMode, setChartMode] = useState('conversions'); // 'conversions' | 'messages'

    useEffect(() => {
        if (isApiAuthEnabled()) {
            fetchCustomers().catch(() => {});
        }
    }, [fetchCustomers]);

    // Resolve live customer record from Zustand store matching selectedAccount
    const customer = useMemo(() => {
        if (customers && customers.length > 0) {
            if (selectedAccount?.id && selectedAccount.id !== 'platform') {
                return customers.find((c) => c.id === selectedAccount.id) || customers[0];
            }
            return customers[0];
        }
        if (selectedAccount?.id && selectedAccount.id !== 'platform') {
            return selectedAccount;
        }
        return null;
    }, [customers, selectedAccount]);

    if (!customer) {
        return (
            <div className="p-6 text-[#182B36] font-semibold">No customer workspace selected.</div>
        );
    }

    const conversionRate = customer.leadsCount
        ? Math.round(((customer.conversionsCount || 0) / customer.leadsCount) * 100)
        : 0;
    const usagePercent = customer.monthlyQuotaCount
        ? Math.min(100, Math.round(((customer.messagesSent || 0) / customer.monthlyQuotaCount) * 100))
        : 0;
    const balanceHealth = getWalletHealth(customer.walletBalance);
    const walletSummary = getCustomerWalletSummary(customer.id, walletTransactions, messagePricing);

    const kpiCards = [
        {
            title: 'Total Contacts',
            value: (customer.contactsCount || 0).toLocaleString(),
            subtitle: `${customer.activeSeats || 0} active team seats`,
            icon: Users,
            iconBg: 'bg-[#0085F5]/10',
            iconColor: 'text-[#0085F5]',
            borderColor: 'border-[#0085F5]/20',
        },
        {
            title: 'Total Leads',
            value: (customer.leadsCount || 0).toLocaleString(),
            subtitle: `Captured across ${customer.companyName}`,
            icon: Target,
            iconBg: 'bg-[#4BACF7]/15',
            iconColor: 'text-[#0072D6]',
            borderColor: 'border-[#4BACF7]/30',
        },
        {
            title: 'Successful Conversions',
            value: (customer.conversionsCount || 0).toLocaleString(),
            subtitle: `${conversionRate}% lead conversion rate`,
            icon: CheckCircle2,
            iconBg: 'bg-emerald-500/10',
            iconColor: 'text-emerald-600',
            borderColor: 'border-emerald-500/20',
        },
        {
            title: 'WhatsApp Message Usage',
            value: `${((customer.messagesSent || 0) / 1000).toFixed(1)}k`,
            subtitle: `${usagePercent}% of ${customer.monthlyQuota || 'monthly quota'}`,
            icon: MessageSquare,
            iconBg: 'bg-purple-500/10',
            iconColor: 'text-purple-600',
            borderColor: 'border-purple-500/20',
        },
        {
            title: 'Wallet Balance',
            value: formatCurrency(customer.walletBalance),
            subtitle: `${balanceHealth.label} • Recharged ${formatCurrency(walletSummary.totalRecharged)}`,
            icon: Wallet,
            iconBg: balanceHealth.key === 'Healthy' ? 'bg-sky-500/10' : 'bg-rose-500/10',
            iconColor: balanceHealth.key === 'Healthy' ? 'text-[#0085F5]' : 'text-rose-600',
            borderColor: balanceHealth.key === 'Healthy' ? 'border-[#0085F5]/25' : 'border-rose-500/25',
        },
    ];

    return (
        <div className="p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-6 w-full max-w-[1600px] mx-auto pb-20 text-[#182B36] min-w-0">
            {/* Customer Workspace Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-xl glass-pill text-[11px] font-semibold text-[#0085F5]">
                            <Building2 size={13} className="shrink-0" />
                            <span>{customer.workspaceCode}</span>
                        </span>
                        <span className="inline-flex items-center h-7 px-2.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                            {customer.status} • {customer.planTier}
                        </span>
                    </div>
                    <h1 className="text-xl sm:text-[28px] md:text-[30px] font-bold sm:font-extrabold text-[#182B36] tracking-tight leading-snug break-words">
                        {customer.companyName} Dashboard
                    </h1>
                    <p className="text-xs sm:text-[13px] font-medium sm:font-semibold text-[#486581] mt-1 leading-relaxed break-words">
                        {customer.assignedSoftware} • {customer.whatsappNumber}
                    </p>
                </div>

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full md:w-auto shrink-0">
                    <Link
                        to="/admin/leads"
                        className="min-[360px]:col-span-2 sm:w-auto glass-btn-primary inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm whitespace-nowrap"
                    >
                        <UserCheck size={14} className="shrink-0" />
                        <span>Assign Leads</span>
                    </Link>
                    <Link
                        to="/admin/users"
                        className="w-full sm:w-auto glass-btn-secondary inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm whitespace-nowrap"
                    >
                        <Users size={14} className="shrink-0" />
                        <span>Manage Team</span>
                    </Link>
                    <Link
                        to="/admin/contacts"
                        className="w-full sm:w-auto glass-btn-secondary inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-sm whitespace-nowrap"
                    >
                        <span>Contacts</span>
                        <ChevronRight size={14} className="shrink-0" />
                    </Link>
                </div>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 auto-rows-fr gap-2.5 sm:gap-4 items-stretch">
                {kpiCards.map((card, i) => (
                    <div
                        key={i}
                        className={`h-full flex flex-col justify-between glass-panel rounded-2xl p-3 sm:p-5 min-w-0 relative group ${
                            i === kpiCards.length - 1 ? 'min-[340px]:col-span-2 lg:col-span-1' : ''
                        }`}
                    >
                        <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
                            <div className={`h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl ${card.iconBg} ${card.iconColor} ${card.borderColor} border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-sm`}>
                                <card.icon size={18} className="sm:w-[22px] sm:h-[22px]" />
                            </div>
                            <div className="text-lg sm:text-2xl xl:text-[22px] 2xl:text-[26px] font-bold sm:font-extrabold text-[#182B36] tracking-tight leading-none text-right whitespace-nowrap">
                                {card.value}
                            </div>
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#334E68] mb-0.5 leading-snug break-words">
                                {card.title}
                            </h3>
                            <p className="text-[11px] sm:text-xs font-medium text-[#486581] leading-snug break-words">{card.subtitle}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Performance Chart & Usage Quota */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-8 glass-panel p-5 sm:p-6 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                        <div>
                            <h2 className="text-[17px] font-extrabold text-[#182B36]">
                                Lead Conversion & Messaging Performance
                            </h2>
                            <p className="text-xs font-medium text-[#486581]">
                                6-month trend for {customer.companyName}
                            </p>
                        </div>
                        <div className="inline-flex flex-wrap glass-pill p-1 rounded-xl max-w-full">
                            <button
                                type="button"
                                onClick={() => setChartMode('conversions')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                    chartMode === 'conversions'
                                        ? 'bg-[#0085F5] text-white shadow-[0_4px_16px_rgba(0,133,245,0.25)]'
                                        : 'text-[#486581] hover:text-[#182B36]'
                                }`}
                            >
                                Leads & Conversions
                            </button>
                            <button
                                type="button"
                                onClick={() => setChartMode('messages')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                    chartMode === 'messages'
                                        ? 'bg-[#0085F5] text-white shadow-[0_4px_16px_rgba(0,133,245,0.25)]'
                                        : 'text-[#486581] hover:text-[#182B36]'
                                }`}
                            >
                                Messages
                            </button>
                        </div>
                    </div>

                    <div className="h-[270px] w-full min-w-0">
                        <ResponsiveContainer width="100%" height={270} minWidth={0}>
                            <AreaChart
                                data={customer.monthlyPerformance || []}
                                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0085F5" stopOpacity={0.35}/>
                                        <stop offset="95%" stopColor="#0085F5" stopOpacity={0.0}/>
                                    </linearGradient>
                                    <linearGradient id="colorConv" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.35}/>
                                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(200, 230, 248, 0.65)" vertical={false} />
                                <XAxis dataKey="month" stroke="#627D98" fontSize={12} tickLine={false} />
                                <YAxis stroke="#627D98" fontSize={12} tickLine={false} />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                        borderColor: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        boxShadow: '0 10px 30px rgba(35, 115, 185, 0.12)',
                                        color: '#182B36',
                                        fontWeight: 600,
                                    }}
                                />
                                {chartMode === 'conversions' ? (
                                    <>
                                        <Area
                                            type="monotone"
                                            dataKey="leads"
                                            name="Leads"
                                            stroke="#0085F5"
                                            strokeWidth={2.5}
                                            fill="url(#colorLeads)"
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="conversions"
                                            name="Conversions"
                                            stroke="#10B981"
                                            strokeWidth={2.5}
                                            fill="url(#colorConv)"
                                        />
                                    </>
                                ) : (
                                    <Area
                                        type="monotone"
                                        dataKey="messages"
                                        name="WhatsApp Messages"
                                        stroke="#0085F5"
                                        strokeWidth={2.5}
                                        fill="url(#colorLeads)"
                                    />
                                )}
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Quota & Display-Only Wallet Summary */}
                <div className="xl:col-span-4 glass-panel p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0">
                    <div>
                        <h2 className="text-[17px] font-extrabold text-[#182B36] mb-1">Workspace Health & Wallet</h2>
                        <p className="text-xs font-medium text-[#486581]">Account summary for {customer.contactPerson}</p>
                    </div>

                    <div className="space-y-4">
                        <div className="p-4 rounded-2xl glass-panel-subtle space-y-2.5">
                            <div className="flex justify-between text-xs font-bold">
                                <span className="text-[#334E68]">WhatsApp Quota Used</span>
                                <span className="text-[#0085F5] font-black">{usagePercent}%</span>
                            </div>
                            <div className="h-2.5 w-full bg-sky-100 rounded-full overflow-hidden border border-white/80">
                                <div
                                    className="h-full bg-gradient-to-r from-[#0085F5] to-[#4BACF7] rounded-full transition-all duration-500 shadow-sm"
                                    style={{ width: `${usagePercent}%` }}
                                />
                            </div>
                            <p className="text-[11px] font-semibold text-[#627D98]">
                                {(customer.messagesSent || 0).toLocaleString()} / {(customer.monthlyQuotaCount || 0).toLocaleString()} messages
                            </p>
                        </div>

                        <div className="p-4 rounded-2xl glass-panel-subtle space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#486581] uppercase tracking-wider">Wallet Balance</span>
                                <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-lg border ${
                                    balanceHealth.key === 'Healthy'
                                        ? 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30'
                                        : 'bg-rose-500/12 text-rose-700 border-rose-500/30'
                                }`}>
                                    {balanceHealth.label}
                                </span>
                            </div>
                            <p className="text-[28px] font-black text-[#182B36] tracking-tight">
                                {formatCurrency(customer.walletBalance)}
                            </p>
                            <div className="flex items-center justify-between text-xs font-semibold text-[#486581]">
                                <span>Recharged: <strong className="text-emerald-700 font-bold">+{formatCurrency(walletSummary.totalRecharged)}</strong></span>
                                <span>Deducted: <strong className="text-amber-700 font-bold">-{formatCurrency(walletSummary.totalDeductions)}</strong></span>
                            </div>
                            <Link
                                to="/admin/wallet"
                                className="mt-1 glass-btn-primary inline-flex items-center justify-center gap-1.5 w-full min-h-[40px] rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                            >
                                <span>Manage Wallet & Recharge</span>
                                <ChevronRight size={14} />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Team Oversight & Management Controls (Migrated from Manager & Team Leader) */}
            <div className="glass-panel p-5 sm:p-6 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-sky-100/70 pb-4">
                    <div>
                        <div className="flex items-center gap-2 text-[#0085F5] text-xs font-bold uppercase tracking-wider mb-0.5">
                            <ShieldCheck size={15} />
                            Team Oversight & Lead Administration
                        </div>
                        <h2 className="text-[17px] font-extrabold text-[#182B36]">
                            Operator Distribution & Performance Controls
                        </h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            to="/admin/reports"
                            className="glass-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#0085F5]"
                        >
                            <BarChart3 size={13} />
                            <span>Lead Reports</span>
                        </Link>
                        <Link
                            to="/admin/users"
                            className="glass-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#0085F5]"
                        >
                            <Users size={13} />
                            <span>Team Access ({customer.activeSeats || 4} Seats)</span>
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Link
                        to="/admin/leads"
                        className="p-4 rounded-2xl glass-panel-subtle hover:bg-white/80 transition-all border border-sky-100/60 group block"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#486581]">Lead Assignment</span>
                            <div className="p-2 rounded-xl bg-[#0085F5]/10 text-[#0085F5] group-hover:scale-105 transition-transform">
                                <UserCheck size={16} />
                            </div>
                        </div>
                        <p className="text-sm font-extrabold text-[#182B36]">Triage & Redistribute</p>
                        <p className="text-[11px] font-semibold text-[#627D98] mt-0.5">Assign incoming WhatsApp leads to active agents</p>
                    </Link>

                    <Link
                        to="/admin/users"
                        className="p-4 rounded-2xl glass-panel-subtle hover:bg-white/80 transition-all border border-sky-100/60 group block"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#486581]">Team Management</span>
                            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 group-hover:scale-105 transition-transform">
                                <Users size={16} />
                            </div>
                        </div>
                        <p className="text-sm font-extrabold text-[#182B36]">Active Operator Seats</p>
                        <p className="text-[11px] font-semibold text-[#627D98] mt-0.5">Manage operator permissions & agent profiles</p>
                    </Link>

                    <Link
                        to="/admin/inbox"
                        className="p-4 rounded-2xl glass-panel-subtle hover:bg-white/80 transition-all border border-sky-100/60 group block"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#486581]">Live Inbox Oversight</span>
                            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:scale-105 transition-transform">
                                <MessageSquare size={16} />
                            </div>
                        </div>
                        <p className="text-sm font-extrabold text-[#182B36]">Shared Conversation Feed</p>
                        <p className="text-[11px] font-semibold text-[#627D98] mt-0.5">Audit customer chats, response times & 24h windows</p>
                    </Link>

                    <Link
                        to="/admin/reports"
                        className="p-4 rounded-2xl glass-panel-subtle hover:bg-white/80 transition-all border border-sky-100/60 group block"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#486581]">Performance Analytics</span>
                            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 group-hover:scale-105 transition-transform">
                                <BarChart3 size={16} />
                            </div>
                        </div>
                        <p className="text-sm font-extrabold text-[#182B36]">Channel & Lead Reports</p>
                        <p className="text-[11px] font-semibold text-[#627D98] mt-0.5">Export conversion metrics and daily activity logs</p>
                    </Link>
                </div>
            </div>

            {/* Recent Contacts & Lead Activity */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6">
                <div className="xl:col-span-7 glass-panel overflow-hidden min-w-0">
                    <div className="px-3.5 py-3 sm:p-5 border-b border-sky-100/70 bg-[#EEF7FE]/60 flex items-center justify-between gap-2">
                        <h2 className="text-[15px] sm:text-[17px] font-extrabold text-[#182B36] leading-tight truncate">Recent Contacts & Leads</h2>
                        <Link to="/admin/leads" className="text-xs font-bold text-[#0085F5] hover:text-[#0072D6] inline-flex items-center gap-0.5 sm:gap-1 transition-colors whitespace-nowrap shrink-0">
                            View Leads <ChevronRight size={14} />
                        </Link>
                    </div>
                    <div className="overflow-x-auto touch-pan-x" style={{ WebkitOverflowScrolling: 'touch' }}>
                        <table className="w-full text-left border-collapse whitespace-nowrap min-w-[500px] sm:min-w-[540px]">
                            <thead className="bg-[#EEF7FE]/80 border-b border-sky-100">
                                <tr>
                                    {['Contact', 'Phone', 'Stage', 'Source', 'Updated'].map((h) => (
                                        <th key={h} className="py-2.5 px-3 sm:py-3.5 sm:px-5 text-[10px] font-black text-[#486581] uppercase tracking-wider sm:tracking-widest">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {(customer.recentLeads || []).length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-8 text-center text-sm font-medium text-[#627D98]">
                                            No recent lead records for this workspace yet.
                                        </td>
                                    </tr>
                                ) : (
                                    customer.recentLeads.map((lead) => (
                                        <tr key={lead.id} className="border-b border-sky-100/50 hover:bg-white/60 transition-colors">
                                            <td className="py-2.5 px-3 sm:py-3.5 sm:px-5 text-[13px] sm:text-sm font-bold text-[#102536] sm:text-[#182B36]">{lead.name}</td>
                                            <td className="py-2.5 px-3 sm:py-3.5 sm:px-5 text-[11.5px] sm:text-xs font-mono text-[#334E68] tabular-nums">{lead.phone}</td>
                                            <td className="py-2.5 px-3 sm:py-3.5 sm:px-5">
                                                <span className={`inline-flex items-center justify-center w-[88px] sm:w-auto h-[24px] sm:h-auto px-2 sm:px-2.5 py-0 sm:py-1 rounded-md text-[10px] leading-none font-black uppercase tracking-wider sm:tracking-widest text-center border whitespace-nowrap ${
                                                    lead.stage === 'Converted'
                                                        ? 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25'
                                                        : lead.stage === 'New'
                                                        ? 'bg-[#0085F5]/10 text-[#0085F5] border-[#0085F5]/25'
                                                        : 'bg-amber-500/12 text-amber-700 border-amber-500/25'
                                                }`}>
                                                    {lead.stage}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-3 sm:py-3.5 sm:px-5 text-xs font-semibold text-[#486581]">{lead.source}</td>
                                            <td className="py-2.5 px-3 sm:py-3.5 sm:px-5 text-xs text-[#627D98]">{lead.updatedAt}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="xl:col-span-5 glass-panel p-3.5 sm:p-6 min-w-0">
                    <div className="flex items-center gap-2.5 sm:gap-3 mb-3 sm:mb-4">
                        <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-[#0085F5]/10 text-[#0085F5] flex items-center justify-center border border-[#0085F5]/20 shrink-0 shadow-sm">
                            <Activity size={16} className="sm:w-[18px] sm:h-[18px]" />
                        </div>
                        <h2 className="text-[15px] sm:text-[17px] font-extrabold text-[#182B36] leading-snug min-w-0">Recent Lead & Workspace Activity</h2>
                    </div>

                    <div className="space-y-2 sm:space-y-3">
                        {(customer.recentActivity || []).length === 0 ? (
                            <p className="text-sm font-medium text-[#627D98]">No recent activity logged.</p>
                        ) : (
                            customer.recentActivity.map((act) => (
                                <div key={act.id} className="p-3 sm:p-3.5 rounded-xl glass-panel-subtle space-y-1">
                                    <div className="text-[12.5px] sm:text-xs font-bold leading-snug text-[#102536] sm:text-[#182B36]">{act.action}</div>
                                    <div className="text-[11px] font-medium sm:font-semibold text-[#627D98] leading-snug">{act.actor} • {act.time}</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomerAdminDashboard;
