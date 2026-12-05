import React, { useEffect, useMemo, useState } from 'react';
import {
    Wallet,
    ArrowDownLeft,
    ArrowUpRight,
    AlertTriangle,
    AlertCircle,
    Search,
    Eye,
    Sliders,
    FileText,
    RotateCcw,
    Save,
    X,
    CheckCircle2,
    Building2,
} from 'lucide-react';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import { mockMessagePricing, mockWalletConfig } from '../mock/mockData';
import {
    formatCurrency,
    formatUnitPrice,
    getCustomerWalletSummary,
    getWalletHealth,
} from '../lib/walletUtils';
import { toast } from '../components/ui/Toast';
import WalletTransactionsPanel from '../components/wallet/WalletTransactionsPanel';
import BillingStatementModal from '../components/wallet/BillingStatementModal';
import '../styles/glassmorphismLanding.css';

const SuperAdminBilling = () => {
    const {
        role,
        customers,
        walletTransactions,
        messagePricing,
        fetchBillingOverview,
        adjustCustomerWallet,
        updateMessagePricing,
        resetMessagePricing,
    } = useAppStore();

    const canView = normalizeRoleKey(role) === 'SUPER_ADMIN';

    useEffect(() => {
        if (canView && isApiAuthEnabled()) {
            fetchBillingOverview().catch((err) => {
                toast.error(err?.message || 'Failed to load billing overview.');
            });
        }
    }, [canView, fetchBillingOverview]);

    const [activeTab, setActiveTab] = useState('wallets'); // 'wallets' | 'pricing' | 'transactions'
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [healthFilter, setHealthFilter] = useState('All');

    // Individual Wallet Detail Modal
    const [inspectCustomerId, setInspectCustomerId] = useState(null);

    // Manual Credit/Debit Adjustment + Confirmation Modals
    const [adjustCustomer, setAdjustCustomer] = useState(null);
    const [adjustForm, setAdjustForm] = useState({ type: 'Credit', amount: '', reason: '' });
    const [adjustErrors, setAdjustErrors] = useState({});
    const [confirmAdjust, setConfirmAdjust] = useState(null);

    // Statement & Invoice Preview
    const [statementModal, setStatementModal] = useState({
        open: false,
        customer: null,
        transaction: null,
    });

    // Editable Pricing State
    const [pricingDraft, setPricingDraft] = useState(() => {
        const init = {};
        Object.keys(mockMessagePricing).forEach((cat) => {
            init[cat] = String(messagePricing?.[cat]?.unitPrice ?? mockMessagePricing[cat].unitPrice);
        });
        return init;
    });
    const [pricingError, setPricingError] = useState('');

    useEffect(() => {
        if (!messagePricing) return;
        const next = {};
        Object.keys(mockMessagePricing).forEach((cat) => {
            next[cat] = String(messagePricing?.[cat]?.unitPrice ?? mockMessagePricing[cat].unitPrice);
        });
        setPricingDraft(next);
    }, [messagePricing]);

    // Platform Metrics
    const platformTotals = useMemo(() => {
        const totalBalance = customers.reduce((sum, c) => sum + (Number(c.walletBalance) || 0), 0);
        const totalRecharged = walletTransactions
            .filter((t) => (t.type === 'Recharge' || t.type === 'Credit') && t.status === 'Success')
            .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        const totalDeductions = walletTransactions
            .filter((t) => (t.type === 'Deduction' || t.type === 'Debit') && t.status === 'Success')
            .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        const lowOrInsufficient = customers.filter(
            (c) => (Number(c.walletBalance) || 0) <= mockWalletConfig.lowBalanceThreshold
        ).length;
        const failedPayments = walletTransactions.filter((t) => t.status === 'Failed').length;

        return {
            totalBalance,
            totalRecharged,
            totalDeductions,
            lowOrInsufficient,
            failedPayments,
        };
    }, [customers, walletTransactions]);

    const enrichedCustomers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return customers
            .map((cust) => {
                const summary = getCustomerWalletSummary(cust.id, walletTransactions, messagePricing);
                const health = getWalletHealth(cust.walletBalance);
                return { cust, summary, health };
            })
            .filter(({ cust, health }) => {
                if (statusFilter !== 'All' && cust.status !== statusFilter) return false;
                if (healthFilter !== 'All' && health.key !== healthFilter) return false;
                if (q) {
                    return (
                        (cust.companyName || '').toLowerCase().includes(q) ||
                        (cust.workspaceCode || '').toLowerCase().includes(q) ||
                        (cust.contactPerson || '').toLowerCase().includes(q) ||
                        (cust.assignedSoftware || '').toLowerCase().includes(q)
                    );
                }
                return true;
            });
    }, [customers, walletTransactions, messagePricing, searchQuery, statusFilter, healthFilter]);

    const inspectedRecord = useMemo(() => {
        if (!inspectCustomerId) return null;
        const cust = customers.find((c) => c.id === inspectCustomerId);
        if (!cust) return null;
        return {
            cust,
            summary: getCustomerWalletSummary(cust.id, walletTransactions, messagePricing),
            health: getWalletHealth(cust.walletBalance),
        };
    }, [inspectCustomerId, customers, walletTransactions, messagePricing]);

    if (!canView) {
        return (
            <div className="flex-1 p-6 md:p-8 flex items-center justify-center super-admin-glass-root min-h-full text-[#182B36]">
                <div className="text-center p-8 glass-card rounded-3xl border border-white/80 shadow-lg max-w-md w-full">
                    <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-rose-100">
                        <AlertCircle size={32} />
                    </div>
                    <h2 className="text-xl font-black text-[#182B36] tracking-tight mb-2">Access Denied</h2>
                    <p className="text-sm font-medium text-[#486581]">
                        Global wallet & billing management is restricted to Super Admin accounts.
                    </p>
                </div>
            </div>
        );
    }

    const openAdjustModal = (cust, initialType = 'Credit') => {
        setAdjustCustomer(cust);
        setAdjustForm({ type: initialType, amount: '', reason: '' });
        setAdjustErrors({});
    };

    const handleAdjustReview = (e) => {
        e.preventDefault();
        const errs = {};
        const numericAmount = Number(adjustForm.amount);
        const currentBal = Number(adjustCustomer?.walletBalance) || 0;

        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            errs.amount = 'Enter an amount greater than $0.00.';
        } else if (adjustForm.type === 'Debit' && numericAmount > currentBal) {
            errs.amount = `Cannot debit more than current balance (${formatCurrency(currentBal)}).`;
        }

        if (!adjustForm.reason.trim()) {
            errs.reason = 'Reason / billing note is required.';
        }

        setAdjustErrors(errs);
        if (Object.keys(errs).length > 0) return;

        setConfirmAdjust({
            customer: adjustCustomer,
            type: adjustForm.type,
            amount: Number(numericAmount.toFixed(2)),
            reason: adjustForm.reason.trim(),
            resultingBalance:
                adjustForm.type === 'Credit'
                    ? Number((currentBal + numericAmount).toFixed(2))
                    : Number((currentBal - numericAmount).toFixed(2)),
        });
    };

    const handleConfirmAdjustment = async () => {
        if (!confirmAdjust) return;
        const res = await adjustCustomerWallet({
            customerId: confirmAdjust.customer.id,
            type: confirmAdjust.type,
            amount: confirmAdjust.amount,
            reason: confirmAdjust.reason,
        });

        if (res.ok) {
            toast.success(
                `${confirmAdjust.type} of ${formatCurrency(confirmAdjust.amount)} applied to ${confirmAdjust.customer.companyName}`
            );
            setConfirmAdjust(null);
            setAdjustCustomer(null);
        } else {
            toast.error(res.error);
            setConfirmAdjust(null);
        }
    };

    const handleSavePricing = async (e) => {
        e.preventDefault();
        const payload = {};
        for (const cat of Object.keys(mockMessagePricing)) {
            const val = Number(pricingDraft[cat]);
            if (!Number.isFinite(val) || val <= 0 || val > 5) {
                setPricingError(`Invalid rate for ${cat}. Enter a value between $0.001 and $5.000.`);
                return;
            }
            payload[cat] = { unitPrice: val };
        }
        setPricingError('');
        try {
            await updateMessagePricing(payload);
            toast.success('Category message pricing configuration saved.');
        } catch (err) {
            toast.error(err?.message || 'Failed to save pricing.');
        }
    };

    const handleResetPricing = () => {
        resetMessagePricing();
        const defaults = {};
        Object.keys(mockMessagePricing).forEach((cat) => {
            defaults[cat] = String(mockMessagePricing[cat].unitPrice);
        });
        setPricingDraft(defaults);
        setPricingError('');
        toast.success('Message category pricing reset to defaults.');
    };

    const kpis = [
        {
            title: 'Total Wallet Balances',
            value: formatCurrency(platformTotals.totalBalance),
            subtitle: `Across ${customers.length} customer workspaces`,
            icon: Wallet,
            bgLight: 'bg-indigo-50/90',
            textLight: 'text-indigo-600',
        },
        {
            title: 'Total Customer Recharges',
            value: formatCurrency(platformTotals.totalRecharged),
            subtitle: `${platformTotals.failedPayments} failed recharge/deduction attempts logged`,
            icon: ArrowDownLeft,
            bgLight: 'bg-emerald-50/90',
            textLight: 'text-emerald-600',
        },
        {
            title: 'Total Usage Deductions',
            value: formatCurrency(platformTotals.totalDeductions),
            subtitle: 'Simulated message charges & manual debits',
            icon: ArrowUpRight,
            bgLight: 'bg-sky-50/90',
            textLight: 'text-[#0085F5]',
        },
        {
            title: 'Low / Insufficient Wallets',
            value: platformTotals.lowOrInsufficient,
            subtitle: `Threshold <= ${formatCurrency(mockWalletConfig.lowBalanceThreshold)}`,
            icon: AlertTriangle,
            bgLight: 'bg-rose-50/90',
            textLight: 'text-rose-600',
        },
    ];

    return (
        <div className="super-admin-glass-root p-4 sm:p-6 md:p-8 space-y-6 max-w-[1600px] mx-auto pb-20 text-[#182B36] min-w-0 relative">
            {/* Ambient Background Glows */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="absolute top-10 left-10 w-[450px] h-[350px] bg-white/70 rounded-full blur-[90px]" />
                <div className="absolute top-40 right-10 w-[500px] h-[400px] bg-[#0085F5]/10 rounded-full blur-[110px]" />
                <div className="absolute bottom-20 left-1/3 w-[600px] h-[300px] bg-[#82CCFC]/15 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 space-y-6">
                {/* Header & Tabs */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0">
                        <h1 className="text-[24px] sm:text-[28px] font-bold text-[#182B36] tracking-tight mb-1">
                            Super Admin Wallet & Billing
                        </h1>
                        <p className="text-[12px] sm:text-[13px] font-bold text-[#486581] uppercase tracking-widest">
                            Global Customer Balances, Adjustments, Message Pricing & Statements
                        </p>
                    </div>

                    <div className="flex flex-col sm:inline-flex sm:flex-row w-full sm:w-auto shrink-0 glass-card p-1.5 rounded-xl border border-white/80 gap-1.5 shadow-sm">
                        {[
                            { id: 'wallets', label: 'Customer Wallets' },
                            { id: 'pricing', label: 'Pricing Configuration' },
                            { id: 'transactions', label: 'Recharge & Ledger' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full sm:w-auto px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap text-center transition-all ${
                                    activeTab === tab.id
                                        ? 'glass-button-primary text-white shadow-sm'
                                        : 'text-[#486581] hover:text-[#182B36] hover:bg-white/60'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* KPI Summary Row */}
                <div className="grid grid-cols-1 min-[340px]:grid-cols-2 xl:grid-cols-4 auto-rows-fr gap-2.5 sm:gap-5">
                    {kpis.map((card, i) => (
                        <div
                            key={i}
                            className="glass-card h-full flex flex-col justify-between rounded-2xl sm:rounded-[20px] p-3.5 sm:p-5 border border-white/80 hover:border-sky-300 shadow-[0_4px_20px_rgba(35,115,185,0.06)] transition-all min-w-0"
                        >
                            <div>
                                <div className={`h-9 w-9 sm:h-10 sm:w-10 rounded-xl ${card.bgLight} ${card.textLight} flex items-center justify-center border border-white/80 mb-2.5 sm:mb-3 shadow-sm`}>
                                    <card.icon className="w-[18px] h-[18px] sm:w-[20px] sm:h-[20px]" />
                                </div>
                                <h3 className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#486581] mb-1 leading-snug break-words">
                                    {card.title}
                                </h3>
                                <div className="text-[22px] sm:text-[26px] font-extrabold sm:font-black text-[#182B36] tracking-tight leading-tight mb-1 break-words">
                                    {card.value}
                                </div>
                            </div>
                            <p className="text-[11px] sm:text-xs font-medium text-[#627D98] leading-snug break-words">{card.subtitle}</p>
                        </div>
                    ))}
                </div>

                {/* TAB 1: Customer Wallets Management */}
                {activeTab === 'wallets' && (
                    <div className="glass-card rounded-[20px] border border-white/80 overflow-hidden min-w-0 shadow-[0_4px_20px_rgba(35,115,185,0.06)]">
                        <div className="p-3.5 sm:p-5 border-b border-[#BAE3FF]/70 bg-[#F0F7FF]/90 space-y-3">
                            <div className="flex items-start justify-between gap-2.5">
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-[15px] sm:text-[16px] font-bold text-[#182B36] leading-snug">Customer-Wise Wallet Directory</h2>
                                    <p className="text-xs text-[#627D98] mt-0.5 leading-relaxed">
                                        Inspect customer wallets, issue manual credits/debits, or preview billing statements
                                    </p>
                                </div>
                                <span className="inline-flex items-center h-7 px-2.5 rounded-full text-[11px] font-bold text-[#0085F5] bg-sky-50 border border-sky-200 shrink-0">
                                    {enrichedCustomers.length} Wallets
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                <div className="relative sm:col-span-6 min-w-0">
                                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#829AB1]" />
                                    <input
                                        type="text"
                                        aria-label="Search customer wallets"
                                        placeholder="Search company, code, contact, or software..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full h-10 bg-white border border-[#BAE3FF] rounded-xl pl-9 pr-3 text-xs text-[#182B36] placeholder:text-[#829AB1] focus:outline-none focus:border-[#0085F5]"
                                    />
                                </div>
                                <select
                                    aria-label="Filter by account status"
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="sm:col-span-3 w-full h-10 bg-white border border-[#BAE3FF] rounded-xl px-3 text-xs text-[#182B36] focus:outline-none focus:border-[#0085F5] cursor-pointer"
                                >
                                    <option value="All">All Account Status</option>
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                    <option value="Suspended">Suspended</option>
                                </select>
                                <select
                                    aria-label="Filter by wallet health"
                                    value={healthFilter}
                                    onChange={(e) => setHealthFilter(e.target.value)}
                                    className="sm:col-span-3 w-full h-10 bg-white border border-[#BAE3FF] rounded-xl px-3 text-xs text-[#182B36] focus:outline-none focus:border-[#0085F5] cursor-pointer"
                                >
                                    <option value="All">All Balance Health</option>
                                    <option value="Healthy">Healthy</option>
                                    <option value="Low">Low Balance</option>
                                    <option value="Insufficient">Insufficient Balance</option>
                                </select>
                            </div>
                        </div>

                        {/* Mobile Customer Cards (< md) */}
                        <div className="md:hidden p-3 space-y-3">
                            {enrichedCustomers.length === 0 ? (
                                <div className="py-8 px-4 rounded-2xl bg-white/85 border border-[#BAE3FF]/70 text-center text-xs text-[#627D98]">
                                    No customer wallets match the current search or filters.
                                </div>
                            ) : (
                                enrichedCustomers.map(({ cust, summary, health }) => (
                                    <div
                                        key={cust.id}
                                        className="p-3.5 rounded-2xl bg-white/85 border border-[#BAE3FF]/80 shadow-sm space-y-3 text-xs"
                                    >
                                        {/* Header: Company Name, Code & Contact, Account Status */}
                                        <div className="flex items-start justify-between gap-2.5">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[14px] font-bold text-[#182B36] leading-snug break-words">{cust.companyName}</p>
                                                <p className="text-[11px] text-[#627D98] mt-0.5 break-words">
                                                    {cust.workspaceCode} • {cust.contactPerson}
                                                </p>
                                            </div>
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border border-[#BAE3FF]/70 bg-[#F0F7FF] text-[#486581] shrink-0 mt-0.5">
                                                {cust.status}
                                            </span>
                                        </div>

                                        {/* Balance & Health Strip */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F0F7FF]/80 border border-[#BAE3FF]/60 px-3 py-2">
                                            <div>
                                                <span className="text-[10px] uppercase tracking-wide font-bold text-[#486581] block">Balance</span>
                                                <span className={`text-[15px] font-black leading-tight ${health.textClass}`}>
                                                    {formatCurrency(cust.walletBalance)}
                                                </span>
                                            </div>
                                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide border shrink-0 ${health.badgeClass}`}>
                                                {health.label}
                                            </span>
                                        </div>

                                        {/* Usage Stats Row */}
                                        <div className="grid grid-cols-3 gap-2 text-[11px] px-0.5">
                                            <div className="min-w-0">
                                                <span className="text-[10px] text-[#627D98] uppercase font-semibold block">Recharged</span>
                                                <span className="font-bold text-emerald-600 block truncate">+{formatCurrency(summary.totalRecharged)}</span>
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-[10px] text-[#627D98] uppercase font-semibold block">Deducted</span>
                                                <span className="font-bold text-amber-600 block truncate">-{formatCurrency(summary.totalDeductions)}</span>
                                            </div>
                                            <div className="min-w-0 text-right">
                                                <span className="text-[10px] text-[#627D98] uppercase font-semibold block">Msgs</span>
                                                <span className="font-bold text-[#182B36] block">{(cust.messagesSent || 0).toLocaleString()}</span>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="pt-2.5 border-t border-[#BAE3FF]/60 grid grid-cols-3 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setInspectCustomerId(cust.id)}
                                                className="h-9 px-2 rounded-xl bg-white/90 border border-[#BAE3FF] hover:border-[#0085F5] text-[11px] font-bold text-[#182B36] hover:text-[#0085F5] transition-colors flex items-center justify-center gap-1"
                                            >
                                                <Eye size={13} className="shrink-0" />
                                                <span>Details</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openAdjustModal(cust, 'Credit')}
                                                className="h-9 px-2 rounded-xl bg-sky-50 border border-sky-200 hover:bg-[#0085F5] text-[11px] font-bold text-[#0085F5] hover:text-white transition-colors flex items-center justify-center gap-1"
                                            >
                                                <Sliders size={13} className="shrink-0" />
                                                <span>Adjust</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setStatementModal({ open: true, customer: cust, transaction: null })}
                                                aria-label={`Statement for ${cust.companyName}`}
                                                className="h-9 px-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-600 text-[11px] font-bold text-emerald-700 hover:text-white transition-colors flex items-center justify-center gap-1"
                                            >
                                                <FileText size={13} className="shrink-0" />
                                                <span>Invoice</span>
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Desktop & Tablet Table (>= md) */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[960px]">
                                <thead className="bg-[#F0F7FF]/90">
                                    <tr>
                                        <th className="py-3 px-3.5 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-[#BAE3FF]/60">Customer</th>
                                        <th className="py-3 px-3 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-[#BAE3FF]/60">Status & Health</th>
                                        <th className="py-3 px-3 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-[#BAE3FF]/60 text-right">Balance</th>
                                        <th className="py-3 px-3 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-[#BAE3FF]/60 text-right">Recharged</th>
                                        <th className="py-3 px-3 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-[#BAE3FF]/60 text-right">Deducted</th>
                                        <th className="py-3 px-3 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-[#BAE3FF]/60 text-right">Msgs</th>
                                        <th className="py-3 px-3.5 text-[10px] font-black text-[#486581] uppercase tracking-widest border-b border-[#BAE3FF]/60 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {enrichedCustomers.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-10 text-center text-sm text-[#627D98]">
                                                No customer wallets match the current search or filters.
                                            </td>
                                        </tr>
                                    ) : (
                                        enrichedCustomers.map(({ cust, summary, health }) => (
                                            <tr key={cust.id} className="border-b border-[#C8E1F5]/45 hover:bg-white/80 transition-colors">
                                                <td className="py-3 px-3.5">
                                                    <p className="text-sm font-bold text-[#182B36]">{cust.companyName}</p>
                                                    <p className="text-xs text-[#627D98]">
                                                        {cust.workspaceCode} • {cust.contactPerson}
                                                    </p>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <div className="flex flex-col gap-1 items-start">
                                                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#486581]">
                                                            {cust.status}
                                                        </span>
                                                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest border ${health.badgeClass}`}>
                                                            {health.label}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className={`py-3 px-3 text-sm font-black text-right ${health.textClass}`}>
                                                    {formatCurrency(cust.walletBalance)}
                                                </td>
                                                <td className="py-3 px-3 text-xs font-bold text-emerald-600 text-right">
                                                    +{formatCurrency(summary.totalRecharged)}
                                                </td>
                                                <td className="py-3 px-3 text-xs font-bold text-amber-600 text-right">
                                                    -{formatCurrency(summary.totalDeductions)}
                                                </td>
                                                <td className="py-3 px-3 text-xs text-[#486581] text-right">
                                                    {(cust.messagesSent || 0).toLocaleString()}
                                                </td>
                                                <td className="py-3 px-3.5">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setInspectCustomerId(cust.id)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/80 border border-[#BAE3FF] hover:border-[#0085F5] text-xs font-bold text-[#182B36] hover:text-[#0085F5] transition-colors"
                                                        >
                                                            <Eye size={13} />
                                                            <span>Details</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openAdjustModal(cust, 'Credit')}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 border border-sky-200 hover:bg-[#0085F5] text-xs font-bold text-[#0085F5] hover:text-white transition-colors"
                                                        >
                                                            <Sliders size={13} />
                                                            <span>Adjust</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setStatementModal({ open: true, customer: cust, transaction: null })}
                                                            aria-label={`Statement for ${cust.companyName}`}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-600 text-xs font-bold text-emerald-700 hover:text-white transition-colors"
                                                        >
                                                            <FileText size={13} />
                                                            <span>Invoice</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* TAB 2: Message Category Pricing Configuration */}
                {activeTab === 'pricing' && (
                    <form
                        onSubmit={handleSavePricing}
                        className="glass-card rounded-[20px] border border-white/80 p-5 sm:p-6 space-y-6 shadow-[0_4px_20px_rgba(35,115,185,0.06)]"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BAE3FF]/70 pb-4">
                            <div>
                                <h2 className="text-[16px] font-bold text-[#182B36]">Message Category Pricing Configuration</h2>
                                <p className="text-xs text-[#627D98]">
                                    Configure unit message rates ({mockWalletConfig.currencyCode}) used across all customer wallets and deduction simulations
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleResetPricing}
                                className="glass-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all"
                            >
                                <RotateCcw size={14} />
                                <span>Reset Defaults</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.keys(mockMessagePricing).map((cat) => {
                                const info = mockMessagePricing[cat];
                                return (
                                    <div key={cat} className="p-4 rounded-xl bg-white/90 border border-[#BAE3FF]/70 space-y-3 shadow-sm">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h3 className="text-sm font-bold text-[#182B36]">{cat} Messages</h3>
                                                <p className="text-xs text-[#627D98] mt-0.5">{info.description}</p>
                                            </div>
                                            <span className="text-[11px] font-mono text-[#0085F5] bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg shrink-0">
                                                Active: {formatUnitPrice(messagePricing?.[cat]?.unitPrice ?? info.unitPrice)}
                                            </span>
                                        </div>
                                        <div>
                                            <label htmlFor={`price-${cat}`} className="text-[10px] font-black uppercase tracking-widest text-[#486581] block mb-1.5">
                                                Unit Price ({mockWalletConfig.currencyCode} per message)
                                            </label>
                                            <input
                                                id={`price-${cat}`}
                                                type="number"
                                                step="0.001"
                                                min="0.001"
                                                max="5"
                                                value={pricingDraft[cat]}
                                                onChange={(e) => {
                                                    setPricingDraft((prev) => ({ ...prev, [cat]: e.target.value }));
                                                    setPricingError('');
                                                }}
                                                className="w-full min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2 text-sm font-bold text-[#182B36] focus:outline-none focus:border-[#0085F5]"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {pricingError && (
                            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-600">
                                {pricingError}
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#BAE3FF]/60">
                            <p className="text-xs text-[#627D98]">{mockWalletConfig.pricingDisclaimer}</p>
                            <button
                                type="submit"
                                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl glass-button-primary text-xs font-black uppercase tracking-widest text-white transition-all shadow-md shrink-0"
                            >
                                <Save size={15} />
                                <span>Save Pricing Rules</span>
                            </button>
                        </div>
                    </form>
                )}

            {/* TAB 3: Platform Transactions & Recharges Ledger */}
            {activeTab === 'transactions' && (
                <WalletTransactionsPanel
                    transactions={walletTransactions}
                    customers={customers}
                    showCustomerColumn
                    title="Platform Recharge, Deduction & Billing Ledger"
                    subtitle="Search and filter all customer recharges, payment statuses, usage deductions, and manual credits/debits"
                    onSelectInvoice={(txn) => {
                        const cust = customers.find((c) => c.id === txn.customerId) || customers[0];
                        setStatementModal({ open: true, customer: cust, transaction: txn });
                    }}
                />
            )}

                {/* Customer Wallet Detail Modal */}
                {inspectedRecord && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Customer Wallet Details"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
                    >
                        <div className="bg-white/95 border border-white/90 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl text-[#182B36]">
                            <div className="p-5 sm:p-6 border-b border-[#BAE3FF]/70 bg-[#F0F7FF]/90 flex items-center justify-between gap-3 sticky top-0 z-10">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center shrink-0">
                                        <Building2 size={20} />
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-lg font-bold text-[#182B36] truncate">
                                            {inspectedRecord.cust.companyName} — Wallet Details
                                        </h3>
                                        <p className="text-xs text-[#627D98]">
                                            {inspectedRecord.cust.workspaceCode} • {inspectedRecord.cust.contactPerson}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setInspectCustomerId(null)}
                                    aria-label="Close wallet details"
                                    className="h-9 w-9 rounded-xl bg-white border border-[#BAE3FF] flex items-center justify-center text-[#627D98] hover:text-[#182B36] shrink-0 transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="p-5 sm:p-6 space-y-5">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div className="p-4 rounded-xl bg-white border border-[#BAE3FF]/70 shadow-sm">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-[#486581]">Available</p>
                                        <p className={`text-xl font-black mt-1 ${inspectedRecord.health.textClass}`}>
                                            {formatCurrency(inspectedRecord.cust.walletBalance)}
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-white border border-[#BAE3FF]/70 shadow-sm">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-[#486581]">Total Recharged</p>
                                        <p className="text-xl font-black text-emerald-600 mt-1">
                                            +{formatCurrency(inspectedRecord.summary.totalRecharged)}
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-white border border-[#BAE3FF]/70 shadow-sm">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-[#486581]">Deductions</p>
                                        <p className="text-xl font-black text-amber-600 mt-1">
                                            -{formatCurrency(inspectedRecord.summary.totalDeductions)}
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-white border border-[#BAE3FF]/70 shadow-sm">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-[#486581]">Quick Actions</p>
                                        <button
                                            type="button"
                                            onClick={() => openAdjustModal(inspectedRecord.cust, 'Credit')}
                                            className="mt-1.5 w-full py-1.5 px-3 rounded-lg glass-button-primary text-xs font-bold text-white shadow-sm"
                                        >
                                            Credit / Debit
                                        </button>
                                    </div>
                                </div>

                                <WalletTransactionsPanel
                                    transactions={inspectedRecord.summary.transactions}
                                    customers={customers}
                                    showCustomerColumn={false}
                                    pageSize={5}
                                    title="Customer Transaction History"
                                    subtitle={`Recent wallet events for ${inspectedRecord.cust.companyName}`}
                                    onSelectInvoice={(txn) =>
                                        setStatementModal({
                                            open: true,
                                            customer: inspectedRecord.cust,
                                            transaction: txn,
                                        })
                                    }
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Manual Credit / Debit Form Modal */}
                {adjustCustomer && !confirmAdjust && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Manual Wallet Adjustment"
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md"
                    >
                        <form
                            onSubmit={handleAdjustReview}
                            className="bg-white/95 border border-white/90 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl text-[#182B36]"
                        >
                            <div className="p-5 sm:p-6 border-b border-[#BAE3FF]/70 bg-[#F0F7FF]/90 flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-bold text-[#182B36]">Manual Credit / Debit</h3>
                                    <p className="text-xs text-[#627D98]">
                                        {adjustCustomer.companyName} • Current: {formatCurrency(adjustCustomer.walletBalance)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setAdjustCustomer(null)}
                                    aria-label="Close adjustment modal"
                                    className="h-9 w-9 rounded-xl bg-white border border-[#BAE3FF] flex items-center justify-center text-[#627D98] hover:text-[#182B36] transition-colors"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div className="p-5 sm:p-6 space-y-4">
                                <div className="grid grid-cols-2 gap-2">
                                    {['Credit', 'Debit'].map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => {
                                                setAdjustForm((prev) => ({ ...prev, type: t }));
                                                setAdjustErrors({});
                                            }}
                                            className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-widest border transition-colors ${
                                                adjustForm.type === t
                                                    ? t === 'Credit'
                                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                                        : 'bg-rose-50 border-rose-300 text-rose-700'
                                                    : 'bg-slate-50 border-slate-200 text-[#486581] hover:bg-slate-100'
                                            }`}
                                        >
                                            {t === 'Credit' ? '+ Credit Wallet' : '- Debit Wallet'}
                                        </button>
                                    ))}
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="adjust-amount" className="text-[11px] font-black uppercase tracking-widest text-[#486581] block">
                                        Amount ({mockWalletConfig.currencyCode})
                                    </label>
                                    <input
                                        id="adjust-amount"
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={adjustForm.amount}
                                        onChange={(e) => {
                                            setAdjustForm((prev) => ({ ...prev, amount: e.target.value }));
                                            setAdjustErrors((prev) => ({ ...prev, amount: undefined }));
                                        }}
                                        placeholder="0.00"
                                        className="w-full min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2 text-sm font-bold text-[#182B36] focus:outline-none focus:border-[#0085F5]"
                                    />
                                    {adjustErrors.amount && (
                                        <p className="text-xs text-rose-500">{adjustErrors.amount}</p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="adjust-reason" className="text-[11px] font-black uppercase tracking-widest text-[#486581] block">
                                        Adjustment Reason
                                    </label>
                                    <textarea
                                        id="adjust-reason"
                                        rows={3}
                                        value={adjustForm.reason}
                                        onChange={(e) => {
                                            setAdjustForm((prev) => ({ ...prev, reason: e.target.value }));
                                            setAdjustErrors((prev) => ({ ...prev, reason: undefined }));
                                        }}
                                        placeholder="e.g., Promotional onboarding credit or invoice correction"
                                        className="w-full bg-white border border-[#BAE3FF] rounded-xl p-3 text-xs text-[#182B36] placeholder:text-[#829AB1] focus:outline-none focus:border-[#0085F5]"
                                    />
                                    {adjustErrors.reason && (
                                        <p className="text-xs text-rose-500">{adjustErrors.reason}</p>
                                    )}
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setAdjustCustomer(null)}
                                        className="flex-1 min-h-[42px] rounded-xl bg-white border border-[#BAE3FF] text-xs font-bold text-[#486581] hover:bg-slate-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-[2] min-h-[42px] rounded-xl glass-button-primary text-xs font-black uppercase tracking-widest text-white shadow-md"
                                    >
                                        Review Adjustment
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                )}

                {/* Confirmation Modal for Manual Credit / Debit */}
                {confirmAdjust && (
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Confirm Manual Wallet Adjustment"
                        className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-md"
                    >
                        <div className="bg-white/95 border border-white/90 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl text-[#182B36]">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-sky-50 text-[#0085F5] border border-sky-200 flex items-center justify-center shrink-0">
                                    <CheckCircle2 size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-[#182B36]">Confirm Wallet {confirmAdjust.type}</h3>
                                    <p className="text-xs text-[#627D98]">{confirmAdjust.customer.companyName}</p>
                                </div>
                            </div>

                            <div className="p-4 rounded-2xl bg-[#F0F7FF]/70 border border-[#BAE3FF]/70 space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-[#627D98]">Current Balance</span>
                                    <span className="font-bold text-[#182B36]">{formatCurrency(confirmAdjust.customer.walletBalance)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-[#627D98]">Adjustment ({confirmAdjust.type})</span>
                                    <span className={`font-black ${confirmAdjust.type === 'Credit' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        {confirmAdjust.type === 'Credit' ? '+' : '-'}{formatCurrency(confirmAdjust.amount)}
                                    </span>
                                </div>
                                <div className="flex justify-between pt-2 border-t border-[#BAE3FF]/60">
                                    <span className="text-[#182B36] font-bold">New Balance</span>
                                    <span className="font-black text-[#182B36]">{formatCurrency(confirmAdjust.resultingBalance)}</span>
                                </div>
                                <p className="text-[#627D98] pt-1">
                                    Reason: <span className="text-[#182B36] font-medium">{confirmAdjust.reason}</span>
                                </p>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setConfirmAdjust(null)}
                                    className="flex-1 min-h-[42px] rounded-xl bg-white border border-[#BAE3FF] text-xs font-bold text-[#486581] hover:bg-slate-50 transition-colors"
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmAdjustment}
                                    className="flex-[2] min-h-[42px] rounded-xl glass-button-primary text-xs font-black uppercase tracking-widest text-white shadow-md"
                                >
                                    Confirm {confirmAdjust.type}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Statement / Invoice Preview Modal */}
            <BillingStatementModal
                isOpen={statementModal.open}
                onClose={() => setStatementModal({ open: false, customer: null, transaction: null })}
                customer={statementModal.customer}
                transaction={statementModal.transaction}
                summary={
                    statementModal.customer
                        ? getCustomerWalletSummary(
                              statementModal.customer.id,
                              walletTransactions,
                              messagePricing
                          )
                        : null
                }
            />
        </div>
    );
};

export default SuperAdminBilling;
