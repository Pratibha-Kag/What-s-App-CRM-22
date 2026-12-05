import React, { useEffect, useMemo, useState } from 'react';
import {
    Wallet,
    PlusCircle,
    ArrowDownLeft,
    ArrowUpRight,
    MessageSquare,
    AlertTriangle,
    AlertCircle,
    CheckCircle2,
    CreditCard,
    Building2,
    FileText,
    Calculator,
    Loader2,
    X,
    Send,
    ShieldCheck,
    Layers,
    Zap,
} from 'lucide-react';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import {
    mockMessagePricing,
    mockPaymentMethods,
    mockWalletConfig,
} from '../mock/mockData';
import {
    formatCurrency,
    formatUnitPrice,
    getCustomerWalletSummary,
    getWalletHealth,
} from '../lib/walletUtils';
import { toast } from '../components/ui/Toast';
import WalletTransactionsPanel from '../components/wallet/WalletTransactionsPanel';
import BillingStatementModal from '../components/wallet/BillingStatementModal';
import SuperAdminBilling from './SuperAdminBilling';

const RECHARGE_PRESETS = [50, 100, 250, 500, 1000];

const CATEGORY_COLORS = {
    purple: 'bg-purple-500/12 text-purple-700 border-purple-500/25',
    blue: 'bg-[#0085F5]/12 text-[#0085F5] border-[#0085F5]/25',
    emerald: 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25',
    amber: 'bg-amber-500/12 text-amber-700 border-amber-500/25',
};

