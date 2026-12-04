import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    MessageSquare,
    Phone,
    UserCheck,
    CheckCircle2,
    Clock,
    Calendar,
    Edit3,
    X,
    Filter,
    Search,
    Zap,
    Target,
    Bot,
    ChevronRight,
    Users,
    Activity,
    Send,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import useAppStore from '../store/useStore';
import useWhatsAppStore from '../store/useWhatsAppStore';
import { resolveScopedCustomerId } from '../lib/crmUtils';
import { toast } from '../components/ui/Toast';
import '../styles/glassmorphismLanding.css';

const AgentDashboard = () => {
    const navigate = useNavigate();
    const {
        user,
        role,
        leads = [],
        contacts = [],
        updateCrmLead,
        assignCrmLead,
        selectedAccount,
    } = useAppStore();
    const { openOrCreateConversationForLead } = useWhatsAppStore();

    // Operational tab state: 'assigned' vs 'triage'
    const [activeTab, setActiveTab] = useState('assigned'); // 'assigned' | 'triage'
    const [searchTerm, setSearchTerm] = useState('');
    const [noteModalLead, setNoteModalLead] = useState(null);
    const [noteText, setNoteText] = useState('');

    // Active Agent Identity (strictly tenant + user scoped, fail closed)
    const currentAgentId = user?.id || '';
    const currentAgentName = user?.name || 'Agent';
    const scopedCustomerId = resolveScopedCustomerId(role, selectedAccount, 'All', user);

    // Filter leads strictly for this customer workspace (never fall back to global leads)
    const workspaceLeads = useMemo(() => {
        if (!scopedCustomerId || scopedCustomerId === '__unassigned__') return [];
        if (scopedCustomerId === 'All') return leads;
        return leads.filter((l) => l.customerId === scopedCustomerId);
    }, [leads, scopedCustomerId]);

    // Assigned leads (strictly assigned to THIS active agent only)
    const assignedLeads = useMemo(() => {
        if (!currentAgentId) return [];
        return workspaceLeads.filter((l) => {
            if (!l.assigned_to && !l.assigned_name) return false;
            if (l.assigned_to === currentAgentId) return true;
            if (currentAgentName && l.assigned_name && l.assigned_name.toLowerCase() === currentAgentName.toLowerCase()) return true;
            return false;
        });
    }, [workspaceLeads, currentAgentId, currentAgentName]);

    // Triage / Unassigned queue
    const triageLeads = useMemo(() => {
        return workspaceLeads.filter(
            (l) =>
                !l.assigned_to ||
                l.assigned_name === 'System Handled' ||
                l.assigned_name === 'Unassigned' ||
                l.stage === 'New'
        );
    }, [workspaceLeads]);

    // Stats calculations
    const followupsDueCount = assignedLeads.filter(
        (l) => l.stage === 'Follow-up' || l.next_followup_date
    ).length;
    const conversionsCount = assignedLeads.filter(
        (l) => l.stage === 'Converted'
    ).length;

    // Filtered lists based on search query
    const displayedAssigned = useMemo(() => {
        if (!searchTerm.trim()) return assignedLeads;
        const q = searchTerm.trim().toLowerCase();
        return assignedLeads.filter(
            (l) =>
                (l.name || '').toLowerCase().includes(q) ||
                (l.phone || '').toLowerCase().includes(q) ||
                (l.source || '').toLowerCase().includes(q)
        );
    }, [assignedLeads, searchTerm]);

    const displayedTriage = useMemo(() => {
        if (!searchTerm.trim()) return triageLeads;
        const q = searchTerm.trim().toLowerCase();
        return triageLeads.filter(
            (l) =>
                (l.name || '').toLowerCase().includes(q) ||
                (l.phone || '').toLowerCase().includes(q) ||
                (l.source || '').toLowerCase().includes(q)
        );
    }, [triageLeads, searchTerm]);

    // Handlers
    const handleSaveNote = () => {
        if (!noteText.trim()) return;
        if (noteModalLead) {
            updateCrmLead(noteModalLead.id, {
                internal_notes: noteText.trim(),
                last_note_at: new Date().toISOString(),
            });
            toast.success(`Operational note added for ${noteModalLead.name}`);
            setNoteModalLead(null);
            setNoteText('');
        }
    };

    const handleClaimLead = (leadId) => {
        assignCrmLead(leadId, currentAgentId);
        toast.success('Lead claimed and added to your portfolio!');
    };

    const handleQuickStageChange = (leadId, newStage) => {
        updateCrmLead(leadId, { stage: newStage });
        toast.success(`Lead stage updated to ${newStage}`);
    };

    const handleOpenChat = (lead) => {
        openOrCreateConversationForLead(lead);
        navigate(`/agent/inbox?lead=${lead.id}&phone=${encodeURIComponent(lead.phone || '')}`);
    };

    const kpiCards = [
        {
            title: 'Assigned Leads',
            value: assignedLeads.length,
            subtitle: 'Active portfolio in your queue',
            icon: Target,
            iconBg: 'bg-[#0085F5]/10',
            iconColor: 'text-[#0085F5]',
            borderColor: 'border-[#0085F5]/20',
        },
        {
            title: 'Follow-ups Needed',
            value: followupsDueCount,
            subtitle: 'Pending follow-up actions',
            icon: Clock,
            iconBg: 'bg-amber-500/10',
            iconColor: 'text-amber-600',
            borderColor: 'border-amber-500/20',
        },
        {
            title: 'Triage Queue',
            value: triageLeads.length,
            subtitle: 'New incoming leads waiting',
            icon: Users,
            iconBg: 'bg-purple-500/10',
            iconColor: 'text-purple-600',
            borderColor: 'border-purple-500/20',
        },
        {
            title: 'Converted Deals',
            value: conversionsCount,
            subtitle: 'Successfully closed leads',
            icon: CheckCircle2,
            iconBg: 'bg-emerald-500/10',
            iconColor: 'text-emerald-600',
            borderColor: 'border-emerald-500/20',
        },
    ];

    return (
        <div className="p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-6 max-w-[1600px] mx-auto pb-20 text-[#182B36] w-full min-w-0">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl glass-card border border-white/90 text-xs font-bold text-[#0085F5] shadow-sm">
                            <UserCheck size={13} className="shrink-0" />
                            <span>AGENT PORTAL</span>
                        </span>
                        <span className="px-3 py-1 rounded-xl bg-sky-100/70 border border-sky-200/80 text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#0072D6] shadow-sm break-words">
                            Operator: {currentAgentName}
                        </span>
                    </div>
                    <h1 className="text-[22px] sm:text-[28px] md:text-[30px] font-extrabold text-[#182B36] tracking-tight leading-tight break-words">
                        Agent Operations Dashboard
                    </h1>
                    <p className="text-xs sm:text-[13px] font-bold text-[#486581] uppercase tracking-wider mt-1.5 leading-relaxed">
                        Assigned Lead Handling • Customer Communication & Follow-up Triage
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 w-full md:w-auto shrink-0">
                    <Link
                        to="/agent/inbox"
                        className="glass-button-primary inline-flex items-center justify-center gap-2 min-h-[42px] w-full sm:w-auto px-4 sm:px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md text-white"
                    >
                        <MessageSquare size={15} className="shrink-0" />
                        <span>Open Shared Inbox</span>
                    </Link>
                    <Link
                        to="/agent/leads"
                        className="glass-card border border-white/90 hover:border-[#0085F5]/40 inline-flex items-center justify-center gap-2 min-h-[42px] w-full sm:w-auto px-4 sm:px-5 py-2.5 rounded-xl text-xs font-bold text-[#182B36] hover:text-[#0085F5] uppercase tracking-wider transition-all shadow-sm"
                    >
                        <span>All Leads</span>
                        <ChevronRight size={15} className="shrink-0" />
                    </Link>
                </div>
            </div>

            {/* KPI Cards — Equal-Height Compact Mobile + Approved Glassmorphism Surfaces */}
            <div className="grid grid-cols-2 lg:grid-cols-4 auto-rows-fr gap-3 sm:gap-4 items-stretch">
                {kpiCards.map((card, i) => (
                    <div
                        key={i}
                        className="h-full flex flex-col justify-between glass-card rounded-2xl sm:rounded-[20px] p-3.5 sm:p-5 border border-white/80 hover:border-sky-300 shadow-[0_4px_20px_rgba(35,115,185,0.06)] transition-all min-w-0 relative overflow-hidden group"
                    >
                        <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
                            <div
                                className={`h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl ${card.iconBg} ${card.iconColor} ${card.borderColor} border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-sm`}
                            >
                                <card.icon size={18} className="sm:w-[22px] sm:h-[22px]" />
                            </div>
                            <div className="text-[24px] sm:text-[30px] font-black text-[#182B36] tracking-tighter leading-none">
                                {card.value}
                            </div>
                        </div>
                        <div>
                            <h3 className="text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#334E68] mb-1 leading-snug">
                                {card.title}
                            </h3>
                            <p className="text-xs font-semibold text-[#486581] leading-relaxed">{card.subtitle}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Content Grid: Assigned Leads/Triage (8 cols) + AI & Quick Actions (4 cols) */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-8 glass-card rounded-[20px] border border-white/80 shadow-[0_4px_20px_rgba(35,115,185,0.06)] min-w-0 overflow-hidden flex flex-col">
                    {/* Header Bar: Tabs & Search */}
                    <div className="p-3.5 sm:p-5 border-b border-sky-100/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                        <div className="grid grid-cols-1 sm:inline-flex sm:flex-row w-full sm:w-auto max-w-full p-1 rounded-xl bg-sky-100/80 border border-white/90 shadow-inner gap-1">
                            <button
                                type="button"
                                onClick={() => setActiveTab('assigned')}
                                className={`w-full sm:w-auto px-3 sm:px-4 py-2 min-h-[38px] rounded-lg text-xs font-black transition-all flex items-center justify-center sm:justify-start gap-2 ${
                                    activeTab === 'assigned'
                                        ? 'bg-[#0085F5] text-white shadow-[0_4px_14px_rgba(0,133,245,0.35)]'
                                        : 'text-[#182B36] hover:text-[#0085F5] hover:bg-white/70'
                                }`}
                            >
                                <Target size={14} className={`shrink-0 ${activeTab === 'assigned' ? 'text-white' : 'text-[#0085F5]'}`} />
                                <span>Assigned Leads ({assignedLeads.length})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('triage')}
                                className={`w-full sm:w-auto px-3 sm:px-4 py-2 min-h-[38px] rounded-lg text-xs font-black transition-all flex items-center justify-center sm:justify-start gap-2 ${
                                    activeTab === 'triage'
                                        ? 'bg-[#0085F5] text-white shadow-[0_4px_14px_rgba(0,133,245,0.35)]'
                                        : 'text-[#182B36] hover:text-[#0085F5] hover:bg-white/70'
                                }`}
                            >
                                <Users size={14} className={`shrink-0 ${activeTab === 'triage' ? 'text-white' : 'text-[#0085F5]'}`} />
                                <span>Incoming Triage Queue ({triageLeads.length})</span>
                            </button>
                        </div>

                        <div className="relative w-full sm:w-64">
                            <Search
                                size={14}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#486581]"
                            />
                            <input
                                type="text"
                                placeholder="Search leads by name/phone..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full min-h-[38px] pl-9 pr-3 py-2 bg-white/90 border border-sky-200/80 rounded-xl text-xs font-bold text-[#182B36] focus:border-[#0085F5] outline-none transition-all placeholder:text-[#627D98] shadow-sm"
                            />
                        </div>
                    </div>

                    {/* Mobile Card View (< md) */}
                    <div className="md:hidden divide-y divide-sky-100/70">
                        {activeTab === 'assigned' ? (
                            displayedAssigned.length === 0 ? (
                                <div className="p-6 text-center text-sm font-semibold text-[#627D98]">
                                    No leads currently assigned in this workspace. Check the Triage Queue to claim leads!
                                </div>
                            ) : (
                                displayedAssigned.map((lead) => (
                                    <div key={lead.id} className="p-3.5 space-y-2.5 hover:bg-white/60 transition-colors">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-[#182B36] break-words">{lead.name}</p>
                                                <p className="text-xs font-mono font-semibold text-[#334E68] break-all">{lead.phone}</p>
                                            </div>
                                            <select
                                                aria-label={`Stage for ${lead.name}`}
                                                value={lead.stage || 'New'}
                                                onChange={(e) => handleQuickStageChange(lead.id, e.target.value)}
                                                className="min-h-[34px] text-[11px] font-bold bg-white/90 border border-sky-200 rounded-lg px-2.5 py-1 text-[#182B36] cursor-pointer outline-none focus:border-[#0085F5] shadow-sm shrink-0"
                                            >
                                                <option value="New">New</option>
                                                <option value="Follow-up">Follow-up</option>
                                                <option value="Qualified">Qualified</option>
                                                <option value="Converted">Converted</option>
                                            </select>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs font-semibold text-[#486581]">
                                            <span className="whitespace-nowrap">
                                                Follow-up:{' '}
                                                <strong className="text-[#182B36]">
                                                    {lead.next_followup_date
                                                        ? new Date(lead.next_followup_date).toLocaleDateString()
                                                        : 'Immediate'}
                                                </strong>
                                            </span>
                                            <span className="whitespace-nowrap">Source: <strong className="text-[#182B36]">{lead.source || 'WhatsApp'}</strong></span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenChat(lead)}
                                                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0085F5]/10 hover:bg-[#0085F5] text-[#0085F5] hover:text-white border border-[#0085F5]/20 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                                            >
                                                <MessageSquare size={14} className="shrink-0" />
                                                <span>Chat</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setNoteModalLead(lead);
                                                    setNoteText(lead.internal_notes || '');
                                                }}
                                                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#182B36] border border-sky-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                                            >
                                                <Edit3 size={14} className="shrink-0" />
                                                <span>Note</span>
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )
                        ) : displayedTriage.length === 0 ? (
                            <div className="p-6 text-center text-sm font-semibold text-[#627D98]">
                                Triage queue is clear! No unassigned leads waiting.
                            </div>
                        ) : (
                            displayedTriage.map((lead) => (
                                <div key={lead.id} className="p-3.5 space-y-2.5 hover:bg-white/60 transition-colors">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-[#182B36] break-words">{lead.name}</p>
                                            <p className="text-xs font-mono font-semibold text-[#334E68] break-all">{lead.phone}</p>
                                        </div>
                                        <span className="inline-block px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-700 border border-amber-500/25 shrink-0">
                                            {lead.stage || 'New'}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs font-semibold text-[#486581]">
                                        <span className="whitespace-nowrap">Source: <strong className="text-[#182B36]">{lead.source || 'WhatsApp'}</strong></span>
                                        <span className="whitespace-nowrap">Created: <strong className="text-[#182B36]">{lead.created_at ? new Date(lead.created_at).toLocaleDateString() : 'Today'}</strong></span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleClaimLead(lead.id)}
                                        className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0085F5] hover:bg-[#0072D6] text-white text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-sm"
                                    >
                                        <UserCheck size={14} />
                                        <span>Claim Lead</span>
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Desktop & Tablet Leads Table (>= md) */}
                    <div className="hidden md:block overflow-x-auto min-w-0 flex-1">
                        {activeTab === 'assigned' ? (
                            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[620px]">
                                <thead className="bg-[#EEF7FE]/80 border-b border-sky-100">
                                    <tr>
                                        {['Lead Contact', 'Stage', 'Follow-up Date', 'Source', 'Actions'].map((h) => (
                                            <th
                                                key={h}
                                                className="py-3 px-4 text-[10px] font-black text-[#486581] uppercase tracking-widest"
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-sky-100/50">
                                    {displayedAssigned.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-12 text-center text-sm font-semibold text-[#627D98]">
                                                No leads currently assigned in this workspace. Check the Triage Queue to claim leads!
                                            </td>
                                        </tr>
                                    ) : (
                                        displayedAssigned.map((lead) => (
                                            <tr
                                                key={lead.id}
                                                className="border-b border-sky-100/50 hover:bg-white/60 transition-colors"
                                            >
                                                <td className="py-3.5 px-4">
                                                    <div>
                                                        <p className="text-sm font-bold text-[#182B36]">{lead.name}</p>
                                                        <p className="text-xs font-mono font-semibold text-[#334E68]">{lead.phone}</p>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <select
                                                        value={lead.stage || 'New'}
                                                        onChange={(e) => handleQuickStageChange(lead.id, e.target.value)}
                                                        className="text-[11px] font-bold bg-white/90 border border-sky-200 rounded-lg px-2.5 py-1 text-[#182B36] cursor-pointer outline-none focus:border-[#0085F5] shadow-sm"
                                                    >
                                                        <option value="New">New</option>
                                                        <option value="Follow-up">Follow-up</option>
                                                        <option value="Qualified">Qualified</option>
                                                        <option value="Converted">Converted</option>
                                                    </select>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs font-semibold text-[#334E68]">
                                                    {lead.next_followup_date
                                                        ? new Date(lead.next_followup_date).toLocaleDateString()
                                                        : 'Immediate'}
                                                </td>
                                                <td className="py-3.5 px-4 text-xs font-bold text-[#486581]">
                                                    {lead.source || 'WhatsApp'}
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenChat(lead)}
                                                            className="px-3 py-1.5 rounded-lg bg-[#0085F5]/10 hover:bg-[#0085F5] text-[#0085F5] hover:text-white border border-[#0085F5]/20 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                                                            title="Open chat in shared inbox"
                                                        >
                                                            <MessageSquare size={13} />
                                                            <span>Chat</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setNoteModalLead(lead);
                                                                setNoteText(lead.internal_notes || '');
                                                            }}
                                                            className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#182B36] border border-sky-200 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                                                            title="Add operational note"
                                                        >
                                                            <Edit3 size={13} />
                                                            <span>Note</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        ) : (
                            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[620px]">
                                <thead className="bg-[#EEF7FE]/80 border-b border-sky-100">
                                    <tr>
                                        {['Lead Contact', 'Source', 'Created', 'Stage', 'Action'].map((h) => (
                                            <th
                                                key={h}
                                                className="py-3 px-4 text-[10px] font-black text-[#486581] uppercase tracking-widest"
                                            >
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-sky-100/50">
                                    {displayedTriage.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-12 text-center text-sm font-semibold text-[#627D98]">
                                                Triage queue is clear! No unassigned leads waiting.
                                            </td>
                                        </tr>
                                    ) : (
                                        displayedTriage.map((lead) => (
                                            <tr
                                                key={lead.id}
                                                className="border-b border-sky-100/50 hover:bg-white/60 transition-colors"
                                            >
                                                <td className="py-3.5 px-4">
                                                    <div>
                                                        <p className="text-sm font-bold text-[#182B36]">{lead.name}</p>
                                                        <p className="text-xs font-mono font-semibold text-[#334E68]">{lead.phone}</p>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs font-bold text-[#486581]">
                                                    {lead.source || 'WhatsApp'}
                                                </td>
                                                <td className="py-3.5 px-4 text-xs font-semibold text-[#334E68]">
                                                    {lead.created_at ? new Date(lead.created_at).toLocaleDateString() : 'Today'}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className="inline-block px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-700 border border-amber-500/25">
                                                        {lead.stage || 'New'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleClaimLead(lead.id)}
                                                        className="px-3.5 py-1.5 rounded-lg bg-[#0085F5] hover:bg-[#0072D6] text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ml-auto shadow-sm"
                                                    >
                                                        <UserCheck size={13} />
                                                        <span>Claim Lead</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>

                {/* Right Column: AI Sessions & Operator Tools */}
                <div className="xl:col-span-4 space-y-4 sm:space-y-6 min-w-0">
                    {/* Active AI Sessions Overview — Restored Approved Glassmorphism Surface */}
                    <div className="glass-card rounded-2xl sm:rounded-[20px] p-4 sm:p-5 border border-white/80 shadow-[0_4px_20px_rgba(35,115,185,0.06)] min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3.5 sm:mb-4">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center border border-purple-500/20 shadow-sm shrink-0">
                                    <Bot size={18} />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-sm sm:text-[15px] font-extrabold text-[#182B36] leading-tight">AI Auto-Reply Telemetry</h2>
                                    <p className="text-[11px] font-semibold text-[#627D98]">Real-time chatbot qualification</p>
                                </div>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 border border-emerald-500/25 text-[10px] font-black uppercase tracking-widest shrink-0">
                                Online
                            </span>
                        </div>

                        <div className="space-y-2.5 sm:space-y-3">
                            {[
                                {
                                    name: 'Priya Sharma',
                                    score: 94,
                                    status: 'Qualified',
                                    inquiry: 'Fee Due & Reminder Policy',
                                    time: '2m ago',
                                },
                                {
                                    name: 'Omar Farooq',
                                    score: 87,
                                    status: 'Engaged',
                                    inquiry: 'Appointment Scheduling',
                                    time: '5m ago',
                                },
                                {
                                    name: 'Fatima Al-Zahra',
                                    score: 91,
                                    status: 'Qualified',
                                    inquiry: 'External Software Sync',
                                    time: '12m ago',
                                },
                            ].map((session, idx) => (
                                <div key={idx} className="glass-card-subtle p-3 sm:p-3.5 rounded-xl border border-white/80 space-y-1.5 shadow-sm">
                                    <div className="flex flex-wrap justify-between items-center gap-1.5">
                                        <p className="text-xs font-bold text-[#182B36] break-words">{session.name}</p>
                                        <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                                            {session.status} • {session.score}%
                                        </span>
                                    </div>
                                    <p className="text-[11px] font-semibold text-[#334E68] break-words">{session.inquiry}</p>
                                    <div className="flex justify-between items-center gap-2 text-[10px] font-bold text-[#627D98] pt-0.5">
                                        <span>AI Confidence: {session.score}%</span>
                                        <span className="shrink-0">{session.time}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Quick Operator Shortcuts — Restored Glass Card Surface */}
                    <div className="glass-card rounded-2xl sm:rounded-[20px] p-4 sm:p-5 border border-white/80 shadow-[0_4px_20px_rgba(35,115,185,0.06)] min-w-0">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#486581] mb-3">
                            Operator Communication Shortcuts
                        </h3>
                        <div className="space-y-2">
                            <Link
                                to="/agent/inbox"
                                className="w-full min-h-[44px] flex items-center justify-between gap-2.5 p-3 sm:p-3.5 rounded-xl bg-white/80 hover:bg-white border border-white/90 hover:border-[#0085F5]/40 transition-all text-xs font-bold text-[#182B36] group shadow-sm"
                            >
                                <span className="flex items-center gap-2.5 min-w-0">
                                    <MessageSquare size={16} className="text-[#0085F5] shrink-0" />
                                    <span className="truncate">Launch Shared Inbox</span>
                                </span>
                                <ChevronRight size={14} className="text-[#627D98] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                            </Link>

                            <Link
                                to="/agent/contacts"
                                className="w-full min-h-[44px] flex items-center justify-between gap-2.5 p-3 sm:p-3.5 rounded-xl bg-white/80 hover:bg-white border border-white/90 hover:border-[#0085F5]/40 transition-all text-xs font-bold text-[#182B36] group shadow-sm"
                            >
                                <span className="flex items-center gap-2.5 min-w-0">
                                    <Users size={16} className="text-[#0085F5] shrink-0" />
                                    <span className="truncate">Workspace Contacts Directory</span>
                                </span>
                                <ChevronRight size={14} className="text-[#627D98] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                            </Link>

                            <Link
                                to="/agent/leads"
                                className="w-full min-h-[44px] flex items-center justify-between gap-2.5 p-3 sm:p-3.5 rounded-xl bg-white/80 hover:bg-white border border-white/90 hover:border-[#0085F5]/40 transition-all text-xs font-bold text-[#182B36] group shadow-sm"
                            >
                                <span className="flex items-center gap-2.5 min-w-0">
                                    <Target size={16} className="text-[#0085F5] shrink-0" />
                                    <span className="truncate">Full Leads Registry</span>
                                </span>
                                <ChevronRight size={14} className="text-[#627D98] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Agent Operational Note Modal */}
            {noteModalLead && createPortal(
                <AnimatePresence>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="glassmorphism-admin-root fixed inset-0 z-[9999] bg-[#0F2A4A]/20 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-hidden"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) setNoteModalLead(null);
                        }}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="glass-modal-dialog bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 md:p-8 max-w-lg w-full max-h-[90dvh] overflow-y-auto border border-sky-100 shadow-2xl space-y-5 text-[#182B36]"
                        >
                            <div className="flex items-center justify-between border-b border-sky-100 pb-4">
                                <div>
                                    <h3 className="text-lg font-black uppercase tracking-tight text-[#182B36]">
                                        Add Operational Note
                                    </h3>
                                    <p className="text-xs font-semibold text-[#0085F5] mt-0.5">
                                        Lead: {noteModalLead.name} ({noteModalLead.phone})
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setNoteModalLead(null)}
                                    className="p-1.5 rounded-lg text-[#627D98] hover:bg-sky-50"
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#486581] mb-2">
                                    Follow-up Notes & Discussion Summary
                                </label>
                                <textarea
                                    rows={4}
                                    value={noteText}
                                    onChange={(e) => setNoteText(e.target.value)}
                                    placeholder="Enter conversation details, client objections, or next steps..."
                                    className="w-full p-3.5 bg-sky-50/60 border border-sky-200 rounded-xl text-xs font-medium text-[#182B36] focus:border-[#0085F5] outline-none transition-all placeholder:text-[#627D98]"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setNoteModalLead(null)}
                                    className="px-4 py-2.5 rounded-xl border border-sky-200 text-xs font-bold text-[#486581] hover:bg-sky-50 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveNote}
                                    className="glass-button-primary px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm text-white"
                                >
                                    Save Note
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
};

export default AgentDashboard;
