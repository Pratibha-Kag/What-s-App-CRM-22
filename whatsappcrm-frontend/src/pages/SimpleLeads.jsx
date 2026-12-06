import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search,
    Filter,
    UserPlus,
    FileEdit,
    X,
    Download,
    Phone,
    Mail,
    CheckCircle2,
    Briefcase,
    Globe,
    Table2,
    Building2,
    AlertCircle,
    Bot,
    Calendar,
    ChevronDown,
    MessageSquare,
    UserCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { FaWhatsapp, FaFacebook, FaGoogle } from 'react-icons/fa';
import useAppStore, { getRolePath, normalizeRoleKey } from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import useWhatsAppStore from '../store/useWhatsAppStore';
import { exportRowsToCsv, resolveScopedCustomerId } from '../lib/crmUtils';
import { toast } from '../components/ui/Toast';
import DuplicateReviewModal from '../components/crm/DuplicateReviewModal';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LEAD_SOURCE_OPTIONS = [
    'WhatsApp',
    'Meta Ads',
    'Google Ads',
    'Google Sheets',
    'Facebook',
    'AI_CHAT',
    'Manual',
];

const renderSourceBadge = (source) => {
    const key = String(source || '').toUpperCase();
    if (key === 'WHATSAPP') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black bg-emerald-500/10 text-emerald-400 rounded-md uppercase tracking-widest border border-emerald-500/20">
                <FaWhatsapp size={11} /> WHATSAPP
            </span>
        );
    }
    if (key === 'META ADS' || key === 'FACEBOOK') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black bg-blue-500/10 text-blue-400 rounded-md uppercase tracking-widest border border-blue-500/20">
                <FaFacebook size={10} /> {source}
            </span>
        );
    }
    if (key === 'GOOGLE ADS') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black bg-amber-500/10 text-amber-300 rounded-md uppercase tracking-widest border border-amber-500/20">
                <FaGoogle size={10} /> GOOGLE ADS
            </span>
        );
    }
    if (key === 'GOOGLE SHEETS') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black bg-emerald-500/10 text-emerald-300 rounded-md uppercase tracking-widest border border-emerald-500/20">
                <Table2 size={10} /> GOOGLE SHEETS
            </span>
        );
    }
    if (key === 'AI_CHAT') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black bg-purple-500/10 text-purple-300 rounded-md uppercase tracking-widest border border-purple-500/20">
                <Bot size={10} /> AI CHAT
            </span>
        );
    }
    if (key === 'WEBSITE') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-black bg-indigo-500/10 text-indigo-300 rounded-md uppercase tracking-widest border border-indigo-500/20">
                <Globe size={10} /> WEBSITE
            </span>
        );
    }
    return (
        <span className="inline-block px-2 py-0.5 text-[10px] font-black bg-slate-500/10 text-slate-300 rounded-md uppercase tracking-widest border border-slate-500/20">
            {source || 'MANUAL'}
        </span>
    );
};

