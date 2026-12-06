import React, { useEffect, useRef, useState } from 'react';
import {
    Megaphone,
    Globe,
    Table2,
    CheckCircle2,
    AlertCircle,
    Settings2,
    Zap,
    Send,
    Loader2,
    ArrowUpRight,
    Bot,
    RefreshCw,
    Save,
    CopyCheck,
    ChevronDown,
} from 'lucide-react';
import { FaFacebook, FaGoogle } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import useAppStore, { getRolePath, normalizeRoleKey } from '../../store/useStore';
import { isApiAuthEnabled } from '../../services/api';
import { toast } from '../ui/Toast';
import DuplicateReviewModal from './DuplicateReviewModal';

const CRM_TARGET_FIELDS = [
    { value: 'name', label: 'Full Name (name)' },
    { value: 'phone', label: 'Phone / WhatsApp (E.164 Normalized phone)' },
    { value: 'email', label: 'Email Address (email)' },
    { value: 'country', label: 'Target Country (country)' },
    { value: 'qualification', label: 'Requirement / Note (qualification)' },
    { value: 'optInText', label: 'WhatsApp Opt-In Consent Text' },
    { value: 'optInTimestamp', label: 'Opt-In Timestamp' },
];

const SOURCE_VISUALS = {
    meta_ads: {
        icon: FaFacebook,
        iconBg: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
    },
    google_ads: {
        icon: FaGoogle,
        iconBg: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
    },
    google_sheets: {
        icon: Table2,
        iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    },
    /* Dedicated Website & Landing Forms commented out outside client-approved scope (generic REST API & Webhooks are in External Software):
    website_forms: {
        icon: Globe,
        iconBg: 'bg-purple-500/15 text-purple-300 border-purple-500/25',
    },
    */
};

const CONFIG_LABELS = {
    businessManagerId: 'Business Manager ID',
    adAccountId: 'Ad Account ID',
    pageName: 'Connected Page Name',
    formName: 'Instant Form Name',
    customerCid: 'Google Ads Customer CID',
    campaignName: 'Campaign Name',
    webhookKey: 'Webhook Verification Key',
    formId: 'Form Extension ID',
    spreadsheetId: 'Spreadsheet ID',
    sheetName: 'Worksheet Tab Name',
    syncInterval: 'Polling Interval (Demo)',
    headerRow: 'Header Row Index',
    domain: 'Website / Landing Domain',
    endpointUrl: 'Demo Webhook Endpoint',
    secretHeader: 'Verification Header',
};

