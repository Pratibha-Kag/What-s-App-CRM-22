import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
    Zap, Plus, Search, Filter, Clock, CheckCircle2, 
    AlertTriangle, Play, Pause, Copy, Trash2, Eye, 
    Sparkles, ChevronLeft, ChevronRight, ChevronDown, History, 
    ShieldCheck, Calendar, Sliders, X, Radio, ArrowUpRight,
    Cake, Flame, CalendarClock, DollarSign
} from 'lucide-react';
import useWhatsAppAutomationStore from '../../store/useWhatsAppAutomationStore';
import useAppStore, { normalizeRoleKey } from '../../store/useStore';
import { resolveScopedCustomerId } from '../../lib/crmUtils';
import AutomationRuleBuilderModal from '../../components/whatsapp/automations/AutomationRuleBuilderModal';
import AutomationTestRunModal from '../../components/whatsapp/automations/AutomationTestRunModal';
import AutomationDetailsModal from '../../components/whatsapp/automations/AutomationDetailsModal';
import AutomationDeleteModal from '../../components/whatsapp/automations/AutomationDeleteModal';
import ExecutionHistoryDetailModal from '../../components/whatsapp/automations/ExecutionHistoryDetailModal';
import ExecutionHistoryTable from '../../components/whatsapp/automations/ExecutionHistoryTable';
import BirthdayAutomationSection from '../../components/whatsapp/automations/BirthdayAutomationSection';
import FestivalAutomationSection from '../../components/whatsapp/automations/FestivalAutomationSection';
import AppointmentAutomationSection from '../../components/whatsapp/automations/AppointmentAutomationSection';
import PaymentAutomationSection from '../../components/whatsapp/automations/PaymentAutomationSection';