const ModalSelectDropdown = ({ id, label, value, options, onChange }) => {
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
        <div ref={ref} className="relative w-full min-w-0">
            <button
                id={id}
                type="button"
                aria-label={label}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="w-full min-h-[42px] px-3.5 py-2.5 bg-[#111318] border border-[#2D333B] rounded-xl text-xs sm:text-sm font-medium text-white flex items-center justify-between gap-2 text-left focus:outline-none focus:border-[#8B5CF6] transition-all cursor-pointer"
            >
                <span className="truncate">{current?.label}</span>
                <ChevronDown size={14} className={`shrink-0 opacity-70 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div
                    role="listbox"
                    className="absolute left-0 right-0 top-full mt-1.5 w-full max-w-full bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-xl shadow-[0_12px_30px_rgba(15,42,74,0.16)] p-1 z-50 max-h-56 overflow-y-auto"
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
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold whitespace-normal break-words leading-snug transition-colors ${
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

const AdvancedLeadModal = ({
    lead,
    customers = [],
    isSuperAdmin = false,
    defaultCustomerId = 'cust-001',
    onClose,
    onSave,
}) => {
    const [formData, setFormData] = useState({
        name: lead?.name || '',
        phone: lead?.phone || '',
        email: lead?.email || '',
        country: lead?.country || lead?.interested_country || '',
        companyName: lead?.companyName || lead?.organization || '',
        consentStatus: lead?.consentStatus || 'Opted In',
        next_followup_date: lead?.next_followup_date ? String(lead.next_followup_date).slice(0, 10) : '',
        source: lead?.source || 'WhatsApp',
        customerId: lead?.customerId || defaultCustomerId,
    });
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const errs = {};
        if (!formData.name.trim()) errs.name = 'Full name is required.';
        if (!formData.phone.trim()) errs.phone = 'Phone number is required.';
        if (formData.email.trim() && !EMAIL_REGEX.test(formData.email.trim())) {
            errs.email = 'Enter a valid email address.';
        }
        setErrors(errs);
        if (Object.keys(errs).length > 0) return;
        onSave(formData);
    };

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="glassmorphism-admin-root fixed inset-0 z-[9999] bg-[#0F2A4A]/18 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-6 overflow-hidden"
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    role="dialog"
                    aria-modal="true"
                    aria-label={lead?.id ? 'Edit Lead Profile' : 'Create New Lead'}
                    className="glass-modal-dialog bg-[#1C1F26] border border-[#2D333B] rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92dvh] overflow-hidden flex flex-col text-white"
                >
                    <div className="flex justify-between items-center p-4 sm:p-6 bg-[#16181D] border-b border-[#2D333B] gap-3 shrink-0">
                        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-[#8B5CF6]/15 text-[#8B5CF6] flex items-center justify-center font-black text-lg sm:text-xl border border-[#8B5CF6]/25 shrink-0">
                                {(lead?.name || 'N').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight truncate">
                                    {lead?.id ? lead.name : 'New Lead'}
                                </h2>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                    Profile Editor & Duplicate Check
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close lead modal"
                            className="h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center text-slate-400 hover:bg-[#2D333B] hover:text-white transition-colors shrink-0"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 md:p-8 bg-[#111318]">
                        <form id="lead-form" onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                            {/* Basic Info */}
                            <div className="space-y-4 bg-[#1C1F26] p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-[#2D333B] min-w-0">
                                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-indigo-400 mb-2">
                                    <UserPlus size={14} /> Basic Details
                                </div>

                                {[
                                    { label: 'Full Name', name: 'name', type: 'text', icon: <UserPlus size={14} /> },
                                    { label: 'Phone', name: 'phone', type: 'text', icon: <Phone size={14} /> },
                                    { label: 'Email', name: 'email', type: 'email', icon: <Mail size={14} /> },
                                ].map((field) => (
                                    <div key={field.name}>
                                        <label htmlFor={`lead-${field.name}`} className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                                            {field.label}
                                        </label>
                                        <div className="relative">
                                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                                                {field.icon}
                                            </div>
                                            <input
                                                id={`lead-${field.name}`}
                                                type={field.type}
                                                name={field.name}
                                                value={formData[field.name]}
                                                onChange={handleChange}
                                                className="w-full pl-10 pr-4 py-2.5 bg-[#111318] border border-[#2D333B] rounded-xl text-sm font-medium text-white focus:outline-none focus:border-[#8B5CF6] transition-all"
                                            />
                                        </div>
                                        {errors[field.name] && (
                                            <p className="text-xs text-rose-400 mt-1 ml-1">{errors[field.name]}</p>
                                        )}
                                    </div>
                                ))}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                    <div>
                                        <label htmlFor="lead-source-select" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                                            Lead Source
                                        </label>
                                        <ModalSelectDropdown
                                            id="lead-source-select"
                                            label="Lead Source"
                                            value={formData.source}
                                            onChange={(val) => setFormData((prev) => ({ ...prev, source: val }))}
                                            options={LEAD_SOURCE_OPTIONS.map((src) => ({ value: src, label: src }))}
                                        />
                                    </div>

                                    {isSuperAdmin && (
                                        <div>
                                            <label htmlFor="lead-customer-select" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                                                Customer Account
                                            </label>
                                            <ModalSelectDropdown
                                                id="lead-customer-select"
                                                label="Customer Account"
                                                value={formData.customerId}
                                                onChange={(val) => setFormData((prev) => ({ ...prev, customerId: val }))}
                                                options={customers.map((c) => ({ value: c.id, label: c.companyName }))}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Organization, Region & Consent */}
                            <div className="space-y-4 bg-[#1C1F26] p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-[#2D333B] min-w-0">
                                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-400 mb-2">
                                    <Building2 size={14} /> Organization & Consent Status
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="lead-companyName" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                                            Company / Organization
                                        </label>
                                        <div className="relative">
                                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                                                <Building2 size={14} />
                                            </div>
                                            <input
                                                id="lead-companyName"
                                                type="text"
                                                name="companyName"
                                                value={formData.companyName}
                                                onChange={handleChange}
                                                placeholder="e.g. Apex Digital Ltd"
                                                className="w-full pl-10 pr-4 py-2.5 bg-[#111318] border border-[#2D333B] rounded-xl text-sm font-medium text-white focus:outline-none focus:border-emerald-500 transition-all"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor="lead-country" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                                            Country / Region
                                        </label>
                                        <div className="relative">
                                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                                                <Globe size={14} />
                                            </div>
                                            <input
                                                id="lead-country"
                                                type="text"
                                                name="country"
                                                value={formData.country}
                                                onChange={handleChange}
                                                placeholder="e.g. United Kingdom"
                                                className="w-full pl-10 pr-4 py-2.5 bg-[#111318] border border-[#2D333B] rounded-xl text-sm font-medium text-white focus:outline-none focus:border-emerald-500 transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="lead-consentStatus" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                                        WhatsApp / Messaging Consent Status
                                    </label>
                                    <ModalSelectDropdown
                                        id="lead-consentStatus"
                                        label="WhatsApp / Messaging Consent Status"
                                        value={formData.consentStatus}
                                        onChange={(val) => setFormData((prev) => ({ ...prev, consentStatus: val }))}
                                        options={[
                                            { value: 'Opted In', label: 'Opted In (Verified WhatsApp Consent)' },
                                            { value: 'Consent Pending', label: 'Consent Pending (Double Opt-In Sent)' },
                                            { value: 'Opted Out', label: 'Opted Out (STOP Received / Do Not Contact)' },
                                        ]}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="lead-followup" className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">
                                        Next Follow-Up Date
                                    </label>
                                    <input
                                        id="lead-followup"
                                        type="date"
                                        name="next_followup_date"
                                        value={formData.next_followup_date}
                                        onChange={handleChange}
                                        className="w-full px-4 py-2.5 bg-[#111318] border border-[#2D333B] rounded-xl text-sm font-medium text-white focus:outline-none focus:border-emerald-500 transition-all"
                                    />
                                </div>
                            </div>
                        </form>
                    </div>

                    <div className="p-3.5 sm:p-6 border-t border-[#2D333B] bg-[#16181D] flex flex-wrap justify-end gap-2.5 sm:gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 sm:px-6 py-2.5 min-h-[40px] rounded-xl text-xs font-black uppercase tracking-widest text-slate-300 hover:bg-[#2D333B] transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            form="lead-form"
                            type="submit"
                            className="px-6 sm:px-8 py-2.5 min-h-[40px] bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg transition-colors"
                        >
                            Save Profile
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

const SimpleLeads = () => {
    const navigate = useNavigate();
    const {
        role,
        user,
        selectedAccount,
        customers,
        users = [],
        leads,
        fetchLeads,
        fetchUsers,
        fetchCustomers,
        addCrmLead,
        updateCrmLead,
        assignCrmLead,
        mergeDuplicateLead,
    } = useAppStore();
    const { openOrCreateConversationForLead } = useWhatsAppStore();

    const normalizedRole = normalizeRoleKey(role);
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN';
    const isCustomerAdmin = ['ADMIN', 'CUSTOMER_ADMIN'].includes(normalizedRole);
    const isAgent = normalizedRole === 'AGENT';

    useEffect(() => {
        if (!isApiAuthEnabled()) return;
        fetchLeads().catch((err) => toast.error(err?.message || 'Failed to load leads.'));
        if (isSuperAdmin || isCustomerAdmin) {
            fetchUsers().catch((err) => toast.error(err?.message || 'Failed to load workspace users.'));
        }
        if (isSuperAdmin) {
            fetchCustomers().catch((err) => toast.error(err?.message || 'Failed to load workspaces.'));
        }
    }, [isSuperAdmin, isCustomerAdmin, fetchLeads, fetchUsers, fetchCustomers]);
    const defaultCustomerId =
        selectedAccount?.id && selectedAccount.id !== 'platform'
            ? selectedAccount.id
            : customers[0]?.id || 'cust-001';

    const [searchTerm, setSearchTerm] = useState('');
    const [filterStage, setFilterStage] = useState('');
    const [filterAssigned, setFilterAssigned] = useState('');
    const [filterSource, setFilterSource] = useState('');
    const [filterCustomer, setFilterCustomer] = useState('All');

    const [editingLead, setEditingLead] = useState(null);
    const [duplicateReview, setDuplicateReview] = useState(null); // { match, incomingLead }

    const workspaceAgents = useMemo(() => {
        return (users || []).filter((u) => {
            if (normalizeRoleKey(u.role) !== 'AGENT' || u.status !== 'Active') return false;
            if (isSuperAdmin) {
                if (filterCustomer && filterCustomer !== 'All') return u.customerId === filterCustomer;
                return true;
            }
            return u.customerId === defaultCustomerId;
        });
    }, [users, isSuperAdmin, filterCustomer, defaultCustomerId]);

    const activeCustomerScope = resolveScopedCustomerId(role, selectedAccount, filterCustomer, user);

    const filteredLeads = useMemo(() => {
        if (activeCustomerScope === '__unassigned__') return [];
        return leads.filter((l) => {
            if (activeCustomerScope !== 'All' && l.customerId !== activeCustomerScope) return false;

            // Tenant Isolation & Agent Access Restrictions
            if (isAgent) {
                const currentAgentId = user?.id || '';
                const currentAgentName = (user?.name || '').toLowerCase();
                const isAssignedToAgent = 
                    l.assigned_to === currentAgentId || 
                    (currentAgentName && l.assigned_name && l.assigned_name.toLowerCase() === currentAgentName);
                const isUnassigned = !l.assigned_to || l.assigned_to === '' || l.assigned_name === 'System Handled';

                if (filterAssigned === 'mine') {
                    if (!isAssignedToAgent) return false;
                } else if (filterAssigned === 'unassigned') {
                    if (!isUnassigned) return false;
                } else if (filterAssigned) {
                    if (l.assigned_to !== filterAssigned) return false;
                } else {
                    // Agent can only see leads assigned to them + unassigned leads for triage
                    if (!isAssignedToAgent && !isUnassigned) return false;
                }
            } else if (filterAssigned && l.assigned_to !== filterAssigned) {
                return false;
            }

            if (filterStage && l.stage !== filterStage) return false;
            if (filterSource && String(l.source || '').toLowerCase() !== filterSource.toLowerCase()) return false;
            if (searchTerm) {
                const query = searchTerm.toLowerCase();
                return (
                    (l.name || '').toLowerCase().includes(query) ||
                    (l.phone || '').toLowerCase().includes(query) ||
                    (l.email || '').toLowerCase().includes(query) ||
                    (l.companyName || '').toLowerCase().includes(query)
                );
            }
            return true;
        });
    }, [leads, activeCustomerScope, isAgent, user, filterStage, filterAssigned, filterSource, searchTerm]);

    const handleStageChange = async (id, newStage) => {
        try {
            await updateCrmLead(id, { stage: newStage });
            toast.success(`Lead stage updated to ${newStage}`);
        } catch (err) {
            toast.error(err?.message || 'Failed to update lead stage');
        }
    };

    const handleAssignmentChange = async (id, agentId) => {
        try {
            await assignCrmLead(id, agentId);
            toast.success('Lead assigned successfully!');
        } catch (err) {
            toast.error(err?.message || 'Failed to assign lead');
        }
    };

    const handleClaimLead = async (lead) => {
        if (!user?.id) return;
        try {
            await assignCrmLead(lead.id, user.id);
            toast.success(`Claimed "${lead.name}" into your assigned leads.`);
        } catch (err) {
            toast.error(err?.message || 'Failed to claim lead');
        }
    };

    const handleOpenLeadChat = (lead) => {
        openOrCreateConversationForLead(lead);
        navigate(`/${getRolePath(role)}/inbox?lead=${lead.id}&phone=${encodeURIComponent(lead.phone || '')}`);
    };

    const handleSaveProfile = async (formData) => {
        try {
            if (editingLead?.id) {
                await updateCrmLead(editingLead.id, formData);
                toast.success('Lead updated successfully!');
                setEditingLead(null);
                return;
            }

            const res = await addCrmLead({
                ...formData,
                customerId: isSuperAdmin ? formData.customerId : defaultCustomerId,
            });

            if (res?.duplicate) {
                setDuplicateReview({
                    match: res.duplicate,
                    incomingLead: {
                        ...formData,
                        customerId: isSuperAdmin ? formData.customerId : defaultCustomerId,
                    },
                });
                return;
            }

            if (res?.ok) {
                toast.success('Lead created successfully!');
                setEditingLead(null);
            } else if (res?.error) {
                toast.error(res.error);
            }
        } catch (err) {
            toast.error(err?.message || 'Failed to save lead');
        }
    };

    const exportToCSV = () => {
        if (filteredLeads.length === 0) {
            toast.error('No leads match current filters to export');
            return;
        }

        exportRowsToCsv(
            [
                'ID',
                'Customer',
                'Name',
                'Phone',
                'Email',
                'Country',
                'Source',
                'Stage',
                'Assigned To',
                'Organization',
                'Consent Status',
                'Received At',
            ],
            filteredLeads.map((lead) => [
                lead.id,
                lead.companyName || '-',
                lead.name,
                lead.phone,
                lead.email,
                lead.country || lead.interested_country || '',
                lead.source,
                lead.stage,
                lead.assigned_name || lead.assigned_to || 'System Handled',
                lead.companyName || lead.organization || '-',
                lead.consentStatus || 'Opted In',
                lead.created_at ? new Date(lead.created_at).toLocaleString() : '',
            ]),
            `Leads_Export_${new Date().toISOString().split('T')[0]}.csv`
        );
        toast.success(`Exported ${filteredLeads.length} lead(s) to CSV`);
    };

    const canAssign = ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN'].includes(
        normalizeRoleKey(role)
    );

    return (
        <div className="p-3 sm:p-4 md:p-8 space-y-4 sm:space-y-6 max-w-[1600px] mx-auto pb-20 text-white w-full min-w-0">
            {editingLead && (
                <AdvancedLeadModal
                    lead={editingLead}
                    customers={customers}
                    isSuperAdmin={isSuperAdmin}
                    defaultCustomerId={defaultCustomerId}
                    onClose={() => setEditingLead(null)}
                    onSave={handleSaveProfile}
                />
            )}

            <DuplicateReviewModal
                isOpen={Boolean(duplicateReview)}
                duplicateMatch={duplicateReview?.match}
                incomingLead={duplicateReview?.incomingLead}
                onMerge={() => {
                    if (duplicateReview?.match?.existingLead) {
                        mergeDuplicateLead({
                            existingLeadId: duplicateReview.match.existingLead.id,
                            existingContactId: duplicateReview.match.existingContact?.id || null,
                            incomingLead: duplicateReview.incomingLead,
                        });
                        toast.success('Merged incoming details into existing lead.');
                    }
                    setDuplicateReview(null);
                    setEditingLead(null);
                }}
                onSkip={() => {
                    toast.warning('Skipped duplicate lead creation.');
                    setDuplicateReview(null);
                    setEditingLead(null);
                }}
                onCreateAnyway={() => {
                    if (duplicateReview?.incomingLead) {
                        addCrmLead(duplicateReview.incomingLead, { forceCreate: true });
                        toast.success('Created new lead record despite duplicate match.');
                    }
                    setDuplicateReview(null);
                    setEditingLead(null);
                }}
                onClose={() => setDuplicateReview(null)}
            />

            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    <h1 className="text-[24px] sm:text-[28px] font-black text-white tracking-tight mb-1">
                        {isAgent ? 'Assigned Leads Directory' : 'Global Directory'}
                    </h1>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                        {isAgent
                            ? 'Manage your assigned leads, triage inquiries & customer follow-ups'
                            : isCustomerAdmin && selectedAccount?.companyName
                            ? `${selectedAccount.companyName} — Incoming Leads, Routing & Conversions`
                            : 'Manage and route incoming lead intelligence across workspaces'}
                    </p>
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full md:w-auto shrink-0">
                    <button
                        type="button"
                        onClick={() =>
                            setEditingLead({
                                customerId: defaultCustomerId,
                                ...(isAgent
                                    ? {
                                          assigned_to: user?.id || '',
                                          assigned_name: user?.name || 'Agent',
                                      }
                                    : {}),
                            })
                        }
                        className="h-10 px-3.5 sm:px-4 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                        <UserPlus size={15} className="shrink-0" />
                        <span>Add Lead</span>
                    </button>
                    {!isAgent && (
                        <button
                            type="button"
                            onClick={exportToCSV}
                            className="h-10 px-3.5 sm:px-4 bg-[#1C1F26] border border-[#2D333B] hover:border-[#8B5CF6] text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                            <Download size={15} className="shrink-0" />
                            <span>Export Intel</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Filters Area */}
            <div className="bg-[#1C1F26] p-3 rounded-2xl border border-[#2D333B] flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-2.5 w-full min-w-0">
                <div className={`grid grid-cols-1 ${isSuperAdmin ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'} items-center gap-2 w-full xl:flex-1 min-w-0`}>
                    {isSuperAdmin && (
                        <div className="relative w-full min-w-0">
                            <select
                                aria-label="Filter leads by customer"
                                value={filterCustomer}
                                onChange={(e) => setFilterCustomer(e.target.value)}
                                className="w-full h-10 appearance-none pl-3.5 pr-9 bg-[#111318] border border-[#2D333B] rounded-xl text-xs font-semibold text-white outline-none focus:border-[#8B5CF6] cursor-pointer"
                            >
                                <option value="All">All Customers</option>
                                {customers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.companyName}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                    )}

                    <div className="relative w-full min-w-0">
                        <select
                            aria-label="Filter leads by stage"
                            value={filterStage}
                            onChange={(e) => setFilterStage(e.target.value)}
                            className="w-full h-10 appearance-none pl-3.5 pr-9 bg-[#111318] border border-[#2D333B] rounded-xl text-xs font-semibold text-white outline-none focus:border-[#8B5CF6] cursor-pointer"
                        >
                            <option value="">All Stages</option>
                            {['New', 'Follow-up', 'Qualified', 'Converted', 'Lost'].map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>

                    <div className="relative w-full min-w-0">
                        <select
                            aria-label="Filter leads by source"
                            value={filterSource}
                            onChange={(e) => setFilterSource(e.target.value)}
                            className="w-full h-10 appearance-none pl-3.5 pr-9 bg-[#111318] border border-[#2D333B] rounded-xl text-xs font-semibold text-white outline-none focus:border-[#8B5CF6] cursor-pointer"
                        >
                            <option value="">All Sources</option>
                            {LEAD_SOURCE_OPTIONS.map((src) => (
                                <option key={src} value={src}>
                                    {src}
                                </option>
                            ))}
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>

                    <div className="relative w-full min-w-0">
                        <select
                            aria-label="Filter leads by agent"
                            value={filterAssigned}
                            onChange={(e) => setFilterAssigned(e.target.value)}
                            className="w-full h-10 appearance-none pl-3.5 pr-9 bg-[#111318] border border-[#2D333B] rounded-xl text-xs font-semibold text-white outline-none focus:border-[#8B5CF6] cursor-pointer"
                        >
                            {isAgent ? (
                                <>
                                    <option value="">Assigned &amp; Triage</option>
                                    <option value="mine">My Assigned Leads</option>
                                    <option value="unassigned">Unassigned Triage</option>
                                </>
                            ) : (
                                <>
                                    <option value="">All Agents</option>
                                    {workspaceAgents.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </>
                            )}
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>
                </div>

                <div className="relative w-full xl:w-72 shrink-0">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                    <input
                        type="text"
                        aria-label="Search leads"
                        placeholder="Search name, phone, email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full h-10 pl-10 pr-4 bg-[#111318] border border-[#2D333B] rounded-xl text-xs font-medium text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8B5CF6] transition-all"
                    />
                </div>
            </div>

            {/* Data Table (Desktop/Tablet) & Card List (Mobile) */}
            <div className="bg-[#1C1F26] rounded-[20px] border border-[#2D333B] overflow-hidden w-full min-w-0">
                {/* Mobile Card View (< md) */}
                <div className="md:hidden p-3 space-y-3">
                    {filteredLeads.length === 0 ? (
                        <div className="p-8 rounded-2xl bg-[#111318] border border-[#2D333B]/70 text-center text-xs text-slate-400">
                            No leads match the current search or filters.
                        </div>
                    ) : (
                        filteredLeads.map((lead) => (
                            <div
                                key={lead.id}
                                className="p-3.5 rounded-2xl bg-[#111318] border border-[#2D333B]/80 shadow-sm space-y-2.5 text-xs transition-colors [@media(hover:hover)]:hover:bg-sky-50/75"
                            >
                                {/* 1. Header Row: Avatar + Lead Name | Stage Dropdown */}
                                <div className="space-y-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                            <div className="h-9 w-9 rounded-xl bg-[#1C1F26] border border-[#2D333B] flex flex-col items-center justify-center shrink-0">
                                                <span className="text-[8px] font-bold text-slate-500 leading-none">#{lead.id}</span>
                                                <span className="font-bold text-[#8B5CF6] text-xs mt-0.5 leading-none">
                                                    {(lead.name || 'U').charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                            <p className="text-[14px] font-bold text-white leading-snug break-words min-w-0 flex-1">
                                                {lead.name || 'Unknown'}
                                            </p>
                                        </div>

                                        <div className="relative shrink-0">
                                            <select
                                                aria-label={`Mobile stage for ${lead.name}`}
                                                value={lead.stage || 'New'}
                                                onChange={(e) => handleStageChange(lead.id, e.target.value)}
                                                className={`appearance-none h-8 text-[10px] font-bold uppercase tracking-wider border rounded-lg pl-2.5 pr-6 outline-none cursor-pointer transition-colors ${
                                                    lead.stage === 'Converted'
                                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                                                        : lead.stage === 'New'
                                                        ? 'bg-blue-500/15 text-blue-300 border-blue-500/25'
                                                        : lead.stage === 'Lost'
                                                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/25'
                                                        : 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                                                }`}
                                            >
                                                <option value="New" className="bg-white text-slate-900">NEW</option>
                                                <option value="Follow-up" className="bg-white text-slate-900">FOLLOW-UP</option>
                                                <option value="Qualified" className="bg-white text-slate-900">QUALIFIED</option>
                                                <option value="Converted" className="bg-white text-slate-900">CONVERTED</option>
                                                <option value="Lost" className="bg-white text-slate-900">LOST</option>
                                            </select>
                                            <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 opacity-70 pointer-events-none" />
                                        </div>
                                    </div>

                                    {/* 2. Meta Row: Source Badge + Date */}
                                    <div className="pl-[46px] flex flex-wrap items-center justify-between gap-2">
                                        {renderSourceBadge(lead.source)}
                                        {lead.created_at && (
                                            <span className="text-[11px] text-slate-500">
                                                {new Date(lead.created_at).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* 3. Details Block */}
                                <div className="pt-2.5 border-t border-[#2D333B]/50 space-y-1.5 text-[11px]">
                                    <div className="flex items-center gap-2 font-semibold text-slate-200 min-w-0">
                                        <Phone size={12} className="text-slate-500 shrink-0" />
                                        <span className="break-words">{lead.phone || 'Not provided'}</span>
                                    </div>
                                    {lead.email && (
                                        <div className="flex items-start gap-2 text-slate-400 min-w-0">
                                            <Mail size={12} className="text-slate-500 shrink-0 mt-0.5" />
                                            <span className="break-words [overflow-wrap:anywhere] min-w-0 flex-1">{lead.email}</span>
                                        </div>
                                    )}
                                    <div className="flex items-start gap-2 text-slate-400 min-w-0">
                                        <Building2 size={12} className="text-indigo-400 shrink-0 mt-0.5" />
                                        <span className="text-indigo-300 font-semibold break-words min-w-0">
                                            {lead.companyName || 'Apex Digital Solutions'}
                                            <span className="text-slate-400 font-normal"> • {lead.country || 'Global'}</span>
                                        </span>
                                    </div>
                                    <div className="pl-5">
                                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                            lead.consentStatus === 'Opted Out'
                                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                                : lead.consentStatus === 'Consent Pending'
                                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                        }`}>
                                            {lead.consentStatus || 'Opted In'}
                                        </span>
                                    </div>
                                    {lead.next_followup_date && (
                                        <div className="flex items-center gap-2 text-[11px] font-semibold text-amber-300">
                                            <Calendar size={12} className="shrink-0" />
                                            <span>Follow-up: {new Date(lead.next_followup_date).toLocaleDateString()}</span>
                                        </div>
                                    )}
                                </div>

                                {/* 4. Footer Row: Assigned Agent Dropdown | Chat & Note Buttons */}
                                <div className="pt-2.5 border-t border-[#2D333B]/50 flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-[140px] flex-1">
                                        {canAssign ? (
                                            <div className="relative w-full">
                                                <select
                                                    aria-label={`Mobile assign ${lead.name}`}
                                                    value={lead.assigned_to || ''}
                                                    onChange={(e) => handleAssignmentChange(lead.id, e.target.value)}
                                                    className="appearance-none w-full h-9 text-xs font-semibold text-white bg-[#1C1F26] border border-[#2D333B] hover:border-[#8B5CF6] rounded-xl pl-3 pr-7 outline-none cursor-pointer truncate"
                                                >
                                                    <option value="">System Handled</option>
                                                    {workspaceAgents.map((c) => (
                                                        <option key={c.id} value={c.id}>
                                                            {c.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                            </div>
                                        ) : (
                                            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                                                <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                                                <span className="truncate">{lead.assigned_name || 'System Handled'}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                                        {isAgent && (!lead.assigned_to || lead.assigned_name === 'System Handled') && (
                                            <button
                                                type="button"
                                                onClick={() => handleClaimLead(lead)}
                                                className="h-9 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                                            >
                                                <UserCheck size={13} /> Claim
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleOpenLeadChat(lead)}
                                            aria-label={`Mobile chat with ${lead.name}`}
                                            className="h-9 w-9 inline-flex items-center justify-center text-sky-500 hover:text-sky-700 hover:bg-sky-50 border border-sky-200/70 rounded-xl transition-colors"
                                            title="Open Shared Inbox Chat"
                                        >
                                            <MessageSquare size={15} />
                                        </button>
                                        {(!isAgent || lead.assigned_to === user?.id) && (
                                            <button
                                                type="button"
                                                onClick={() => setEditingLead(lead)}
                                                aria-label={`Mobile edit ${lead.name}`}
                                                className="h-9 w-9 inline-flex items-center justify-center text-slate-500 hover:text-[#0085F5] hover:bg-sky-50 border border-slate-200/80 hover:border-sky-200 rounded-xl transition-colors"
                                                title="Edit Lead"
                                            >
                                                <FileEdit size={15} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Desktop & Tablet Table View (>= md) */}
                <div className="hidden md:block w-full max-w-full overflow-x-auto touch-pan-x" style={{ WebkitOverflowScrolling: 'touch' }}>
                    <table className="w-full text-left border-collapse whitespace-nowrap min-w-[900px]">
                        <thead className="bg-[#16181D] border-b border-[#2D333B]">
                            <tr>
                                {['Lead / Source / Received', 'Contact Info', 'Organization & Consent', 'Current Stage', 'Assigned To', ''].map((head, i) => (
                                    <th key={i} className="py-3 px-3.5 sm:py-4 sm:px-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        {head}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLeads.map((lead) => (
                                <tr
                                    key={lead.id}
                                    className="border-b border-[#2D333B]/60 hover:bg-sky-50/70 transition-colors"
                                >
                                    <td className="py-3 px-3.5 sm:py-4 sm:px-5">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-xl bg-[#111318] border border-[#2D333B] flex flex-col items-center justify-center shrink-0">
                                                <span className="text-[8px] font-bold text-slate-500">#{lead.id}</span>
                                                <span className="font-black text-[#8B5CF6] text-xs">
                                                    {(lead.name || 'U').charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-white">{lead.name || 'Unknown'}</p>
                                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                                    {renderSourceBadge(lead.source)}
                                                    {lead.created_at && (
                                                        <span className="text-[11px] text-slate-500">
                                                            {new Date(lead.created_at).toLocaleDateString()}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="py-3 px-3.5 sm:py-4 sm:px-5">
                                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 mb-1">
                                            <Phone size={12} className="text-slate-500 shrink-0" /> {lead.phone || 'Not provided'}
                                        </div>
                                        {lead.email && (
                                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                                <Mail size={12} className="text-slate-500 shrink-0" /> {lead.email}
                                            </div>
                                        )}
                                    </td>

                                    <td className="py-3 px-3.5 sm:py-4 sm:px-5 align-middle">
                                        <div className="text-xs text-slate-300 space-y-1.5">
                                            <div className="flex items-center gap-1.5 text-indigo-300 font-semibold">
                                                <Building2 size={12} className="shrink-0" />
                                                <span>
                                                    {lead.companyName || 'Apex Digital Solutions'}
                                                    <span className="text-slate-400 font-normal"> • {lead.country || 'Global'}</span>
                                                </span>
                                            </div>
                                            <div>
                                                <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                    lead.consentStatus === 'Opted Out'
                                                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                                        : lead.consentStatus === 'Consent Pending'
                                                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                                }`}>
                                                    {lead.consentStatus || 'Opted In'}
                                                </span>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="py-3 px-3.5 sm:py-4 sm:px-5">
                                        <div className="flex flex-col items-start gap-1">
                                            <div className="relative">
                                                <select
                                                    aria-label={`Stage for ${lead.name}`}
                                                    value={lead.stage || 'New'}
                                                    onChange={(e) => handleStageChange(lead.id, e.target.value)}
                                                    className={`appearance-none text-[10px] font-black uppercase tracking-widest border rounded-lg py-1.5 pl-3 pr-8 outline-none cursor-pointer transition-all ${
                                                        lead.stage === 'Converted'
                                                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                                                            : lead.stage === 'New'
                                                            ? 'bg-blue-500/15 text-blue-300 border-blue-500/25'
                                                            : lead.stage === 'Lost'
                                                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/25'
                                                            : 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                                                    }`}
                                                >
                                                    <option value="New" className="bg-[#111318] text-white">NEW</option>
                                                    <option value="Follow-up" className="bg-[#111318] text-white">FOLLOW-UP</option>
                                                    <option value="Qualified" className="bg-[#111318] text-white">QUALIFIED</option>
                                                    <option value="Converted" className="bg-[#111318] text-white">CONVERTED</option>
                                                    <option value="Lost" className="bg-[#111318] text-white">LOST</option>
                                                </select>
                                                <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-70 pointer-events-none" />
                                            </div>
                                            {lead.next_followup_date && (
                                                <div className="flex items-center gap-1 text-[10px] font-bold text-amber-300 mt-1">
                                                    <Calendar size={10} /> {new Date(lead.next_followup_date).toLocaleDateString()}
                                                </div>
                                            )}
                                        </div>
                                    </td>

                                    <td className="py-3 px-3.5 sm:py-4 sm:px-5">
                                        {canAssign ? (
                                            <div className="relative max-w-[175px]">
                                                <select
                                                    aria-label={`Assign ${lead.name}`}
                                                    value={lead.assigned_to || ''}
                                                    onChange={(e) => handleAssignmentChange(lead.id, e.target.value)}
                                                    className="appearance-none w-full text-xs font-bold text-white bg-[#111318] border border-[#2D333B] hover:border-[#8B5CF6] rounded-lg py-2 pl-3 pr-8 outline-none cursor-pointer truncate"
                                                >
                                                    <option value="">System Handled</option>
                                                    {workspaceAgents.map((c) => (
                                                        <option key={c.id} value={c.id}>
                                                            {c.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                            </div>
                                        ) : (
                                            <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                                                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                                                {lead.assigned_name || 'System Handled'}
                                            </div>
                                        )}
                                    </td>

                                    <td className="py-3 px-3.5 sm:py-4 sm:px-5 text-right">
                                        <div className="inline-flex items-center justify-end gap-1.5">
                                            {isAgent && (!lead.assigned_to || lead.assigned_name === 'System Handled') && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleClaimLead(lead)}
                                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 transition-all"
                                                    title="Claim lead before editing"
                                                >
                                                    <UserCheck size={13} /> Claim
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => handleOpenLeadChat(lead)}
                                                aria-label={`Chat with ${lead.name}`}
                                                className="h-9 w-9 inline-flex items-center justify-center text-sky-500 hover:text-sky-700 hover:bg-sky-50 border border-transparent hover:border-sky-200 rounded-xl transition-all"
                                                title="Open Shared Inbox Chat"
                                            >
                                                <MessageSquare size={15} />
                                            </button>
                                            {(!isAgent || lead.assigned_to === user?.id) && (
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingLead(lead)}
                                                    aria-label={`Edit ${lead.name}`}
                                                    className="h-9 w-9 inline-flex items-center justify-center text-slate-500 hover:text-[#0085F5] hover:bg-sky-50 border border-transparent hover:border-sky-200 rounded-xl transition-all"
                                                    title="Edit Lead"
                                                >
                                                    <FileEdit size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {filteredLeads.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="py-16 text-center">
                                        <div className="w-12 h-12 bg-[#111318] rounded-full flex items-center justify-center mx-auto mb-3 border border-[#2D333B]">
                                            <AlertCircle size={20} className="text-slate-500" />
                                        </div>
                                        <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                                            No Leads Found
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default SimpleLeads;
