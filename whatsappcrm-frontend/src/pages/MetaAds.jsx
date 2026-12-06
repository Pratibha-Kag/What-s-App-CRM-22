import React, { useEffect, useState } from 'react';
import {
    Megaphone,
    DollarSign,
    Users,
    TrendingUp,
    MessageSquare,
    CalendarCheck,
    CheckCircle2,
    AlertCircle,
    Play,
    Pause,
    Sliders,
    Zap,
    ExternalLink,
    Shield,
    Clock,
    RefreshCw,
    X,
    Save,
} from 'lucide-react';
import { FaFacebook, FaGoogle } from 'react-icons/fa';
import { toast } from '../components/ui/Toast';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import { resolveScopedCustomerId } from '../lib/crmUtils';
import { isApiAuthEnabled } from '../services/api';

const INITIAL_CAMPAIGNS = [
    {
        id: 'camp-001',
        name: 'Q4 Product Demo - WhatsApp Leads',
        platform: 'Meta Ads',
        platformIcon: FaFacebook,
        status: 'Active',
        dailyBudget: 45.0,
        spendCap: 1500.0,
        spent: 684.5,
        leads: 142,
        cpl: 4.82,
        replies: 128,
        bookings: 38,
        template: 'early_bird_service_offer',
        attributionEnabled: true,
    },
    {
        id: 'camp-002',
        name: 'Dental Care Clinic - Local Search Extension',
        platform: 'Google Ads',
        platformIcon: FaGoogle,
        status: 'Active',
        dailyBudget: 35.0,
        spendCap: 1000.0,
        spent: 420.0,
        leads: 76,
        cpl: 5.53,
        replies: 69,
        bookings: 22,
        template: 'appointment_reminder',
        attributionEnabled: true,
    },
    {
        id: 'camp-003',
        name: 'Retargeting - Click to WhatsApp Consult',
        platform: 'Meta Ads',
        platformIcon: FaFacebook,
        status: 'Paused',
        dailyBudget: 25.0,
        spendCap: 750.0,
        spent: 185.0,
        leads: 41,
        cpl: 4.51,
        replies: 39,
        bookings: 14,
        template: 'appointment_confirmation_reminder',
        attributionEnabled: false,
    },
];