const CustomerWallet = () => {
    const {
        role,
        customers,
        selectedAccount,
        walletTransactions,
        messagePricing,
        fetchCustomers,
        fetchWallet,
        rechargeCustomerWallet,
        simulateMessageDeduction,
        updateWalletAutomationSettings,
    } = useAppStore();

    const roleKey = normalizeRoleKey(role);

    if (roleKey === 'SUPER_ADMIN') {
        return <SuperAdminBilling />;
    }

    const canView = roleKey === 'ADMIN' || roleKey === 'CUSTOMER_ADMIN';

    useEffect(() => {
        if (canView && isApiAuthEnabled()) {
            fetchCustomers().catch(() => {});
            fetchWallet().catch(() => {});
        }
    }, [canView, fetchCustomers, fetchWallet]);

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

    const summary = useMemo(
        () =>
            customer
                ? getCustomerWalletSummary(customer.id, walletTransactions, messagePricing)
                : null,
        [customer, walletTransactions, messagePricing]
    );

    // Recharge Modal State
    const [rechargeAmount, setRechargeAmount] = useState('250');
    const [paymentMethod, setPaymentMethod] = useState(mockPaymentMethods[0].shortLabel);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [simulateOutcome, setSimulateOutcome] = useState('success'); // 'success' | 'failure'
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);
    const [paymentResult, setPaymentResult] = useState(null);
    const [amountError, setAmountError] = useState('');

    // Simulated Message Deduction State
    const [simCategory, setSimCategory] = useState('Marketing');
    const [simQuantity, setSimQuantity] = useState('500');
    const [simNote, setSimNote] = useState('');
    const [simFeedback, setSimFeedback] = useState(null);

    // Statement / Invoice Modal State
    const [statementModal, setStatementModal] = useState({ open: false, transaction: null });

    if (!canView) {
        return (
            <div className="flex-1 p-6 md:p-8 flex items-center justify-center min-h-full text-[#182B36]">
                <div className="text-center p-8 glass-modal-dialog max-w-md w-full shadow-2xl">
                    <div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                        <AlertCircle size={32} />
                    </div>
                    <h2 className="text-xl font-black text-[#182B36] tracking-tight mb-2">Access Denied</h2>
                    <p className="text-sm font-semibold text-[#486581]">
                        Customer wallet and recharge controls are restricted to Customer Admin accounts.
                    </p>
                </div>
            </div>
        );
    }

    if (!customer || !summary) {
        return <div className="p-6 text-[#182B36] font-semibold">No customer workspace assigned.</div>;
    }

    const balanceHealth = getWalletHealth(customer.walletBalance);
    const parsedRecharge = Number(rechargeAmount);
    const activeUnitPrice = Number(
        messagePricing?.[simCategory]?.unitPrice ?? mockMessagePricing[simCategory].unitPrice
    );
    const parsedSimQty = Math.max(0, Math.floor(Number(simQuantity) || 0));
    const estimatedDeduction = Number((parsedSimQty * activeUnitPrice).toFixed(2));
    const isInsufficientForSimulation = estimatedDeduction > (Number(customer.walletBalance) || 0);

    const openPaymentModal = () => {
        setPaymentResult(null);
        if (!Number.isFinite(parsedRecharge) || parsedRecharge <= 0 || parsedRecharge > 50000) {
            setAmountError('Enter a valid amount between $1.00 and $50,000.00.');
            return;
        }
        setAmountError('');
        setIsPaymentModalOpen(true);
    };

    const handleSimulatedPayment = async () => {
        setIsProcessingPayment(true);
        setPaymentResult(null);

        await new Promise((resolve) => setTimeout(resolve, 450));

        const res = await rechargeCustomerWallet({
            customerId: customer.id,
            amount: parsedRecharge,
            paymentMethod,
            simulateFailure: simulateOutcome === 'failure',
        });

        setIsProcessingPayment(false);

        if (res.ok) {
            setPaymentResult({
                ok: true,
                title: 'Simulated Recharge Successful',
                message: `Added ${formatCurrency(parsedRecharge)} via ${paymentMethod}. New balance: ${formatCurrency(res.newBalance)}.`,
                invoiceNumber: res.transaction?.invoiceNumber,
            });
            toast.success(`Wallet recharged +${formatCurrency(parsedRecharge)}`);
        } else {
            setPaymentResult({
                ok: false,
                title: 'Simulated Payment Failed',
                message: res.error || 'Payment declined in demo simulation. Wallet balance was not changed.',
            });
            toast.error('Simulated recharge failed');
        }
    };

    const handleSimulateDeduction = (e) => {
        e.preventDefault();
        setSimFeedback(null);

        const res = simulateMessageDeduction({
            customerId: customer.id,
            category: simCategory,
            quantity: simQuantity,
            note: simNote,
        });

        if (res.ok) {
            setSimFeedback({
                type: 'success',
                message: `Deducted ${formatCurrency(res.transaction.amount)} for ${res.transaction.quantity.toLocaleString()} ${simCategory} messages. Remaining balance: ${formatCurrency(res.newBalance)}.`,
            });
            setSimNote('');
            toast.success(`Usage simulated (-${formatCurrency(res.transaction.amount)})`);
        } else {
            setSimFeedback({
                type: 'error',
                message: res.error,
            });
            toast.error('Insufficient balance or invalid quantity');
        }
    };

    const kpiCards = [
        {
            title: 'Available Wallet Balance',
            value: formatCurrency(customer.walletBalance),
            subtitle: balanceHealth.label,
            icon: Wallet,
            iconBg:
                balanceHealth.key === 'Insufficient'
                    ? 'bg-rose-500/12'
                    : balanceHealth.key === 'Low'
                    ? 'bg-amber-500/12'
                    : 'bg-emerald-500/12',
            iconColor:
                balanceHealth.key === 'Insufficient'
                    ? 'text-rose-700'
                    : balanceHealth.key === 'Low'
                    ? 'text-amber-700'
                    : 'text-emerald-700',
            borderColor:
                balanceHealth.key === 'Insufficient'
                    ? 'border-rose-500/30'
                    : balanceHealth.key === 'Low'
                    ? 'border-amber-500/30'
                    : 'border-emerald-500/30',
        },
        {
            title: 'Total Recharged',
            value: formatCurrency(summary.totalRecharged),
            subtitle: `${summary.transactions.filter((t) => t.type === 'Recharge' && t.status === 'Success').length} completed top-ups`,
            icon: ArrowDownLeft,
            iconBg: 'bg-[#0085F5]/10',
            iconColor: 'text-[#0085F5]',
            borderColor: 'border-[#0085F5]/25',
        },
        {
            title: 'Total Deductions',
            value: formatCurrency(summary.totalDeductions),
            subtitle: `${summary.billedMessages.toLocaleString()} billed demo messages`,
            icon: ArrowUpRight,
            iconBg: 'bg-amber-500/10',
            iconColor: 'text-amber-700',
            borderColor: 'border-amber-500/25',
        },
        {
            title: 'WhatsApp Message Usage',
            value: (customer.messagesSent || 0).toLocaleString(),
            subtitle: `of ${(customer.monthlyQuotaCount || 0).toLocaleString()} monthly quota`,
            icon: MessageSquare,
            iconBg: 'bg-purple-500/10',
            iconColor: 'text-purple-700',
            borderColor: 'border-purple-500/25',
        },
    ];

    return (
        <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-[1600px] mx-auto pb-20 text-[#182B36] min-w-0">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl glass-pill text-xs font-bold text-[#0085F5]">
                            <Building2 size={13} />
                            {customer.workspaceCode}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-[10px] font-black uppercase tracking-widest ${
                            balanceHealth.key === 'Healthy'
                                ? 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30'
                                : 'bg-rose-500/12 text-rose-700 border-rose-500/30'
                        }`}>
                            {balanceHealth.key !== 'Healthy' && <AlertTriangle size={12} />}
                            {balanceHealth.label}
                        </span>
                    </div>
                    <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#182B36] tracking-tight truncate">
                        Customer Wallet & Billing
                    </h1>
                    <p className="text-xs sm:text-[13px] font-bold text-[#486581] uppercase tracking-wider">
                        {customer.companyName} • {customer.assignedSoftware}
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                    <button
                        type="button"
                        onClick={() => setStatementModal({ open: true, transaction: null })}
                        className="glass-btn-secondary inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-all"
                    >
                        <FileText size={15} />
                        <span>Billing Statement</span>
                    </button>
                    <button
                        type="button"
                        onClick={openPaymentModal}
                        className="glass-btn-primary inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md"
                    >
                        <PlusCircle size={15} />
                        <span>Recharge Wallet</span>
                    </button>
                </div>
            </div>

            {/* Low / Insufficient Balance Alert Banner */}
            {balanceHealth.key !== 'Healthy' && (
                <div
                    role="alert"
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm ${
                        balanceHealth.key === 'Insufficient'
                            ? 'bg-rose-500/12 border-rose-500/30 text-rose-800'
                            : 'bg-amber-500/12 border-amber-500/30 text-amber-800'
                    }`}
                >
                    <div className="flex items-start gap-3">
                        <AlertTriangle size={20} className="shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-bold">{balanceHealth.label} Warning</p>
                            <p className="text-xs opacity-90">{balanceHealth.hint} Broadcast campaigns automatically pause at zero balance.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setRechargeAmount('250');
                            setAmountError('');
                            setPaymentResult(null);
                            setIsPaymentModalOpen(true);
                        }}
                        className="px-4 py-2 rounded-xl glass-btn-primary text-xs font-black uppercase tracking-widest transition-all shrink-0 shadow-sm"
                    >
                        Top Up Now
                    </button>
                </div>
            )}

            {/* Regulatory Guardrail & Prepaid Category Notice */}
            <div className="rounded-2xl p-4 bg-sky-500/10 border border-sky-500/25 flex items-start gap-3 text-xs text-[#182B36] shadow-sm">
                <ShieldCheck size={18} className="text-[#0085F5] shrink-0 mt-0.5" />
                <div className="space-y-1">
                    <span className="font-bold text-[#0085F5]">Prepaid Wallet Guardrail (Closed-System Prepaid Category):</span>
                    <p className="text-[#486581]">
                        Wallet credits buy only platform messaging and automation services, with no cash withdrawal or transfer. Append-only ledger blocks overdraw and duplicate webhook credits.
                    </p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
                {kpiCards.map((card, idx) => (
                    <div
                        key={idx}
                        className="glass-panel p-5 sm:p-6 min-w-0 relative overflow-hidden group"
                    >
                        <div className={`h-11 w-11 rounded-2xl ${card.iconBg} ${card.iconColor} ${card.borderColor} border flex items-center justify-center mb-4 transition-transform group-hover:scale-105 shadow-sm`}>
                            <card.icon size={22} />
                        </div>
                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#486581] mb-1">
                            {card.title}
                        </h3>
                        <div className="text-[28px] font-black text-[#182B36] tracking-tight mb-1">
                            {card.value}
                        </div>
                        <p className="text-xs font-semibold text-[#627D98] truncate">{card.subtitle}</p>
                    </div>
                ))}
            </div>

            {/* Recharge Panel + Category Usage & Deduction Simulator */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Quick Recharge Selection */}
                <div className="xl:col-span-5 glass-panel p-5 sm:p-6 space-y-5 min-w-0">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-emerald-500/12 text-emerald-700 border border-emerald-500/30 flex items-center justify-center shrink-0 shadow-sm">
                            <CreditCard size={18} />
                        </div>
                        <div>
                            <h2 className="text-[17px] font-extrabold text-[#182B36]">Wallet Recharge (Simulated)</h2>
                            <p className="text-xs font-medium text-[#486581]">Select a preset or enter custom top-up amount</p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#486581] block">
                            Quick Select Amount ({mockWalletConfig.currencyCode})
                        </label>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {RECHARGE_PRESETS.map((preset) => {
                                const isActive = Number(rechargeAmount) === preset;
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => {
                                            setRechargeAmount(String(preset));
                                            setAmountError('');
                                        }}
                                        className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                                            isActive
                                                ? 'bg-[#0085F5] text-white shadow-[0_4px_16px_rgba(0,133,245,0.25)]'
                                                : 'glass-btn-secondary text-[#182B36]'
                                        }`}
                                    >
                                        {mockWalletConfig.currencySymbol}{preset}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label htmlFor="custom-recharge-amount" className="text-[11px] font-bold uppercase tracking-wider text-[#486581] block">
                                Custom Amount ({mockWalletConfig.currencyCode})
                            </label>
                            <input
                                id="custom-recharge-amount"
                                type="number"
                                min="1"
                                max="50000"
                                step="0.01"
                                value={rechargeAmount}
                                onChange={(e) => {
                                    setRechargeAmount(e.target.value);
                                    setAmountError('');
                                }}
                                placeholder="Enter amount"
                                className="w-full min-h-[42px] glass-input rounded-xl px-3.5 py-2 text-sm font-bold text-[#182B36]"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="wallet-payment-method" className="text-[11px] font-bold uppercase tracking-wider text-[#486581] block">
                                Dummy Payment Method
                            </label>
                            <select
                                id="wallet-payment-method"
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                                className="w-full min-h-[42px] glass-input rounded-xl px-3 py-2 text-xs font-bold text-[#182B36] cursor-pointer"
                            >
                                {mockPaymentMethods.map((pm) => (
                                    <option key={pm.id} value={pm.shortLabel}>
                                        {pm.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {amountError && (
                        <p className="text-xs font-semibold text-rose-600">{amountError}</p>
                    )}

                    <button
                        type="button"
                        onClick={openPaymentModal}
                        className="w-full min-h-[44px] py-2.5 px-5 rounded-xl glass-btn-primary text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md"
                    >
                        <PlusCircle size={16} />
                        <span>Proceed to Simulated Payment</span>
                    </button>

                    <p className="text-[11px] font-medium text-[#486581] glass-panel-subtle p-3 rounded-xl">
                        {mockWalletConfig.pricingDisclaimer} No real card charge or payment gateway call occurs.
                    </p>

                    {/* WL-6: Auto-Recharge & e-Mandate Settings */}
                    <div className="p-3.5 sm:p-4 rounded-xl glass-panel-subtle space-y-3 shadow-sm border border-sky-100 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <Zap size={16} className="text-[#0085F5] shrink-0" />
                                <h3 className="text-xs font-black uppercase tracking-wider text-[#182B36] leading-snug">
                                    Auto-Recharge &amp; Mandate
                                </h3>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-500/10 px-2.5 py-0.5 rounded-md border border-emerald-500/20 whitespace-nowrap shrink-0">
                                Mandate Active
                            </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5 text-xs text-[#486581]">
                            <div className="min-w-0">
                                <span className="text-[10px] uppercase font-bold block">Trigger Below:</span>
                                <span className="font-bold text-[#182B36] block mt-0.5">$50.00</span>
                            </div>
                            <div className="min-w-0">
                                <span className="text-[10px] uppercase font-bold block">Top-up Amount:</span>
                                <span className="font-bold text-[#182B36] block mt-0.5">$250.00</span>
                            </div>
                            <div className="col-span-2 pt-2 border-t border-sky-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]">
                                <span>Monthly Spend Cap: <strong className="text-[#182B36] whitespace-nowrap">$1,500.00</strong></span>
                                <span className="text-[#0085F5] font-semibold whitespace-nowrap">UPI / Card Mandate</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Category Pricing & Message Usage Breakdown */}
                <div className="xl:col-span-7 glass-panel p-5 sm:p-6 space-y-5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-[17px] font-extrabold text-[#182B36]">Message Pricing & Usage Breakdown</h2>
                            <p className="text-xs font-medium text-[#486581]">
                                Configurable category rates and {customer.companyName} usage deductions
                            </p>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-xl glass-pill text-[#486581]">
                            {mockWalletConfig.currencyCode} Rates
                        </span>
                    </div>

                    {/* 4 Category Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {summary.categoryBreakdown.map((cat) => (
                            <div
                                key={cat.category}
                                className="p-4 rounded-xl glass-panel-subtle flex flex-col justify-between gap-3 shadow-sm"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <span className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest border ${CATEGORY_COLORS[cat.badgeColor] || CATEGORY_COLORS.purple}`}>
                                            {cat.category}
                                        </span>
                                        <p className="text-[11px] font-medium text-[#486581] mt-1.5 leading-snug">
                                            {cat.description}
                                        </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p className="text-sm font-black text-[#182B36]">{formatUnitPrice(cat.unitPrice)}</p>
                                        <p className="text-[10px] font-semibold text-[#627D98]">per msg</p>
                                    </div>
                                </div>
                                <div className="pt-2.5 border-t border-sky-100 flex items-center justify-between text-xs">
                                    <span className="text-[#486581] font-medium">
                                        Sent: <strong className="text-[#182B36] font-bold">{cat.quantity.toLocaleString()}</strong>
                                    </span>
                                    <span className="text-[#486581] font-medium">
                                        Deducted: <strong className="text-amber-700 font-bold">{formatCurrency(cat.totalCost)}</strong>
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Simulate Message Deduction Calculator */}
                    <form
                        onSubmit={handleSimulateDeduction}
                        className="p-4 rounded-xl glass-panel-subtle space-y-3 shadow-sm"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Calculator size={16} className="text-[#0085F5]" />
                                <h3 className="text-xs font-black uppercase tracking-widest text-[#182B36]">
                                    Simulate Usage Deduction (Frontend Demo)
                                </h3>
                            </div>
                            <span className={`text-xs font-black ${isInsufficientForSimulation ? 'text-rose-600' : 'text-emerald-700'}`}>
                                Est. Deduction: {formatCurrency(estimatedDeduction)}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 min-w-0">
                            <select
                                aria-label="Message category"
                                value={simCategory}
                                onChange={(e) => {
                                    setSimCategory(e.target.value);
                                    setSimFeedback(null);
                                }}
                                className="sm:col-span-4 w-full max-w-full min-w-0 min-h-[40px] glass-input rounded-xl px-3 py-2 text-xs font-bold text-[#182B36]"
                            >
                                {Object.keys(mockMessagePricing).map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat} ({formatUnitPrice(messagePricing?.[cat]?.unitPrice ?? mockMessagePricing[cat].unitPrice)})
                                    </option>
                                ))}
                            </select>
                            <input
                                type="number"
                                aria-label="Message quantity"
                                min="1"
                                value={simQuantity}
                                onChange={(e) => {
                                    setSimQuantity(e.target.value);
                                    setSimFeedback(null);
                                }}
                                placeholder="Quantity"
                                className="sm:col-span-3 min-h-[40px] glass-input rounded-xl px-3 py-2 text-xs font-bold text-[#182B36]"
                            />
                            <input
                                type="text"
                                aria-label="Deduction campaign note"
                                value={simNote}
                                onChange={(e) => setSimNote(e.target.value)}
                                placeholder="Campaign note (optional)"
                                className="sm:col-span-5 min-h-[40px] glass-input rounded-xl px-3 py-2 text-xs font-medium text-[#182B36]"
                            />
                        </div>

                        {isInsufficientForSimulation && parsedSimQty > 0 && (
                            <p className="text-xs font-semibold text-rose-600">
                                Insufficient wallet balance: estimated deduction ({formatCurrency(estimatedDeduction)}) exceeds available balance ({formatCurrency(customer.walletBalance)}).
                            </p>
                        )}

                        {simFeedback && (
                            <div
                                role="status"
                                className={`p-3 rounded-xl text-xs font-semibold border ${
                                    simFeedback.type === 'success'
                                        ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-800'
                                        : 'bg-rose-500/12 border-rose-500/30 text-rose-800'
                                }`}
                            >
                                {simFeedback.message}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isInsufficientForSimulation || parsedSimQty <= 0}
                            className="w-full min-h-[40px] py-2 px-4 rounded-xl glass-btn-secondary text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 transition-all shadow-sm"
                        >
                            <Send size={14} />
                            <span>Apply Simulated Usage Deduction</span>
                        </button>
                    </form>
                </div>
            </div>

            {/* Auto-Recharge Mandate & Monthly Spend Cap (WL-6) */}
            <div className="glass-panel p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-[16px] font-extrabold text-[#182B36]">
                            Auto-Recharge Mandate &amp; Monthly Spend Cap (WL-6)
                        </h2>
                        <p className="text-xs font-medium text-[#486581]">
                            Automatically replenish wallet credits below threshold and enforce monthly budget ceilings. Held Campaign Reserve: {formatCurrency(customer.reservedBalance || 0)}.
                        </p>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-[#182B36] glass-pill px-3.5 py-2 rounded-xl">
                        <input
                            type="checkbox"
                            checked={Boolean(customer.autoRechargeEnabled)}
                            onChange={(e) => {
                                updateWalletAutomationSettings({
                                    customerId: customer.id,
                                    autoRechargeEnabled: e.target.checked,
                                });
                                toast.success(`Auto-Recharge ${e.target.checked ? 'enabled' : 'disabled'} for ${customer.companyName}.`);
                            }}
                            className="accent-[#0085F5]"
                        />
                        <span>Auto-Recharge Mandate Active</span>
                    </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label htmlFor="wl-threshold" className="text-[10px] font-bold uppercase tracking-wider text-[#486581] block mb-1">
                            Trigger Threshold ({mockWalletConfig.currencyCode})
                        </label>
                        <input
                            id="wl-threshold"
                            type="number"
                            min="10"
                            value={customer.autoRechargeThreshold ?? 100}
                            onChange={(e) => updateWalletAutomationSettings({ customerId: customer.id, autoRechargeThreshold: Number(e.target.value) })}
                            className="w-full glass-input rounded-xl px-3 py-2 text-xs font-bold text-[#182B36]"
                        />
                    </div>
                    <div>
                        <label htmlFor="wl-topup-amt" className="text-[10px] font-bold uppercase tracking-wider text-[#486581] block mb-1">
                            Auto Top-Up Amount ({mockWalletConfig.currencyCode})
                        </label>
                        <input
                            id="wl-topup-amt"
                            type="number"
                            min="10"
                            value={customer.autoRechargeAmount ?? 250}
                            onChange={(e) => updateWalletAutomationSettings({ customerId: customer.id, autoRechargeAmount: Number(e.target.value) })}
                            className="w-full glass-input rounded-xl px-3 py-2 text-xs font-bold text-[#182B36]"
                        />
                    </div>
                    <div>
                        <label htmlFor="wl-spend-cap" className="text-[10px] font-bold uppercase tracking-wider text-[#486581] block mb-1">
                            Monthly Spend Cap ({mockWalletConfig.currencyCode})
                        </label>
                        <input
                            id="wl-spend-cap"
                            type="number"
                            min="50"
                            value={customer.monthlySpendCap ?? 2000}
                            onChange={(e) => updateWalletAutomationSettings({ customerId: customer.id, monthlySpendCap: Number(e.target.value) })}
                            className="w-full glass-input rounded-xl px-3 py-2 text-xs font-bold text-[#182B36]"
                        />
                    </div>
                </div>
            </div>

            {/* Transaction Ledger Panel */}
            <WalletTransactionsPanel
                transactions={summary.transactions}
                customers={customers}
                showCustomerColumn={false}
                title={`${customer.companyName} — Transaction History`}
                subtitle="Filter workspace wallet charges, broadcast deductions, and simulated top-ups"
                onSelectInvoice={(txn) => setStatementModal({ open: true, transaction: txn })}
                pageSize={6}
            />

            {/* Simulated Payment Gateway Modal */}
            {isPaymentModalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Simulated Payment Gateway Checkout"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-200"
                >
                    <div className="glass-modal-dialog rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col">
                        <div className="p-6 border-b border-sky-100/70 bg-[#EEF7FE]/60 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-[#0085F5]/10 text-[#0085F5] border border-[#0085F5]/25 flex items-center justify-center shadow-sm">
                                    <CreditCard size={20} />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-[#182B36]">Simulated Payment Gateway</h3>
                                    <p className="text-xs font-semibold text-[#486581]">
                                        Frontend demo checkout for {customer.companyName}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsPaymentModalOpen(false)}
                                aria-label="Close payment modal"
                                className="h-9 w-9 rounded-xl glass-pill text-[#486581] hover:text-[#182B36] flex items-center justify-center transition-all shadow-sm"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            {paymentResult ? (
                                <div
                                    className={`p-5 rounded-2xl border text-center space-y-3 ${
                                        paymentResult.ok
                                            ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-800'
                                            : 'bg-rose-500/12 border-rose-500/30 text-rose-800'
                                    }`}
                                >
                                    <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center bg-white shadow-sm">
                                        {paymentResult.ok ? (
                                            <CheckCircle2 size={26} className="text-emerald-600" />
                                        ) : (
                                            <AlertCircle size={26} className="text-rose-600" />
                                        )}
                                    </div>
                                    <h4 className="text-base font-bold">{paymentResult.title}</h4>
                                    <p className="text-xs font-semibold leading-relaxed">{paymentResult.message}</p>
                                    {paymentResult.invoiceNumber && (
                                        <p className="text-xs font-mono font-bold text-slate-700">
                                            Reference: {paymentResult.invoiceNumber}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <div className="p-4 rounded-2xl glass-panel-subtle space-y-3">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-[#486581] font-semibold">Recharge Amount</span>
                                            <span className="text-lg font-black text-[#182B36]">
                                                {formatCurrency(parsedRecharge)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-[#486581] font-semibold">Payment Method</span>
                                            <span className="font-bold text-[#0085F5]">{paymentMethod}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs pt-2 border-t border-sky-100">
                                            <span className="text-[#486581] font-semibold">Current Balance</span>
                                            <span className="font-bold text-[#182B36]">
                                                {formatCurrency(customer.walletBalance)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Simulation Toggles */}
                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#486581] block">
                                            Simulation Outcome
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setSimulateOutcome('success')}
                                                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                                                    simulateOutcome === 'success'
                                                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-800 shadow-sm'
                                                        : 'glass-btn-secondary text-[#486581]'
                                                }`}
                                            >
                                                Simulate Success
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setSimulateOutcome('failure')}
                                                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                                                    simulateOutcome === 'failure'
                                                        ? 'bg-rose-500/15 border-rose-500 text-rose-800 shadow-sm'
                                                        : 'glass-btn-secondary text-[#486581]'
                                                }`}
                                            >
                                                Simulate Failure
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="p-4 sm:p-6 pt-3 border-t border-sky-100/70 bg-[#EEF7FE]/40 grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 sm:gap-3 items-stretch">
                            <button
                                type="button"
                                onClick={() => setIsPaymentModalOpen(false)}
                                className={`w-full sm:w-auto h-full min-h-[44px] px-4 sm:px-5 py-2.5 rounded-xl glass-btn-secondary text-xs font-bold uppercase tracking-wider flex items-center justify-center text-center leading-tight ${
                                    paymentResult ? 'col-span-full sm:col-span-1' : ''
                                }`}
                            >
                                {paymentResult ? 'Close' : 'Cancel'}
                            </button>
                            {!paymentResult && (
                                <button
                                    type="button"
                                    disabled={isProcessingPayment}
                                    onClick={handleSimulatedPayment}
                                    className="w-full sm:w-auto h-full min-h-[44px] px-4 sm:px-6 py-2.5 rounded-xl glass-btn-primary text-xs font-black uppercase tracking-wider sm:tracking-widest flex items-center justify-center gap-2 text-center leading-tight shadow-md disabled:opacity-50"
                                >
                                    {isProcessingPayment && <Loader2 size={14} className="animate-spin shrink-0" />}
                                    <span>Confirm Simulated Pay</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Statement / Invoice Preview Modal */}
            <BillingStatementModal
                isOpen={statementModal.open}
                onClose={() => setStatementModal({ open: false, transaction: null })}
                customer={customer}
                transaction={statementModal.transaction}
                summary={summary}
            />
        </div>
    );
};

export default CustomerWallet;