const LeadSourceHub = ({
    initialSourceId = 'meta_ads',
    pageTitle = 'Lead Source Integrations',
    pageSubtitle = 'Connect ad networks, spreadsheets & web forms into customer CRM pipelines (Frontend Demo)',
}) => {
    const {
        role,
        selectedAccount,
        customers,
        users = [],
        fetchUsers,
        leadSources,
        fetchLeadSources,
        leadAutomationConfig,
        updateLeadSource,
        testLeadSourceConnection,
        toggleLeadSource,
        recordLeadSourceSync,
        addCrmLead,
        mergeDuplicateLead,
        updateLeadAutomationConfig,
    } = useAppStore();

    const isSuperAdmin = normalizeRoleKey(role) === 'SUPER_ADMIN';
    const rolePath = getRolePath(role);
    const defaultCustomerId =
        selectedAccount?.id && selectedAccount.id !== 'platform'
            ? selectedAccount.id
            : customers[0]?.id || 'cust-001';

    const [activeSourceId, setActiveSourceId] = useState(initialSourceId);
    // Website & Landing Forms excluded from visible sources (outside current client-approved scope)
    const visibleSources = leadSources.filter((s) => s.id !== 'website_forms');
    const activeSource = visibleSources.find((s) => s.id === activeSourceId) || visibleSources[0];

    const [configDraft, setConfigDraft] = useState(activeSource?.config || {});
    const [mappingDraft, setMappingDraft] = useState(activeSource?.fieldMapping || {});
    const [testingId, setTestingId] = useState(null);

    // Simulated Incoming Lead Form
    const [targetCustomerId, setTargetCustomerId] = useState(defaultCustomerId);
    const [incomingForm, setIncomingForm] = useState({
        name: 'Maya Lin',
        phone: '+1 (555) 318-9022',
        email: 'maya.lin@example.com',
        country: 'USA',
        qualification: 'BSc Computer Science',
    });
    const [lastCapturedBanner, setLastCapturedBanner] = useState(null);

    useEffect(() => {
        fetchLeadSources(targetCustomerId).catch((err) => {
            toast.error(err?.message || 'Failed to load lead sources');
        });
        if (fetchUsers) {
            fetchUsers().catch(() => {});
        }
    }, [fetchLeadSources, fetchUsers, targetCustomerId]);
    const [openMappingField, setOpenMappingField] = useState(null);
    const mappingContainerRef = useRef(null);

    useEffect(() => {
        if (!openMappingField) return;
        const handleOutsideClick = (e) => {
            if (mappingContainerRef.current && !mappingContainerRef.current.contains(e.target)) {
                setOpenMappingField(null);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [openMappingField]);
    const [duplicateReview, setDuplicateReview] = useState(null);

    useEffect(() => {
        if (activeSource) {
            setConfigDraft(activeSource.config || {});
            setMappingDraft(activeSource.fieldMapping || {});
        }
    }, [activeSourceId, activeSource]);

    const handleSaveConfig = async (e) => {
        e.preventDefault();
        if (!activeSource) return;
        try {
            await updateLeadSource(activeSource.id, {
                config: configDraft,
                fieldMapping: mappingDraft,
            }, targetCustomerId);
            toast.success(`${activeSource.name} configuration & field mapping saved.`);
        } catch (err) {
            toast.error(err?.message || 'Failed to save lead source configuration');
        }
    };

    const handleTestConnection = async () => {
        if (!activeSource) return;
        if (isApiAuthEnabled()) {
            toast.info('Live external webhook test is scheduled for Phase 2. Save your configuration to persist credentials.');
            return;
        }
        setTestingId(activeSource.id);
        await new Promise((resolve) => setTimeout(resolve, 400));
        testLeadSourceConnection(activeSource.id);
        setTestingId(null);
        toast.success(`${activeSource.name} simulated connection verified.`);
    };

    const handleSimulateIncoming = async (e) => {
        e.preventDefault();
        if (!activeSource) return;
        if (!incomingForm.name.trim() || !incomingForm.phone.trim()) {
            toast.error('Enter both name and phone for incoming lead.');
            return;
        }

        const assignedCustomerId = isSuperAdmin ? targetCustomerId : defaultCustomerId;
        const assigneeId = leadAutomationConfig?.enabled
            ? leadAutomationConfig.defaultAssigneeId || null
            : null;

        const incomingPayload = {
            name: incomingForm.name.trim(),
            phone: incomingForm.phone.trim(),
            email: incomingForm.email.trim(),
            country: incomingForm.country.trim() || 'Global',
            qualification: incomingForm.qualification.trim() || 'Direct Lead Form',
            source: activeSource.sourceLabel || activeSource.name,
            stage: 'New',
            customerId: assignedCustomerId,
            assigned_to: assigneeId,
        };

        try {
            const res = await addCrmLead(incomingPayload);
            if (res?.duplicate) {
                setDuplicateReview({
                    match: res.duplicate,
                    incomingLead: incomingPayload,
                });
                return;
            }

            if (res?.ok) {
                recordLeadSourceSync(activeSource.id);
                setLastCapturedBanner({
                    leadName: res.lead.name,
                    source: activeSource.name,
                    customerName: res.lead.companyName,
                    automationNote: leadAutomationConfig?.enabled
                        ? `Triggered ${leadAutomationConfig.triggerEvent} -> ${leadAutomationConfig.channel}`
                        : 'Automation paused',
                });
                toast.success(`Incoming ${activeSource.name} lead synced: ${res.lead.name}`);
            }
        } catch (err) {
            toast.error(err?.message || 'Failed to save incoming lead');
        }
    };

    const totalReceived = visibleSources.reduce((sum, s) => sum + (Number(s.receivedCount) || 0), 0);
    const connectedCount = visibleSources.filter((s) => s.connected && s.enabled).length;
    const assignees = (users || []).filter((u) => ['AGENT', 'ADMIN', 'CUSTOMER_ADMIN'].includes(normalizeRoleKey(u.role)));

    return (
        <div className="p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-6 max-w-[1600px] mx-auto pb-12 sm:pb-20 text-white w-full min-w-0 overflow-x-hidden">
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
                        recordLeadSourceSync(activeSource.id);
                        toast.success(`Merged incoming ${activeSource.name} duplicate into existing lead.`);
                    }
                    setDuplicateReview(null);
                }}
                onSkip={() => {
                    toast.warning('Skipped duplicate incoming lead.');
                    setDuplicateReview(null);
                }}
                onCreateAnyway={() => {
                    if (duplicateReview?.incomingLead) {
                        const res = addCrmLead(duplicateReview.incomingLead, { forceCreate: true });
                        if (res.ok) {
                            recordLeadSourceSync(activeSource.id);
                            setLastCapturedBanner({
                                leadName: res.lead.name,
                                source: activeSource.name,
                                customerName: res.lead.companyName,
                                automationNote: 'Created separately via Duplicate Review',
                            });
                            toast.success(`Created ${res.lead.name} from ${activeSource.name}.`);
                        }
                    }
                    setDuplicateReview(null);
                }}
                onClose={() => setDuplicateReview(null)}
            />

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    <h1 className="text-xl sm:text-[26px] md:text-[28px] font-bold text-white tracking-tight mb-1 leading-tight break-words">
                        {pageTitle}
                    </h1>
                    <p className="text-xs sm:text-[13px] font-bold text-slate-400 uppercase tracking-wide sm:tracking-widest leading-relaxed break-words">
                        {pageSubtitle}
                    </p>
                </div>

                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto shrink-0">
                    <Link
                        to={`/${rolePath}/leads`}
                        className="w-full sm:w-auto h-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#1C1F26] border border-[#2D333B] hover:border-[#8B5CF6] text-xs font-bold text-white transition-colors text-center leading-tight"
                    >
                        <span>View CRM Leads</span>
                        <ArrowUpRight size={15} className="shrink-0" />
                    </Link>
                    <button
                        type="button"
                        onClick={handleTestConnection}
                        disabled={testingId === activeSource?.id}
                        className="w-full sm:w-auto h-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 sm:px-5 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-xs font-black uppercase tracking-wider sm:tracking-widest text-white transition-colors disabled:opacity-60 text-center leading-tight"
                    >
                        {testingId === activeSource?.id ? (
                            <Loader2 size={15} className="animate-spin shrink-0" />
                        ) : (
                            <RefreshCw size={15} className="shrink-0" />
                        )}
                        <span>Test Active Connection</span>
                    </button>
                </div>
            </div>

            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 auto-rows-fr gap-2.5 sm:gap-4 items-stretch">
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] rounded-2xl sm:rounded-[20px] p-3.5 sm:p-5 min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400">Active Sources</p>
                    <p className="text-xl sm:text-2xl font-black text-white mt-1">
                        {connectedCount} / {visibleSources.length}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug break-words">Meta Ads, Google Ads &amp; Google Sheets</p>
                </div>
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] rounded-2xl sm:rounded-[20px] p-3.5 sm:p-5 min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400">Total Leads Received</p>
                    <p className="text-xl sm:text-2xl font-black text-emerald-400 mt-1">{totalReceived.toLocaleString()}</p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug break-words">Synced into CRM workspace leads</p>
                </div>
                <div className="h-full flex flex-col justify-between bg-[#1C1F26] border border-[#2D333B] rounded-2xl sm:rounded-[20px] p-3.5 sm:p-5 col-span-2 sm:col-span-1 min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400">New-Lead Automation Link</p>
                    <p className="text-base sm:text-lg font-black text-indigo-300 mt-1 break-words">
                        {leadAutomationConfig?.enabled ? 'Active' : 'Paused'} • {leadAutomationConfig?.channel}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug break-words">{leadAutomationConfig?.triggerEvent}</p>
                </div>
            </div>

            {/* 3 Retained Source Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                {visibleSources.map((src) => {
                    const visual = SOURCE_VISUALS[src.id] || {
                        icon: Megaphone,
                        iconBg: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
                    };
                    const IconComp = visual.icon;
                    const isSelected = activeSource?.id === src.id;

                    return (
                        <div
                            key={src.id}
                            className={`bg-[#1C1F26] rounded-2xl p-3.5 sm:p-4 border transition-colors flex flex-col justify-between gap-3 min-w-0 ${
                                isSelected
                                    ? 'border-[#8B5CF6] ring-1 ring-[#8B5CF6]/40'
                                    : 'border-[#2D333B] hover:border-[#4B5563]'
                            }`}
                        >
                            <div className="space-y-2.5 min-w-0">
                                {/* Compact Card Header: Icon + Title/Status Badge + Toggle */}
                                <div className="flex items-start justify-between gap-2.5 min-w-0">
                                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                        <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${visual.iconBg}`}>
                                            <IconComp size={19} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-[15px] font-bold text-white leading-snug break-words">{src.name}</h3>
                                            <span
                                                className={`inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                                    src.connected
                                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                        : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                                }`}
                                            >
                                                {src.connected ? 'Connected' : 'Disconnected'}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={src.enabled}
                                        aria-label={`Toggle ${src.name}`}
                                        onClick={() => {
                                            toggleLeadSource(src.id);
                                            toast.info(`${src.name} ${src.enabled ? 'disabled' : 'enabled'}.`);
                                        }}
                                        className={`w-11 h-6 rounded-full transition-colors relative shrink-0 mt-0.5 ${
                                            src.enabled ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'
                                        }`}
                                    >
                                        <div
                                            className={`absolute top-[2px] h-5 w-5 bg-white rounded-full transition-all shadow-sm ${
                                                src.enabled ? 'left-[22px]' : 'left-[2px]'
                                            }`}
                                        />
                                    </button>
                                </div>

                                <p className="text-xs text-slate-400 leading-relaxed break-words">
                                    {src.description}
                                </p>
                            </div>

                            <div className="pt-2.5 border-t border-[#2D333B]/50 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]">
                                    <span className="text-slate-400">
                                        Leads: <strong className="text-white font-semibold">{src.receivedCount}</strong>
                                    </span>
                                    <span className="text-slate-500">Sync: {src.lastSync}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveSourceId(src.id)}
                                    className={`w-full h-10 px-3.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center text-center ${
                                        isSelected
                                            ? 'bg-[#8B5CF6] text-white'
                                            : 'bg-[#111318] border border-[#2D333B] text-slate-300 hover:text-white hover:border-[#8B5CF6]'
                                    }`}
                                >
                                    {isSelected ? 'Configuring Source' : `Configure ${src.name}`}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Detail Configuration + Simulator + Automation Link */}
            {activeSource && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6">
                    {/* Left: Dummy Config Fields & Lead Field Mapping */}
                    <form
                        onSubmit={handleSaveConfig}
                        className="xl:col-span-7 bg-[#1C1F26] border border-[#2D333B] rounded-2xl sm:rounded-[20px] p-3.5 sm:p-6 space-y-4 sm:space-y-6 min-w-0"
                    >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#2D333B] pb-3.5 sm:pb-4">
                            <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                                <div className="h-9 w-9 rounded-xl bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25 flex items-center justify-center shrink-0">
                                    <Settings2 size={18} />
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-[15px] sm:text-[16px] font-bold text-white leading-snug">
                                        {activeSource.name} Configuration &amp; Field Mapping
                                    </h2>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Status: {activeSource.lastTestStatus} • Last sync {activeSource.lastSync}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleTestConnection}
                                disabled={testingId === activeSource.id}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111318] border border-[#2D333B] hover:border-emerald-500 text-xs font-bold text-emerald-300 transition-colors shrink-0"
                            >
                                {testingId === activeSource.id ? (
                                    <Loader2 size={13} className="animate-spin" />
                                ) : (
                                    <CheckCircle2 size={13} />
                                )}
                                <span>Test Connection</span>
                            </button>
                        </div>

                        {/* Dummy Config Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            {Object.entries(configDraft).map(([key, val]) => (
                                <div key={key} className="space-y-1 min-w-0">
                                    <label htmlFor={`cfg-${key}`} className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                                        {CONFIG_LABELS[key] || key}
                                    </label>
                                    <input
                                        id={`cfg-${key}`}
                                        type="text"
                                        value={val || ''}
                                        onChange={(e) =>
                                            setConfigDraft((prev) => ({ ...prev, [key]: e.target.value }))
                                        }
                                        className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3.5 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#8B5CF6]"
                                    />
                                </div>
                            ))}
                        </div>

                        {/* Field Mapping */}
                        <div className="space-y-2.5 sm:space-y-3 pt-2 border-t border-[#2D333B]">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                <h3 className="text-xs font-black uppercase tracking-widest text-white">
                                    Lead Field Mapping
                                </h3>
                                <span className="text-[11px] text-slate-400">Source Payload Key → CRM Field</span>
                            </div>
                            <div ref={mappingContainerRef} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                                {Object.entries(mappingDraft).map(([sourceField, crmField]) => {
                                    const isOpen = openMappingField === sourceField;
                                    const selectedLabel = CRM_TARGET_FIELDS.find((tf) => tf.value === crmField)?.label || crmField;
                                    return (
                                        <div
                                            key={sourceField}
                                            className={`relative p-2.5 sm:p-3 rounded-xl bg-[#111318] border border-[#2D333B] space-y-1.5 min-w-0 ${isOpen ? 'z-30' : ''}`}
                                        >
                                            <p className="text-[11px] font-mono text-indigo-300 break-words">{sourceField}</p>
                                            <button
                                                type="button"
                                                aria-label={`Map ${sourceField}`}
                                                aria-haspopup="listbox"
                                                aria-expanded={isOpen}
                                                onClick={() => setOpenMappingField((prev) => (prev === sourceField ? null : sourceField))}
                                                className="w-full min-h-[38px] bg-[#16181D] border border-[#2D333B] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#8B5CF6] flex items-center justify-between gap-2 text-left"
                                            >
                                                <span className="truncate min-w-0 flex-1">{selectedLabel}</span>
                                                <ChevronDown size={14} className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                                            </button>
                                            {isOpen && (
                                                <div
                                                    role="listbox"
                                                    className="absolute left-0 right-0 top-full mt-1 z-50 border border-slate-200 rounded-xl shadow-2xl p-1.5 text-xs space-y-0.5 max-h-60 overflow-y-auto"
                                                    style={{ backgroundColor: '#ffffff', background: '#ffffff' }}
                                                >
                                                    {CRM_TARGET_FIELDS.map((tf) => (
                                                        <button
                                                            key={tf.value}
                                                            type="button"
                                                            role="option"
                                                            aria-selected={crmField === tf.value}
                                                            onClick={() => {
                                                                setMappingDraft((prev) => ({
                                                                    ...prev,
                                                                    [sourceField]: tf.value,
                                                                }));
                                                                setOpenMappingField(null);
                                                            }}
                                                            className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors whitespace-normal break-words leading-snug ${
                                                                crmField === tf.value
                                                                    ? 'bg-blue-600 text-white font-semibold'
                                                                    : 'text-slate-700 hover:bg-slate-100'
                                                            }`}
                                                        >
                                                            {tf.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:justify-end pt-2">
                            <button
                                type="submit"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[42px] px-5 py-2.5 sm:py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-xs font-black uppercase tracking-widest text-white transition-colors"
                            >
                                <Save size={15} />
                                <span>Save {activeSource.name} Config</span>
                            </button>
                        </div>
                    </form>

                    {/* Right Column: New-Lead Automation Handoff Configuration */}
                    <div className="xl:col-span-5 space-y-4 sm:space-y-6 min-w-0">
                        {/* Client-facing incoming lead simulator & duplicate sample button commented out per client scope cleanup:
                        <form
                            onSubmit={handleSimulateIncoming}
                            className="bg-[#1C1F26] border border-[#2D333B] rounded-[20px] p-5 sm:p-6 space-y-4"
                        >
                            ...
                        </form>
                        */}

                        {/* New-Lead Automation Handoff Configuration */}
                        <div className="bg-[#16181D] border border-[#2D333B] rounded-2xl sm:rounded-[20px] p-3.5 sm:p-6 space-y-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                                    <div className="h-9 w-9 rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 flex items-center justify-center shrink-0 mt-0.5">
                                        <Bot size={18} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-sm font-bold text-white leading-snug">New-Lead Automation Handoff</h3>
                                        <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                            Automatic follow-up and agent assignment on incoming lead capture
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={Boolean(leadAutomationConfig?.enabled)}
                                    aria-label="Toggle new-lead automation trigger"
                                    onClick={() => {
                                        updateLeadAutomationConfig({ enabled: !leadAutomationConfig?.enabled });
                                        toast.success('New-lead automation handoff setting updated.');
                                    }}
                                    className={`w-11 h-6 rounded-full transition-colors relative shrink-0 mt-0.5 ${
                                        leadAutomationConfig?.enabled ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'
                                    }`}
                                >
                                    <div
                                        className={`absolute top-[2px] h-5 w-5 bg-white rounded-full transition-all shadow-sm ${
                                            leadAutomationConfig?.enabled ? 'left-[22px]' : 'left-[2px]'
                                        }`}
                                    />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                                        Trigger Rule
                                    </label>
                                    <select
                                        aria-label="Automation trigger rule"
                                        value={leadAutomationConfig?.triggerEvent || 'On New Lead Arrival'}
                                        onChange={(e) => updateLeadAutomationConfig({ triggerEvent: e.target.value })}
                                        className="w-full min-h-[38px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-1.5 text-xs text-white"
                                    >
                                        <option value="On New Lead Arrival">On New Lead Arrival</option>
                                        <option value="Qualified Leads Only">Qualified Leads Only</option>
                                        <option value="Ad Sources Only">Meta & Google Ads Only</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                                        Default Auto-Assignee
                                    </label>
                                    <select
                                        aria-label="Automation default assignee"
                                        value={leadAutomationConfig?.defaultAssigneeId || ''}
                                        onChange={(e) => updateLeadAutomationConfig({ defaultAssigneeId: e.target.value })}
                                        className="w-full min-h-[38px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-1.5 text-xs text-white"
                                    >
                                        <option value="">Unassigned Queue</option>
                                        {assignees.map((u) => (
                                            <option key={u.id} value={u.id}>
                                                {u.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[#2D333B]">
                                <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                                    <Zap size={12} className="text-amber-400 shrink-0" />
                                    E.164 normalization, consent logging &amp; deduplication active
                                </span>
                                <Link
                                    to={`/${rolePath}/sales-agent`}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1F26] border border-[#2D333B] hover:border-[#8B5CF6] text-xs font-bold text-indigo-300 transition-colors shrink-0"
                                >
                                    <span>Open Sales Agent UI</span>
                                    <ArrowUpRight size={13} />
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LeadSourceHub;