const MetaAds = () => {
    const { role, user, selectedAccount, metaAdsByCustomer, fetchMetaAds, updateMetaAdsWorkspace } = useAppStore();
    const scopedTenantId = resolveScopedCustomerId(role, selectedAccount, 'cust-001', user);
    const [loadingMetaAds, setLoadingMetaAds] = useState(false);
    const [metaAdsError, setMetaAdsError] = useState(null);

    useEffect(() => {
        if (!isApiAuthEnabled()) return;
        setLoadingMetaAds(true);
        setMetaAdsError(null);
        fetchMetaAds(scopedTenantId)
            .catch((err) => {
                const msg = err?.message || 'Failed to load Meta & Google Ads workspace';
                setMetaAdsError(msg);
                toast.error(msg);
            })
            .finally(() => setLoadingMetaAds(false));
    }, [fetchMetaAds, scopedTenantId]);

    const workspaceAds = metaAdsByCustomer?.[scopedTenantId] || {
        connected: false,
        adAccountId: '',
        pageName: '',
        dailySpendCap: 100,
        leadForms: [],
        campaigns: isApiAuthEnabled() ? [] : INITIAL_CAMPAIGNS,
    };

    const normalizeCampaign = (c) => ({
        ...c,
        platformIcon: c.platformIcon || (String(c.platform || '').toLowerCase().includes('google') ? FaGoogle : FaFacebook),
        dailyBudget: Number(c.dailyBudget ?? 45),
        spendCap: Number(c.spendCap ?? c.budgetCap ?? 1000),
        spent: Number(c.spent ?? c.spend ?? 0),
        leads: Number(c.leads ?? 0),
        cpl: Number(c.cpl ?? 0),
        replies: Number(c.replies ?? 0),
        bookings: Number(c.bookings ?? 0),
        template: c.template || 'early_bird_service_offer',
    });

    const [campaigns, setCampaigns] = useState(
        (isApiAuthEnabled()
            ? (workspaceAds.campaigns || [])
            : (workspaceAds.campaigns?.length ? workspaceAds.campaigns : INITIAL_CAMPAIGNS)
        ).map(normalizeCampaign)
    );

    useEffect(() => {
        if (!isApiAuthEnabled()) return;
        setCampaigns((workspaceAds.campaigns || []).map(normalizeCampaign));
    }, [workspaceAds.campaigns]);
    const [selectedCampaignForBudget, setSelectedCampaignForBudget] = useState(null);
    const [newBudget, setNewBudget] = useState('');
    const [newSpendCap, setNewSpendCap] = useState('');
    const [isConfirmingBudget, setIsConfirmingBudget] = useState(false);

    // Attribution & Conversion Feedback State (AD-4)
    const [conversionFeedbackEnabled, setConversionFeedbackEnabled] = useState(true);

    const handleToggleAdsOAuth = () => {
        const nextConnected = !workspaceAds.connected;
        updateMetaAdsWorkspace(scopedTenantId, {
            connected: nextConnected,
            adAccountId: nextConnected ? (workspaceAds.adAccountId || `act_${Date.now().toString().slice(-8)}`) : workspaceAds.adAccountId,
        });
        toast[nextConnected ? 'success' : 'info'](
            nextConnected ? 'Meta & Google Ads OAuth connected (Sandbox).' : 'Ad Account disconnected.'
        );
    };

    const toggleCampaignStatus = (id) => {
        setCampaigns((prev) =>
            prev.map((c) => {
                if (c.id === id) {
                    const nextStatus = c.status === 'Active' ? 'Paused' : 'Active';
                    toast.info(`Campaign ${c.name} ${nextStatus.toLowerCase()}.`);
                    return { ...c, status: nextStatus };
                }
                return c;
            })
        );
    };

    const handleOpenBudgetModal = (c) => {
        setSelectedCampaignForBudget(c);
        setNewBudget(String(c.dailyBudget));
        setNewSpendCap(String(c.spendCap));
        setIsConfirmingBudget(false);
    };

    const handleSaveBudget = (e) => {
        e.preventDefault();
        if (!selectedCampaignForBudget) return;
        const budgetVal = parseFloat(newBudget);
        const capVal = parseFloat(newSpendCap);
        if (isNaN(budgetVal) || budgetVal <= 0 || isNaN(capVal) || capVal < budgetVal) {
            toast.error('Enter valid daily budget and monthly spend cap (cap >= daily budget).');
            return;
        }

        setCampaigns((prev) =>
            prev.map((c) =>
                c.id === selectedCampaignForBudget.id
                    ? { ...c, dailyBudget: budgetVal, spendCap: capVal }
                    : c
            )
        );
        toast.success(`Updated budget ($${budgetVal}/day, Cap: $${capVal}) for ${selectedCampaignForBudget.name}`);
        setSelectedCampaignForBudget(null);
    };

    const totals = campaigns.reduce(
        (acc, c) => ({
            spent: acc.spent + c.spent,
            leads: acc.leads + c.leads,
            replies: acc.replies + c.replies,
            bookings: acc.bookings + c.bookings,
        }),
        { spent: 0, leads: 0, replies: 0, bookings: 0 }
    );
    const averageCpl = totals.leads > 0 ? (totals.spent / totals.leads).toFixed(2) : '0.00';

    return (
        <div className="p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-6 max-w-[1600px] mx-auto pb-12 sm:pb-20 text-white w-full min-w-0 overflow-x-hidden">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4">
                <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Internal requirement architecture badge commented out per scope cleanup:
                        <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[10px] font-black uppercase tracking-widest text-blue-400">
                            F4: Meta & Google Ads Architecture
                        </span>
                        */}
                        <span className="inline-block max-w-full px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 max-sm:!text-[11px] text-[10px] font-black uppercase tracking-wide sm:tracking-wider text-emerald-700 leading-snug break-words">
                            Currency: USD • Timezone: Asia/Kolkata (UTC+05:30)
                        </span>
                    </div>
                    <h1 className="text-xl sm:text-[26px] md:text-[28px] font-bold text-white tracking-tight leading-tight break-words">
                        Meta &amp; Google Ads Campaign Manager
                    </h1>
                    <p className="max-sm:!text-xs text-xs sm:text-[13px] font-bold text-slate-400 uppercase tracking-wide sm:tracking-widest leading-relaxed break-words">
                        OAuth Connect, Real-time Lead Form Capture, Attribution &amp; Spend Controls
                    </p>
                </div>

                {/* Direct Billing Guardrail Badge */}
                <div className="flex items-start sm:items-center gap-2.5 p-3 sm:p-3.5 rounded-2xl bg-white/75 border border-sky-300/80 max-sm:!text-xs text-xs text-[#182B36] shadow-sm min-w-0 lg:max-w-md">
                    <Shield size={16} className="text-[#0085F5] shrink-0 mt-0.5 sm:mt-0" />
                    <span className="max-sm:!text-xs leading-snug text-[#182B36] break-words">
                        <strong className="text-[#0085F5]">Guardrail:</strong> Ad spend is billed directly by Meta or Google, never from customer wallet.
                    </span>
                </div>
            </div>

            {/* AD-1: OAuth Accounts Status Banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {/* Meta Ads Account */}
                <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shadow-sm min-w-0">
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className="h-10 w-10 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400 shrink-0">
                            <FaFacebook size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-white">Meta Ads Manager</span>
                                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 shrink-0">
                                    OAuth Connected (Simulated)
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed break-words">Account: Apex Digital HQ (act_491823901) • Meta Instant Forms</p>
                        </div>
                    </div>
                    <span className="text-xs text-slate-500 hidden sm:inline shrink-0">Synced 2m ago</span>
                </div>

                {/* Google Ads Account */}
                <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shadow-sm min-w-0">
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-300 shrink-0">
                            <FaGoogle size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-white">Google Ads Manager</span>
                                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 shrink-0">
                                    OAuth Connected (Simulated)
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed break-words">Customer CID: 481-902-1823 • Real-time Lead Forms</p>
                        </div>
                    </div>
                    <span className="text-xs text-slate-500 hidden sm:inline shrink-0">Synced 2m ago</span>
                </div>
            </div>

            {/* AD-3: Performance KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 auto-rows-fr gap-2.5 sm:gap-3.5 items-stretch">
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] p-3.5 sm:p-4 rounded-2xl min-w-0">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest mb-1">Total Ad Spend</p>
                    <p className="text-xl sm:text-2xl font-black text-white my-0.5 break-words">${totals.spent.toFixed(2)}</p>
                    <span className="text-[10px] sm:text-[11px] text-slate-500">Billed to Meta/Google</span>
                </div>
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] p-3.5 sm:p-4 rounded-2xl min-w-0">
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-wider sm:tracking-widest mb-1">Captured Leads</p>
                    <p className="text-xl sm:text-2xl font-black text-blue-400 my-0.5">{totals.leads}</p>
                    <span className="text-[10px] sm:text-[11px] text-slate-500">Real-time sync (within 60s)</span>
                </div>
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] p-3.5 sm:p-4 rounded-2xl min-w-0">
                    <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider sm:tracking-widest mb-1">Cost Per Lead (CPL)</p>
                    <p className="text-xl sm:text-2xl font-black text-amber-400 my-0.5">${averageCpl}</p>
                    <span className="text-[10px] sm:text-[11px] text-slate-500">Average blended</span>
                </div>
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] p-3.5 sm:p-4 rounded-2xl min-w-0">
                    <p className="text-[10px] font-bold text-purple-400 uppercase tracking-wider sm:tracking-widest mb-1">WhatsApp Replies</p>
                    <p className="text-xl sm:text-2xl font-black text-purple-400 my-0.5">{totals.replies}</p>
                    <span className="text-[10px] sm:text-[11px] text-slate-500">Triggered templates</span>
                </div>
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] p-3.5 sm:p-4 rounded-2xl col-span-2 sm:col-span-1 min-w-0">
                    <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider sm:tracking-widest mb-1">Closed Bookings</p>
                    <p className="text-xl sm:text-2xl font-black text-emerald-400 my-0.5">{totals.bookings}</p>
                    <span className="text-[10px] sm:text-[11px] text-slate-500">Converted in CRM</span>
                </div>
            </div>

            {/* AD-4: Conversion Feedback & Attribution Settings */}
            <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-start sm:items-center gap-2">
                        <Zap size={16} className="text-[#0085F5] shrink-0 mt-0.5 sm:mt-0" />
                        <span className="font-bold text-sm text-white leading-snug break-words">Click-to-WhatsApp Attribution &amp; Conversion Feedback</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed break-words">
                        Automatically attribute inbound chats to specific ads and post offline conversion milestones (Qualified, Booked) back to Meta CAPI and Google Ads.
                    </p>
                </div>
                <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 min-h-[40px]">
                    <input
                        type="checkbox"
                        checked={conversionFeedbackEnabled}
                        onChange={(e) => {
                            setConversionFeedbackEnabled(e.target.checked);
                            toast.info(`Ad conversion feedback ${e.target.checked ? 'enabled' : 'disabled'}.`);
                        }}
                        className="accent-[#0085F5] h-5 w-5 shrink-0"
                    />
                    <span className="text-xs font-bold text-slate-200">Active Feedback Loop</span>
                </label>
            </div>

            {/* Campaign Table with Spend Caps and Controls */}
            <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl overflow-hidden shadow-sm">
                <div className="px-4 py-3.5 border-b border-[#2D333B]/70 flex items-center justify-between">
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold text-white">Active Campaigns &amp; Budget Controls</h2>
                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">Pause, resume, or adjust daily budgets with spend cap confirmation.</p>
                    </div>
                </div>

                {/* Mobile Campaign Cards (< md) */}
                <div className="md:hidden p-3 space-y-3">
                    {campaigns.map((c) => {
                        const PlatformIcon = c.platformIcon;
                        return (
                            <div
                                key={c.id}
                                className="p-3.5 rounded-2xl bg-[#111318] border border-[#2D333B]/80 shadow-sm space-y-3 text-xs"
                            >
                                {/* Card Header: Status Dot + Campaign Name + Platform Badge */}
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="flex items-start gap-2 min-w-0 flex-1">
                                        <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${c.status === 'Active' ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                                        <span className="font-bold text-[13px] text-white leading-snug break-words">{c.name}</span>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1C1F26] border border-[#2D333B] text-[11px] font-semibold text-slate-300 shrink-0">
                                        <PlatformIcon size={12} className="shrink-0" />
                                        <span>{c.platform}</span>
                                    </span>
                                </div>

                                {/* Balanced Statistics Grid */}
                                <div className="grid grid-cols-2 min-[360px]:grid-cols-3 gap-x-3 gap-y-2.5 bg-[#1C1F26] rounded-xl p-3 border border-[#2D333B]/60 text-[11px]">
                                    <div className="min-w-0">
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wide font-semibold block mb-0.5">Budget / Cap</span>
                                        <span className="font-mono font-bold text-[13px] text-slate-200 leading-tight block">${c.dailyBudget}/d</span>
                                        <span className="text-[10px] text-slate-400 mt-0.5 block">Cap: ${c.spendCap}</span>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wide font-semibold block mb-0.5">Spent</span>
                                        <span className="font-mono font-bold text-[13px] text-slate-200 leading-tight block">${c.spent.toFixed(2)}</span>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wide font-semibold block mb-0.5">Leads</span>
                                        <span className="font-bold text-[13px] text-blue-400 leading-tight block">{c.leads}</span>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wide font-semibold block mb-0.5">CPL</span>
                                        <span className="font-mono font-bold text-[13px] text-amber-400 leading-tight block">${c.cpl.toFixed(2)}</span>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wide font-semibold block mb-0.5">Replies</span>
                                        <span className="font-bold text-[13px] text-purple-400 leading-tight block">{c.replies}</span>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wide font-semibold block mb-0.5">Bookings</span>
                                        <span className="font-bold text-[13px] text-emerald-400 leading-tight block">{c.bookings}</span>
                                    </div>
                                </div>

                                {/* Auto-Template Row */}
                                <div className="flex flex-wrap items-center gap-2 text-[11px] min-w-0">
                                    <span className="text-slate-400 font-semibold shrink-0">Auto-Template:</span>
                                    <code className="text-[11px] text-indigo-300 bg-indigo-500/10 px-2.5 py-0.5 rounded-lg border border-indigo-500/20 break-words [overflow-wrap:anywhere] max-w-full">
                                        {c.template}
                                    </code>
                                </div>

                                {/* Action Controls */}
                                <div className="pt-2.5 border-t border-[#2D333B]/50 flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => toggleCampaignStatus(c.id)}
                                        className={`flex-1 h-10 px-3.5 rounded-xl border transition text-xs font-bold flex items-center justify-center gap-1.5 ${
                                            c.status === 'Active'
                                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                                                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                                        }`}
                                        title={c.status === 'Active' ? 'Pause Campaign' : 'Resume Campaign'}
                                    >
                                        {c.status === 'Active' ? <Pause size={14} className="shrink-0" /> : <Play size={14} className="shrink-0" />}
                                        <span>{c.status === 'Active' ? 'Pause' : 'Resume'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenBudgetModal(c)}
                                        className="h-10 w-11 shrink-0 rounded-xl bg-[#1C1F26] border border-[#2D333B] hover:border-[#8B5CF6] text-xs font-bold text-slate-200 transition flex items-center justify-center"
                                        title="Adjust Budget"
                                        aria-label="Adjust Budget"
                                    >
                                        <Sliders size={15} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Desktop & Tablet Campaign Table (>= md) */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                        <thead className="bg-[#111318] text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-[#2D333B]">
                            <tr>
                                <th className="p-3.5">Campaign Name</th>
                                <th className="p-3.5">Platform</th>
                                <th className="p-3.5">Daily Budget / Cap</th>
                                <th className="p-3.5 text-right">Spent</th>
                                <th className="p-3.5 text-right">Leads</th>
                                <th className="p-3.5 text-right">CPL</th>
                                <th className="p-3.5 text-right">Replies</th>
                                <th className="p-3.5 text-right">Bookings</th>
                                <th className="p-3.5">Auto-Template</th>
                                <th className="p-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {campaigns.map((c) => {
                                const PlatformIcon = c.platformIcon;
                                return (
                                    <tr key={c.id} className="border-b border-[#2D333B]/60 hover:bg-[#111318] transition-colors">
                                        <td className="p-3.5 font-bold text-white">
                                            <div className="flex items-center gap-2">
                                                <span className={`w-2 h-2 rounded-full ${c.status === 'Active' ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                                                <span>{c.name}</span>
                                            </div>
                                        </td>
                                        <td className="p-3.5">
                                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#111318] border border-[#2D333B] text-[11px] font-semibold text-slate-300">
                                                <PlatformIcon size={12} />
                                                {c.platform}
                                            </span>
                                        </td>
                                        <td className="p-3.5">
                                            <div className="font-mono text-slate-200">
                                                ${c.dailyBudget}/day <span className="text-[10px] text-slate-500">(Cap: ${c.spendCap})</span>
                                            </div>
                                        </td>
                                        <td className="p-3.5 text-right font-mono text-slate-200">${c.spent.toFixed(2)}</td>
                                        <td className="p-3.5 text-right font-bold text-blue-400">{c.leads}</td>
                                        <td className="p-3.5 text-right font-mono text-amber-400">${c.cpl.toFixed(2)}</td>
                                        <td className="p-3.5 text-right text-purple-400">{c.replies}</td>
                                        <td className="p-3.5 text-right font-bold text-emerald-400">{c.bookings}</td>
                                        <td className="p-3.5">
                                            <code className="text-[10px] text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                                                {c.template}
                                            </code>
                                        </td>
                                        <td className="p-3.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleCampaignStatus(c.id)}
                                                    className={`p-1.5 rounded-lg border transition text-xs font-bold flex items-center gap-1 ${
                                                        c.status === 'Active'
                                                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/20'
                                                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                                                    }`}
                                                    title={c.status === 'Active' ? 'Pause Campaign' : 'Resume Campaign'}
                                                >
                                                    {c.status === 'Active' ? <Pause size={12} /> : <Play size={12} />}
                                                    <span>{c.status === 'Active' ? 'Pause' : 'Resume'}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenBudgetModal(c)}
                                                    className="p-1.5 rounded-lg bg-[#111318] border border-[#2D333B] hover:border-[#8B5CF6] text-xs font-bold text-slate-200 transition"
                                                    title="Adjust Budget"
                                                >
                                                    <Sliders size={12} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Budget & Spend Cap Modal */}
            {selectedCampaignForBudget && (
                <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
                    <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-md w-full space-y-4 shadow-2xl text-white my-auto max-h-[90dvh] overflow-y-auto">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-base flex items-center gap-2 min-w-0">
                                <Sliders size={18} className="text-[#0085F5] shrink-0" />
                                <span>Budget &amp; Spend Cap</span>
                            </h3>
                            <button
                                type="button"
                                onClick={() => setSelectedCampaignForBudget(null)}
                                aria-label="Close modal"
                                className="min-w-[44px] min-h-[44px] -mr-2 -my-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-white shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed break-words">
                            Configure daily pacing and maximum monthly spend cap for <strong className="text-white">{selectedCampaignForBudget.name}</strong>.
                        </p>

                        <form onSubmit={handleSaveBudget} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold uppercase text-slate-400 block">Daily Budget ($)</label>
                                <input
                                    type="number"
                                    step="1"
                                    value={newBudget}
                                    onChange={(e) => setNewBudget(e.target.value)}
                                    className="w-full min-h-[42px] bg-[#111318] border border-[#2D333B] rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#0085F5]"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold uppercase text-slate-400 block">Monthly Spend Cap ($)</label>
                                <input
                                    type="number"
                                    step="10"
                                    value={newSpendCap}
                                    onChange={(e) => setNewSpendCap(e.target.value)}
                                    className="w-full min-h-[42px] bg-[#111318] border border-[#2D333B] rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#0085F5]"
                                    required
                                />
                                <span className="text-[10px] text-slate-500 block">Campaign automatically pauses if cap is reached.</span>
                            </div>

                            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 leading-relaxed">
                                <strong>Spend Cap Confirmation:</strong> Requires explicit confirmation to prevent ad budget overruns.
                            </div>

                            <div className="flex flex-col-reverse min-[360px]:flex-row gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCampaignForBudget(null)}
                                    className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#111318] border border-[#2D333B] text-xs font-bold text-slate-300"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#0085F5] hover:bg-[#0070D0] text-xs font-bold text-white transition flex items-center justify-center gap-1.5 shadow-sm"
                                >
                                    <Save size={14} />
                                    <span>Confirm &amp; Save</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MetaAds;