const AutomationsPage = () => {
    const {
        automations,
        fetchAutomationsData,
        activeTab,
        setActiveTab,
        searchQuery,
        statusFilter,
        typeFilter,
        currentPage,
        pageSize,
        setSearchQuery,
        setStatusFilter,
        setTypeFilter,
        setCurrentPage,
        openBuilder,
        openDetailsModal,
        openDeleteModal,
        openTestModal,
        toggleStatus,
        duplicateAutomation,
        triggerEvent,
        getOverallStats,
        presets
    } = useWhatsAppAutomationStore();

    const [isTriggerMenuOpen, setIsTriggerMenuOpen] = useState(false);
    const [isPresetMenuOpen, setIsPresetMenuOpen] = useState(false);
    const presetMenuRef = useRef(null);

    useEffect(() => {
        fetchAutomationsData();
    }, [fetchAutomationsData]);

    useEffect(() => {
        if (!isPresetMenuOpen) return;
        const handleClickOutside = (e) => {
            if (presetMenuRef.current && !presetMenuRef.current.contains(e.target)) {
                setIsPresetMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isPresetMenuOpen]);

    const presetOptions = [
        { value: 'All', label: 'All Presets' },
        { value: 'birthday', label: 'Birthday Wishes' },
        { value: 'festival', label: 'Festival Greetings' },
        { value: 'appointment_reminder', label: 'Appointment Reminder' },
        { value: 'appointment_reschedule', label: 'Appointment Rescheduled' },
        { value: 'payment_reminder', label: 'Payment Reminder' },
        { value: 'custom', label: 'Custom Engine' },
    ];
    const selectedPresetLabel = presetOptions.find(opt => opt.value === typeFilter)?.label || 'All Presets';
    const [simulatedFeedback, setSimulatedFeedback] = useState(null);
    const [quietHoursEnabled, setQuietHoursEnabled] = useState(true);
    const [flowNodes, setFlowNodes] = useState([
        { id: 'n1', kind: 'Trigger', title: 'New Lead / Webhook Event', detail: 'On Lead Arrival or External Sync' },
        { id: 'n2', kind: 'Condition', title: 'Branch: Opted In & Quiet Hours?', detail: 'IF Opted-In = True AND Time 09:00–21:00' },
        { id: 'n3', kind: 'Action', title: 'Send WhatsApp Template', detail: 'Dispatch approved Utility / Welcome template' },
        { id: 'n4', kind: 'Webhook', title: 'HTTP POST Webhook (WA-6)', detail: 'POST https://hooks.business.example/crm-event' },
    ]);

    const { role, user, selectedAccount } = useAppStore();
    const isSuperAdmin = normalizeRoleKey(role) === 'SUPER_ADMIN';
    const scopedTenantId = resolveScopedCustomerId(role, selectedAccount, 'All', user);

    const stats = getOverallStats();

    // Filter automations strictly by tenant
    const filteredAutomations = useMemo(() => {
        if (!isSuperAdmin && scopedTenantId === '__unassigned__') return [];
        return automations.filter(a => {
            if (!isSuperAdmin && scopedTenantId !== 'All' && (a.customerId || 'cust-001') !== scopedTenantId) return false;
            if (statusFilter !== 'All' && a.status !== statusFilter) return false;
            if (typeFilter !== 'All' && a.type !== typeFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchesName = (a.name || '').toLowerCase().includes(q);
                const matchesDesc = (a.description || '').toLowerCase().includes(q);
                const matchesTpl = (a.templateName || '').toLowerCase().includes(q);
                const matchesType = (a.type || '').toLowerCase().includes(q);
                if (!matchesName && !matchesDesc && !matchesTpl && !matchesType) return false;
            }
            return true;
        });
    }, [automations, statusFilter, typeFilter, searchQuery]);

    const totalPages = Math.max(1, Math.ceil(filteredAutomations.length / pageSize));
    const paginated = filteredAutomations.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    // Quick Trigger Demo Simulation
    const handleSimulateExternalTrigger = (eventCode, label) => {
        setIsTriggerMenuOpen(false);
        const results = triggerEvent(eventCode, {
            eventId: `evt-${Date.now()}`,
            timestamp: new Date().toISOString()
        });

        setSimulatedFeedback({
            label,
            eventCode,
            count: results.length
        });

        setTimeout(() => setSimulatedFeedback(null), 4000);
    };

    const formatTriggerTypeLabel = (value) => {
        const map = {
            EVENT_RELATIVE: 'Event Based',
            SCHEDULE_ANNUAL: 'Annual Schedule',
            SCHEDULE_ONCE: 'One-Time Schedule',
            EXTERNAL_EVENT: 'External Webhook',
            SCHEDULE_RECURRING: 'Recurring Schedule',
        };
        if (!value) return 'Event Based';
        if (map[value]) return map[value];
        return String(value)
            .toLowerCase()
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (ch) => ch.toUpperCase());
    };

    const formatPresetLabel = (value) => {
        const map = {
            birthday: 'Birthday',
            appointment_reminder: 'Appointment',
            appointment_reschedule: 'Reschedule',
            payment_reminder: 'Payment',
            festival: 'Festival',
            renewal: 'Renewal',
            custom: 'Custom',
        };
        if (!value) return 'Custom';
        if (map[value]) return map[value];
        return String(value)
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (ch) => ch.toUpperCase());
    };

    return (
        <div className="w-full max-w-full min-w-0 overflow-x-hidden min-h-screen bg-[#111318] text-white p-3.5 sm:p-6 lg:p-8 pb-28 sm:pb-8 space-y-4 sm:space-y-6">
            {/* Quiet Hours & Visual Pabbly-Style Workflow Canvas (WA-3 / WA-6) */}
            <div className="bg-[#16181D] border border-[#2D333B] rounded-2xl p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                        <h2 className="text-xs font-black uppercase tracking-wider sm:tracking-widest text-white flex items-center gap-2 leading-snug">
                            <Sparkles className="w-4 h-4 text-[#0085F5] sm:text-[#8B5CF6] shrink-0" />
                            <span>
                                Visual Flow Builder &amp; Quiet Hours
                                <span className="hidden sm:inline"> (WA-3 / WA-6)</span>
                            </span>
                        </h2>
                        <p className="hidden sm:block text-[11px] text-slate-400 mt-0.5">
                            Reorder or add Trigger → Branching Condition → Template → HTTP Webhook nodes. Quiet Hours (9 PM–9 AM) defer non-urgent marketing sends.
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:flex-wrap w-full sm:w-auto">
                        <label className="w-full sm:w-auto min-h-[40px] sm:min-h-0 inline-flex items-center justify-between sm:justify-start gap-2 px-3 py-2 sm:py-1.5 rounded-xl bg-[#111318] border border-[#2D333B] text-xs font-bold text-slate-200 cursor-pointer">
                            <span className="inline-flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={quietHoursEnabled}
                                    onChange={(e) => setQuietHoursEnabled(e.target.checked)}
                                    className="accent-[#0085F5] sm:accent-[#8B5CF6] w-4 h-4 sm:w-3.5 sm:h-3.5"
                                />
                                <span>Quiet Hours (9 PM–9 AM)</span>
                            </span>
                            <span className={`sm:hidden text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                quietHoursEnabled ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-200 text-[#486581]'
                            }`}>
                                {quietHoursEnabled ? 'On' : 'Off'}
                            </span>
                        </label>
                        <button
                            type="button"
                            onClick={() => setFlowNodes((prev) => [
                                ...prev,
                                { id: `n-${Date.now()}`, kind: 'Webhook', title: 'Custom HTTP Step', detail: 'POST JSON payload to external endpoint' }
                            ])}
                            className="w-full sm:w-auto min-h-[40px] sm:min-h-0 inline-flex items-center justify-center px-3.5 py-2 sm:px-3 sm:py-1.5 rounded-xl bg-[#0085F5] hover:bg-[#0072D6] sm:bg-[#8B5CF6]/20 sm:hover:bg-[#8B5CF6]/30 border border-[#0085F5] sm:border-[#8B5CF6]/40 text-xs font-bold text-white sm:text-[#5B21B6] shadow-sm sm:shadow-none transition-colors whitespace-nowrap"
                        >
                            + Add Webhook / Step
                        </button>
                    </div>
                </div>
                <div className="sm:hidden flex items-center justify-between text-[11px] pt-0.5">
                    <span className="font-semibold text-[#486581]">Workflow Steps ({flowNodes.length})</span>
                    <span className="font-semibold text-[#0085F5]">Swipe →</span>
                </div>
                <div className="flex items-stretch gap-2 overflow-x-auto overscroll-x-contain pb-1.5 sm:pb-1 snap-x snap-mandatory touch-pan-x" style={{ WebkitOverflowScrolling: 'touch' }}>
                    {flowNodes.map((node, idx) => (
                        <div key={node.id} className="flex items-center gap-2 shrink-0 snap-start">
                            <div className="w-[216px] sm:w-56 min-h-[78px] sm:min-h-0 bg-[#111318] border border-[#2D333B] rounded-xl p-3 space-y-1 flex flex-col justify-center">
                                <span className="text-[10px] font-black uppercase tracking-wider text-[#0085F5] sm:text-[#8B5CF6]">{node.kind}</span>
                                <p className="text-xs font-bold text-white truncate">{node.title}</p>
                                <p className="text-[11px] text-[#486581] sm:text-slate-400 truncate">{node.detail}</p>
                            </div>
                            {idx < flowNodes.length - 1 && (
                                <ArrowUpRight className="w-4 h-4 text-slate-500 rotate-45 shrink-0" />
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Top Navigation & Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-[#2D333B] pb-4 sm:pb-6">
                <div className="min-w-0">
                    <div className="hidden sm:flex items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/30 flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3" />
                            Core Engine
                        </span>
                    </div>
                    <div className="flex items-start sm:items-center gap-2.5">
                        <div className="w-9 h-9 sm:w-auto sm:h-auto rounded-xl sm:rounded-none bg-[#0085F5]/10 sm:bg-transparent border border-[#0085F5]/20 sm:border-0 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                            <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-[#0085F5] sm:text-[#8B5CF6]" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-tight">
                                Omnichannel Automation &amp; Trigger Engine
                            </h1>
                            <p className="sm:hidden text-xs text-[#486581] mt-1 leading-relaxed">
                                Automate reminders, follow-ups, and webhook workflows.
                            </p>
                        </div>
                    </div>
                    <p className="hidden sm:block text-xs text-slate-400 mt-1 max-w-2xl">
                        Universal event-driven and recurring workflow engine. Powers automated Birthday wishes, Appointment reminders, Payment Due notices, Renewal alerts, and Custom Reminders with webhook actions.
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
                    {/* Simulated Webhook Trigger Dropdown */}
                    <div className="relative w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={() => setIsTriggerMenuOpen(!isTriggerMenuOpen)}
                            className="w-full sm:w-auto min-h-[42px] sm:min-h-0 justify-center whitespace-nowrap inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2.5 rounded-xl bg-[#1C1F26] border border-[#2D333B] hover:border-slate-500 text-xs font-bold sm:font-semibold text-slate-300 hover:text-white transition-all shadow-sm"
                        >
                            <Radio className="w-3.5 h-3.5 text-blue-500 sm:text-blue-400 animate-pulse shrink-0" />
                            <span>
                                Simulate <span className="hidden sm:inline">External </span>Trigger
                            </span>
                        </button>

                        {isTriggerMenuOpen && (
                            <div
                                className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-60 max-w-[calc(100vw-28px)] sm:w-64 border border-slate-200 rounded-xl shadow-2xl p-2 z-50 text-xs space-y-1"
                                style={{ backgroundColor: '#ffffff', background: '#ffffff' }}
                            >
                                <p className="px-2.5 py-1 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                    Simulate Webhook Event:
                                </p>
                                <button
                                    type="button"
                                    onClick={() => handleSimulateExternalTrigger('crm.appointment_rescheduled', 'Appointment Rescheduled')}
                                    className="w-full min-h-[38px] sm:min-h-0 text-left px-2.5 py-2 sm:py-1.5 rounded-lg hover:bg-[#1C1F26] text-slate-300 hover:text-white transition-colors"
                                >
                                    Appointment Rescheduled
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSimulateExternalTrigger('crm.appointment_cancelled', 'Appointment Cancelled')}
                                    className="w-full min-h-[38px] sm:min-h-0 text-left px-2.5 py-2 sm:py-1.5 rounded-lg hover:bg-[#1C1F26] text-slate-300 hover:text-white transition-colors"
                                >
                                    Appointment Cancelled
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSimulateExternalTrigger('crm.payment_received', 'Payment Received')}
                                    className="w-full min-h-[38px] sm:min-h-0 text-left px-2.5 py-2 sm:py-1.5 rounded-lg hover:bg-[#1C1F26] text-slate-300 hover:text-white transition-colors"
                                >
                                    Invoice Payment Received
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Create Automation CTA */}
                    <button
                        type="button"
                        onClick={() => openBuilder()}
                        className="w-full sm:w-auto min-h-[42px] sm:min-h-0 justify-center whitespace-nowrap inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-xs font-bold text-white transition-all shadow-lg shadow-[#8B5CF6]/20 active:scale-95"
                    >
                        <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
                        <span>Create Automation</span>
                    </button>
                </div>
            </div>

            {/* Simulated Trigger Feedback Toast */}
            {simulatedFeedback && (
                <div className="p-3.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-xs text-blue-800 sm:text-blue-300 flex flex-wrap items-center justify-between gap-2 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="w-4 h-4 text-blue-600 sm:text-blue-400 shrink-0" />
                        <span>
                            Simulated trigger <strong>{simulatedFeedback.label}</strong> executed! Generated <strong>{simulatedFeedback.count}</strong> execution telemetry logs.
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setActiveTab('history')}
                        className="text-xs underline font-semibold text-blue-700 sm:text-blue-200 hover:text-white shrink-0"
                    >
                        View in Execution History &rarr;
                    </button>
                </div>
            )}

            {/* Aggregated Metric Cards (6 Primary Telemetry Counters) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
                <div className="p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-h-[68px] sm:min-h-0 flex flex-col justify-between min-w-0">
                    <span className="text-[10px] text-slate-400 uppercase font-bold sm:font-semibold truncate">Total Automations</span>
                    <p className="text-xl font-bold text-white mt-1 leading-none">{stats.totalAutomations}</p>
                    <span className="hidden sm:inline text-[10px] text-slate-500 mt-1">Configured rules</span>
                </div>
                <div className="p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-h-[68px] sm:min-h-0 flex flex-col justify-between min-w-0">
                    <span className="text-[10px] text-emerald-600 sm:text-emerald-400 uppercase font-bold sm:font-semibold flex items-center gap-1 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 sm:bg-emerald-400 shrink-0"></span> Active
                    </span>
                    <p className="text-xl font-bold text-emerald-600 sm:text-emerald-400 mt-1 leading-none">{stats.activeAutomations}</p>
                    <span className="hidden sm:inline text-[10px] text-slate-500 mt-1">Listening to events</span>
                </div>
                <div className="p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-h-[68px] sm:min-h-0 flex flex-col justify-between min-w-0">
                    <span className="text-[10px] text-amber-600 sm:text-amber-400 uppercase font-bold sm:font-semibold truncate">Paused</span>
                    <p className="text-xl font-bold text-amber-600 sm:text-amber-400 mt-1 leading-none">{stats.pausedAutomations}</p>
                    <span className="hidden sm:inline text-[10px] text-slate-500 mt-1">Inactive</span>
                </div>
                <div className="p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-h-[68px] sm:min-h-0 flex flex-col justify-between min-w-0">
                    <span className="text-[10px] text-purple-600 sm:text-purple-400 uppercase font-bold sm:font-semibold flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 shrink-0" /> Scheduled
                    </span>
                    <p className="text-xl font-bold text-purple-600 sm:text-purple-400 mt-1 leading-none">{stats.scheduledExecutions}</p>
                    <span className="hidden sm:inline text-[10px] text-slate-500 mt-1">Recurring queues</span>
                </div>
                <div className="p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-h-[68px] sm:min-h-0 flex flex-col justify-between min-w-0">
                    <span className="text-[10px] text-emerald-600 sm:text-[#25D366] uppercase font-bold sm:font-semibold flex items-center gap-1 truncate">
                        <CheckCircle2 className="w-3 h-3 shrink-0" /> Successful Runs
                    </span>
                    <p className="text-xl font-bold text-emerald-600 sm:text-[#25D366] mt-1 leading-none">{stats.successfulExecutions}</p>
                    <span className="hidden sm:inline text-[10px] text-slate-500 mt-1">Dispatched logs</span>
                </div>
                <div className="p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-h-[68px] sm:min-h-0 flex flex-col justify-between min-w-0">
                    <span className="text-[10px] text-rose-600 sm:text-rose-400 uppercase font-bold sm:font-semibold truncate">Failed Runs</span>
                    <p className="text-xl font-bold text-rose-600 sm:text-rose-400 mt-1 leading-none">{stats.failedExecutions}</p>
                    <span className="hidden sm:inline text-[10px] text-slate-500 mt-1">Flagged errors</span>
                </div>
            </div>

            {/* Tab Navigation: Rules vs Birthday vs Festival vs Execution History */}
            <div className="flex border-b border-[#2D333B] overflow-x-auto overscroll-x-contain touch-pan-x" style={{ WebkitOverflowScrolling: 'touch' }}>
                <button
                    type="button"
                    onClick={() => setActiveTab('rules')}
                    className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap shrink-0 ${
                        activeTab === 'rules' || activeTab === 'automations'
                            ? 'border-[#8B5CF6] text-white bg-[#16181D]/40'
                            : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <Zap className="w-4 h-4 text-[#8B5CF6] shrink-0" />
                    Workflow Rules ({automations.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('birthday')}
                    className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap shrink-0 ${
                        activeTab === 'birthday'
                            ? 'border-[#EC4899] text-white bg-[#16181D]/40'
                            : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <Cake className="w-4 h-4 text-[#EC4899] shrink-0" />
                    Birthday Recipe
                    <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#EC4899]/15 text-[#EC4899] border border-[#EC4899]/30">
                        Annual
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('appointments')}
                    className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap shrink-0 ${
                        activeTab === 'appointments'
                            ? 'border-indigo-400 text-white bg-[#16181D]/40'
                            : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <CalendarClock className="w-4 h-4 text-indigo-400 shrink-0" />
                    Appointment Recipe
                    <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                        24h &amp; 2h
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('payments')}
                    className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap shrink-0 ${
                        activeTab === 'payments'
                            ? 'border-emerald-400 text-white bg-[#16181D]/40'
                            : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <DollarSign className="w-4 h-4 text-emerald-400 shrink-0" />
                    Fee Due Recipe
                    <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        Invoices
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('festival')}
                    className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap shrink-0 ${
                        activeTab === 'festival' || activeTab === 'custom'
                            ? 'border-[#F59E0B] text-white bg-[#16181D]/40'
                            : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <Flame className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    Custom &amp; Renewal Reminders
                    <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30">
                        Festivals Merged
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className={`min-h-[40px] sm:min-h-0 flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap shrink-0 ${
                        activeTab === 'history'
                            ? 'border-cyan-400 text-white bg-[#16181D]/40'
                            : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <History className="w-4 h-4 text-cyan-400 shrink-0" />
                    Execution History &amp; Audit Logs
                </button>
            </div>

            {/* TAB 1: COMMON AUTOMATION RULES */}
            {(activeTab === 'rules' || activeTab === 'automations') && (
                <div className="space-y-3.5 sm:space-y-4">
                    {/* Search & Filter Controls */}
                    <div className="relative z-20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 bg-[#16181D] p-3.5 sm:p-4 rounded-2xl border border-[#2D333B] w-full min-w-0">
                        <div className="relative flex-1 min-w-0 w-full sm:max-w-md">
                            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search automations by name, template, or category..."
                                className="w-full min-h-[42px] sm:min-h-0 bg-[#111318] border border-[#2D333B] focus:border-[#8B5CF6] rounded-xl pl-10 pr-4 py-2 text-[13px] sm:text-xs text-white placeholder-slate-500 outline-none"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                                <span className="hidden sm:inline text-xs text-slate-400 shrink-0">Status:</span>
                                <select
                                    aria-label="Filter automations by status"
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full sm:w-auto max-w-full min-w-0 min-h-[42px] sm:min-h-0 bg-[#111318] border border-[#2D333B] text-slate-300 text-xs rounded-xl px-3 py-2 outline-none focus:border-[#8B5CF6]"
                                >
                                    <option value="All">All Statuses</option>
                                    <option value="Active">Active</option>
                                    <option value="Paused">Paused</option>
                                    <option value="Draft">Draft</option>
                                    <option value="Disabled">Disabled</option>
                                </select>
                            </div>

                            <div ref={presetMenuRef} className="relative flex items-center gap-1.5 min-w-0">
                                <span className="hidden sm:inline text-xs text-slate-400 shrink-0">Preset:</span>
                                <button
                                    type="button"
                                    onClick={() => setIsPresetMenuOpen(prev => !prev)}
                                    aria-label="Filter automations by preset"
                                    aria-haspopup="listbox"
                                    aria-expanded={isPresetMenuOpen}
                                    className="w-full sm:w-auto max-w-full min-w-0 min-h-[42px] sm:min-h-0 sm:max-w-[160px] bg-[#111318] border border-[#2D333B] text-slate-300 text-xs rounded-xl px-3 py-2 outline-none focus:border-[#8B5CF6] flex items-center justify-between gap-2"
                                >
                                    <span className="truncate">{selectedPresetLabel}</span>
                                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${isPresetMenuOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isPresetMenuOpen && (
                                    <div
                                        role="listbox"
                                        className="absolute right-0 top-full mt-1.5 w-56 max-w-[calc(100vw-2rem)] border border-slate-200 rounded-xl shadow-2xl p-1.5 z-50 text-xs space-y-0.5"
                                        style={{ backgroundColor: '#ffffff', background: '#ffffff' }}
                                    >
                                        {presetOptions.map((opt) => (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                role="option"
                                                aria-selected={typeFilter === opt.value}
                                                onClick={() => {
                                                    setTypeFilter(opt.value);
                                                    setIsPresetMenuOpen(false);
                                                }}
                                                className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors ${
                                                    typeFilter === opt.value
                                                        ? 'bg-blue-600 text-white font-semibold'
                                                        : 'text-slate-700 hover:bg-slate-100'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Mobile Independent Glassmorphism Automation Rule Cards (< md) */}
                    <div className="md:hidden w-full min-w-0">
                        {paginated.length === 0 ? (
                            <div className="glass-card rounded-2xl p-6 text-center space-y-3 ring-1 ring-white/75">
                                <div className="w-11 h-11 rounded-2xl bg-white/80 border border-sky-200/80 flex items-center justify-center mx-auto text-[#486581]">
                                    <Zap className="w-5 h-5" />
                                </div>
                                <div className="text-sm font-bold text-[#102536]">No automation rules found</div>
                                <div className="text-xs text-[#486581]">
                                    No trigger rules match your current filters.
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setStatusFilter('All');
                                        setTypeFilter('All');
                                    }}
                                    className="px-4 py-2 rounded-xl bg-[#0085F5] text-xs font-bold text-white shadow-sm"
                                >
                                    Clear Filters
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {paginated.map(auto => {
                                    const {
                                        id,
                                        name,
                                        type,
                                        triggerType,
                                        status,
                                        stats = { totalRuns: 0, success: 0, failed: 0, skipped: 0 }
                                    } = auto;

                                    return (
                                        <div
                                            key={id}
                                            className="glass-card rounded-2xl p-3 flex flex-col gap-2 min-w-0 ring-1 ring-white/75"
                                        >
                                            {/* Top Row: Rule Name (left) & Status Badge (right) */}
                                            <div className="flex items-start justify-between gap-2 min-w-0">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetailsModal(auto)}
                                                    className="text-left text-[13.5px] font-bold leading-snug text-[#102536] hover:text-[#0085F5] transition-colors break-words min-w-0 flex-1"
                                                >
                                                    {name}
                                                </button>
                                                <span className={`inline-flex items-center justify-center gap-1.5 h-[24px] px-2.5 rounded-full text-[11px] leading-none font-bold border whitespace-nowrap shrink-0 ${
                                                    status === 'Active'
                                                        ? 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30'
                                                        : status === 'Paused'
                                                            ? 'bg-amber-500/12 text-amber-700 border-amber-500/30'
                                                            : status === 'Draft'
                                                                ? 'bg-slate-500/12 text-slate-700 border-slate-500/25'
                                                                : 'bg-rose-500/12 text-rose-700 border-rose-500/30'
                                                }`}>
                                                    {status === 'Active' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />}
                                                    {status}
                                                </span>
                                            </div>

                                            {/* Preset Badge Row */}
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="inline-flex items-center justify-center h-[22px] px-2.5 rounded-md text-[10.5px] leading-none font-bold bg-[#0085F5]/10 text-[#0072D6] border border-[#0085F5]/25 whitespace-nowrap shrink-0">
                                                    {formatPresetLabel(type)}
                                                </span>
                                            </div>

                                            {/* Organized Trigger & Audience Grid */}
                                            <div className="grid grid-cols-2 gap-2 pt-0.5 text-[11.5px] min-w-0">
                                                <div className="min-w-0">
                                                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#627D98] block leading-tight">
                                                        Trigger
                                                    </span>
                                                    <span className="font-semibold text-[#182B36] truncate block mt-0.5 leading-snug">
                                                        {formatTriggerTypeLabel(triggerType)}
                                                    </span>
                                                </div>
                                                <div className="min-w-0">
                                                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#627D98] block leading-tight">
                                                        Audience
                                                    </span>
                                                    <span className="font-semibold text-[#182B36] truncate block mt-0.5 leading-snug">
                                                        {auto.audienceConfig?.group || 'All Contacts'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Bottom Row: Telemetry Summary & Uniform Action Buttons */}
                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-0.5 border-t border-sky-900/10 min-w-0">
                                                <span className="text-[11px] font-semibold text-[#486581] tabular-nums truncate min-w-0">
                                                    {stats.success} sent · {stats.failed} failed
                                                </span>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => openTestModal(auto)}
                                                        title="Run Test Simulation"
                                                        aria-label={`Run test for ${name}`}
                                                        className="w-8 h-8 rounded-lg bg-[#0085F5]/12 border border-[#0085F5]/30 text-[#0085F5] hover:bg-[#0085F5]/20 transition-colors inline-flex items-center justify-center shrink-0"
                                                    >
                                                        <Play className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openDetailsModal(auto)}
                                                        title="View Rule Details"
                                                        aria-label={`View details for ${name}`}
                                                        className="w-8 h-8 rounded-lg bg-white/85 border border-sky-200/80 text-[#334E68] hover:text-[#0085F5] hover:border-[#0085F5] transition-colors inline-flex items-center justify-center shrink-0"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStatus(id)}
                                                        title={status === 'Active' ? 'Pause Automation' : 'Resume Automation'}
                                                        aria-label={status === 'Active' ? `Pause ${name}` : `Resume ${name}`}
                                                        className="w-8 h-8 rounded-lg bg-white/85 border border-sky-200/80 hover:border-sky-300 transition-colors inline-flex items-center justify-center shrink-0"
                                                    >
                                                        {status === 'Active' ? (
                                                            <Pause className="w-3.5 h-3.5 text-amber-600" />
                                                        ) : (
                                                            <Play className="w-3.5 h-3.5 text-emerald-600" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => duplicateAutomation(id)}
                                                        title="Duplicate Automation"
                                                        aria-label={`Duplicate ${name}`}
                                                        className="w-8 h-8 rounded-lg bg-white/85 border border-sky-200/80 text-[#486581] hover:text-[#102536] transition-colors inline-flex items-center justify-center shrink-0"
                                                    >
                                                        <Copy className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openDeleteModal(auto)}
                                                        title="Delete Automation"
                                                        aria-label={`Delete ${name}`}
                                                        className="w-8 h-8 rounded-lg bg-white/85 border border-rose-200/80 text-rose-600 hover:bg-rose-50 transition-colors inline-flex items-center justify-center shrink-0"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Compact Mobile Pagination */}
                        {filteredAutomations.length > 0 && (
                            <div className="glass-card rounded-2xl px-3 py-2.5 mt-3 flex items-center justify-between gap-2 text-xs font-bold text-[#486581] ring-1 ring-white/75">
                                <span className="whitespace-nowrap">
                                    {filteredAutomations.length} {filteredAutomations.length === 1 ? 'rule' : 'rules'}
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                        disabled={currentPage === 1}
                                        aria-label="Previous page"
                                        className="w-7 h-7 rounded-lg glass-pill text-[#182B36] disabled:opacity-30 inline-flex items-center justify-center"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <span className="tabular-nums text-[#102536] whitespace-nowrap">
                                        {currentPage} / {totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                        disabled={currentPage === totalPages}
                                        aria-label="Next page"
                                        className="w-7 h-7 rounded-lg glass-pill text-[#182B36] disabled:opacity-30 inline-flex items-center justify-center"
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Automations Table (Desktop & Tablet >= md) */}
                    <div className="hidden md:block bg-[#16181D] border border-[#2D333B] rounded-2xl overflow-hidden shadow-xl">
                        <div className="overflow-x-auto overscroll-x-contain">
                            <table className="w-full min-w-[780px] text-left text-xs">
                                <thead className="bg-[#111318] text-slate-400 border-b border-[#2D333B] text-[11px]">
                                    <tr>
                                        <th className="py-3.5 px-4 font-semibold">Automation Rule</th>
                                        <th className="py-3.5 px-4 font-semibold">Trigger Configuration</th>
                                        <th className="py-3.5 px-4 font-semibold">Selected Template</th>
                                        <th className="py-3.5 px-4 font-semibold">Schedule &amp; Next Run</th>
                                        <th className="py-3.5 px-4 font-semibold">Status</th>
                                        <th className="py-3.5 px-4 font-semibold">Telemetry Runs</th>
                                        <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#2D333B]/50">
                                    {paginated.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-14 text-center text-slate-500">
                                                <div className="max-w-sm mx-auto space-y-3">
                                                    <div className="w-12 h-12 rounded-2xl bg-[#1C1F26] border border-[#2D333B] flex items-center justify-center mx-auto text-slate-500">
                                                        <Zap className="w-6 h-6" />
                                                    </div>
                                                    <p className="text-sm font-semibold text-white">No automation rules found</p>
                                                    <p className="text-xs text-slate-400">
                                                        No trigger rules match your filter criteria. Clear filters or pick a prebuilt automation preset.
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSearchQuery('');
                                                            setStatusFilter('All');
                                                            setTypeFilter('All');
                                                        }}
                                                        className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-xs font-semibold text-white"
                                                    >
                                                        Clear Filters
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        paginated.map(auto => {
                                            const {
                                                id,
                                                name,
                                                description,
                                                type,
                                                triggerType,
                                                templateName,
                                                templateCategory,
                                                schedule = {},
                                                status,
                                                stats = { totalRuns: 0, success: 0, failed: 0, skipped: 0 }
                                            } = auto;

                                            return (
                                                <tr key={id} className="hover:bg-[#1C1F26]/40 transition-colors">
                                                    <td className="py-3.5 px-4 max-w-xs">
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-2">
                                                                <span 
                                                                    onClick={() => openDetailsModal(auto)}
                                                                    className="font-bold text-white text-xs hover:text-[#8B5CF6] transition-colors cursor-pointer"
                                                                >
                                                                    {name}
                                                                </span>
                                                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/30">
                                                                    {type}
                                                                </span>
                                                            </div>
                                                            {description && (
                                                                <p className="text-[11px] text-slate-400 line-clamp-1">{description}</p>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-4 whitespace-nowrap">
                                                        <div className="space-y-0.5">
                                                            <span className="font-medium text-slate-200 block text-xs">
                                                                {triggerType}
                                                            </span>
                                                            <span className="text-[10px] text-slate-500 font-mono">
                                                                {auto.audienceConfig?.group || 'All Contacts'}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-4 whitespace-nowrap">
                                                        <div className="space-y-0.5">
                                                            <span className="font-medium text-white block text-xs">{templateName}</span>
                                                            <span className="text-[10px] text-slate-500 uppercase font-semibold">{templateCategory}</span>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-4 whitespace-nowrap text-[11px]">
                                                        <div className="space-y-0.5">
                                                            <span className="text-purple-300 font-medium flex items-center gap-1">
                                                                <Clock className="w-3 h-3" />
                                                                {schedule.frequency || 'Event-driven'}
                                                            </span>
                                                            <span className="text-slate-500 font-mono text-[10px] block">
                                                                Next: {schedule.nextExecutionAt || 'On Trigger'}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-4 whitespace-nowrap">
                                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                                                            status === 'Active'
                                                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                                                : status === 'Paused'
                                                                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                                                    : status === 'Draft'
                                                                        ? 'bg-slate-700 text-slate-300 border-slate-600'
                                                                        : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                                        }`}>
                                                            {status === 'Active' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>}
                                                            {status}
                                                        </span>
                                                    </td>

                                                    <td className="py-3.5 px-4 whitespace-nowrap text-[11px]">
                                                        <div className="space-y-0.5">
                                                            <span className="font-semibold text-white block">
                                                                {stats.success} sent &bull; {stats.failed} failed
                                                            </span>
                                                            {stats.skipped > 0 && (
                                                                <span className="text-amber-400 text-[10px]">
                                                                    {stats.skipped} duplicates skipped
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            {/* Run Test */}
                                                            <button
                                                                type="button"
                                                                onClick={() => openTestModal(auto)}
                                                                title="Run Test Simulation"
                                                                className="p-1.5 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 text-[#8B5CF6] hover:bg-[#8B5CF6]/30 transition-colors"
                                                            >
                                                                <Play className="w-3.5 h-3.5" />
                                                            </button>

                                                            {/* View Details */}
                                                            <button
                                                                type="button"
                                                                onClick={() => openDetailsModal(auto)}
                                                                title="View Rule Details"
                                                                className="p-1.5 rounded-lg bg-[#1C1F26] border border-[#2D333B] hover:border-slate-500 text-slate-300 hover:text-white transition-colors"
                                                            >
                                                                <Eye className="w-3.5 h-3.5" />
                                                            </button>

                                                            {/* Pause / Resume */}
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleStatus(id)}
                                                                title={status === 'Active' ? 'Pause Automation' : 'Resume Automation'}
                                                                className="p-1.5 rounded-lg bg-[#1C1F26] border border-[#2D333B] hover:border-slate-500 text-slate-300 hover:text-white transition-colors"
                                                            >
                                                                {status === 'Active' ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
                                                            </button>

                                                            {/* Duplicate */}
                                                            <button
                                                                type="button"
                                                                onClick={() => duplicateAutomation(id)}
                                                                title="Duplicate Automation"
                                                                className="p-1.5 rounded-lg bg-[#1C1F26] border border-[#2D333B] hover:border-slate-500 text-slate-400 hover:text-white transition-colors"
                                                            >
                                                                <Copy className="w-3.5 h-3.5" />
                                                            </button>

                                                            {/* Delete */}
                                                            <button
                                                                type="button"
                                                                onClick={() => openDeleteModal(auto)}
                                                                title="Delete Automation"
                                                                className="p-1.5 rounded-lg bg-[#1C1F26] border border-[#2D333B] hover:border-rose-500/50 text-slate-400 hover:text-rose-400 transition-colors"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {filteredAutomations.length > 0 && (
                            <div className="px-3.5 py-3 sm:px-6 sm:py-4 border-t border-[#2D333B] bg-[#111318] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                                <div>
                                    Showing <strong>{Math.min(filteredAutomations.length, (currentPage - 1) * pageSize + 1)}</strong> to{' '}
                                    <strong>{Math.min(filteredAutomations.length, currentPage * pageSize)}</strong> of{' '}
                                    <strong>{filteredAutomations.length}</strong> rules
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                        disabled={currentPage === 1}
                                        className={`min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center p-1.5 rounded-lg border border-[#2D333B] ${currentPage === 1 ? 'text-slate-600 bg-[#16181D]' : 'text-slate-300 bg-[#1C1F26]'}`}
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <span className="font-semibold text-white px-2">Page {currentPage} of {totalPages}</span>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                        disabled={currentPage === totalPages}
                                        className={`min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center p-1.5 rounded-lg border border-[#2D333B] ${currentPage === totalPages ? 'text-slate-600 bg-[#16181D]' : 'text-slate-300 bg-[#1C1F26]'}`}
                                    >
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 2: BIRTHDAY AUTOMATION */}
            {activeTab === 'birthday' && (
                <BirthdayAutomationSection />
            )}

            {/* TAB 3: FESTIVAL AUTOMATION */}
            {activeTab === 'festival' && (
                <FestivalAutomationSection />
            )}

            {/* TAB 4: APPOINTMENT AUTOMATION */}
            {activeTab === 'appointments' && (
                <AppointmentAutomationSection />
            )}

            {/* TAB 5: PAYMENT REMINDER AUTOMATION */}
            {activeTab === 'payments' && (
                <PaymentAutomationSection />
            )}

            {/* TAB 6: EXECUTION HISTORY */}
            {activeTab === 'history' && (
                <ExecutionHistoryTable />
            )}

            {/* Modals Mount */}
            <AutomationRuleBuilderModal />
            <AutomationTestRunModal />
            <AutomationDetailsModal />
            <AutomationDeleteModal />
            <ExecutionHistoryDetailModal />
        </div>
    );
};

export default AutomationsPage;
