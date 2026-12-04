import React from 'react';
import { createPortal } from 'react-dom';
import { 
    X, Zap, Clock, Users, FileText, CheckCircle2, 
    Play, Pause, Trash2, Edit3, ArrowRight, ShieldCheck 
} from 'lucide-react';
import useWhatsAppAutomationStore from '../../../store/useWhatsAppAutomationStore';
import WhatsAppTemplatePreview from '../templates/WhatsAppTemplatePreview';

const AutomationDetailsModal = () => {
    const { 
        isDetailsModalOpen, 
        selectedAutomation, 
        closeDetailsModal, 
        openBuilder, 
        openTestModal, 
        toggleStatus 
    } = useWhatsAppAutomationStore();

    if (!isDetailsModalOpen || !selectedAutomation) return null;

    const {
        id,
        name,
        description,
        type,
        triggerType,
        conditions = {},
        audienceConfig = {},
        templateName,
        templateCategory,
        templateSnapshot,
        schedule = {},
        status,
        stats = { totalRuns: 0, success: 0, failed: 0, skipped: 0 },
        createdAt
    } = selectedAutomation;

    return createPortal(
        <div
            className="glassmorphism-admin-root fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-[#0F2A4A]/35 sm:bg-[#0F2A4A]/18 backdrop-blur-md overflow-hidden"
            onClick={closeDetailsModal}
        >
            <div
                role="dialog"
                aria-modal="true"
                onClick={(e) => e.stopPropagation()}
                className="glass-modal-dialog bg-[#16181D] border border-[#2D333B] rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[88dvh] sm:max-h-[90dvh] overflow-hidden text-white"
            >
                {/* Header */}
                <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[#2D333B] bg-[#111318] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 text-[#8B5CF6] flex items-center justify-center font-bold shrink-0">
                            <Zap className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                <h2 className="text-[15px] sm:text-base font-bold text-white leading-snug break-words">{name}</h2>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border shrink-0 ${
                                    status === 'Active'
                                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                        : status === 'Paused'
                                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                            : status === 'Draft'
                                                ? 'bg-slate-700 text-slate-300 border-slate-600'
                                                : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                }`}>
                                    {status}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#1C1F26] text-slate-400 border border-[#2D333B] shrink-0">
                                    {type}
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1 sm:mt-0.5 leading-snug">{description || 'Automated customer trigger workflow.'}</p>
                        </div>

                        <button
                            type="button"
                            onClick={closeDetailsModal}
                            aria-label="Close automation details"
                            className="sm:hidden min-w-[40px] min-h-[40px] rounded-xl bg-[#1C1F26] border border-[#2D333B] flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-500 transition-colors shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
                        <button
                            type="button"
                            onClick={() => {
                                closeDetailsModal();
                                openTestModal(selectedAutomation);
                            }}
                            className="min-h-[42px] sm:min-h-0 justify-center whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-xs font-semibold text-white transition-all shadow-sm"
                        >
                            <Play className="w-3.5 h-3.5 shrink-0" />
                            Run Test
                        </button>

                        <button
                            type="button"
                            onClick={() => toggleStatus(id)}
                            className={`min-h-[42px] sm:min-h-0 justify-center whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                                status === 'Active'
                                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                    : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            }`}
                        >
                            {status === 'Active' ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <Play className="w-3.5 h-3.5 shrink-0" />}
                            {status === 'Active' ? 'Pause' : 'Resume'}
                        </button>

                        <button
                            type="button"
                            onClick={closeDetailsModal}
                            aria-label="Close automation details"
                            className="hidden sm:flex w-8 h-8 rounded-lg bg-[#1C1F26] border border-[#2D333B] items-center justify-center text-slate-400 hover:text-white hover:border-slate-500 transition-colors ml-2 shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 sm:space-y-6 flex-1 min-h-0 text-xs">
                    {/* Telemetry row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                        <div className="p-3 bg-[#111318] rounded-xl border border-[#2D333B] min-w-0">
                            <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Runs</span>
                            <p className="text-xl font-bold text-white mt-0.5">{stats.totalRuns}</p>
                            <span className="text-[11px] sm:text-[10px] text-slate-500">Evaluations</span>
                        </div>
                        <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 min-w-0">
                            <span className="text-[10px] text-emerald-400 uppercase font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 shrink-0" /> Successful
                            </span>
                            <p className="text-xl font-bold text-emerald-400 mt-0.5">{stats.success}</p>
                            <span className="text-[11px] sm:text-[10px] text-slate-400">Delivered</span>
                        </div>
                        <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 min-w-0">
                            <span className="text-[10px] text-amber-400 uppercase font-semibold flex items-center gap-1 leading-tight">
                                <ShieldCheck className="w-3 h-3 shrink-0" /> <span>Skipped (Duplicates)</span>
                            </span>
                            <p className="text-xl font-bold text-amber-400 mt-0.5">{stats.skipped}</p>
                            <span className="text-[11px] sm:text-[10px] text-slate-400">Prevented</span>
                        </div>
                        <div className="p-3 bg-rose-500/10 rounded-xl border border-rose-500/20 min-w-0">
                            <span className="text-[10px] text-rose-400 uppercase font-semibold block">Failed</span>
                            <p className="text-xl font-bold text-rose-400 mt-0.5">{stats.failed}</p>
                            <span className="text-[11px] sm:text-[10px] text-slate-400">Errors flagged</span>
                        </div>
                    </div>

                    {/* Rule Overview & Template Preview */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
                        <div className="p-3.5 sm:p-4 bg-[#111318] rounded-xl border border-[#2D333B] space-y-3 min-w-0">
                            <h4 className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                                <FileText className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
                                Trigger &amp; Schedule Details
                            </h4>
                            <div className="divide-y divide-[#2D333B]/50 space-y-1">
                                <div className="py-2 sm:py-1.5 flex items-start justify-between gap-3">
                                    <span className="text-slate-400 shrink-0">Trigger Type:</span>
                                    <span className="font-semibold text-white text-right break-words min-w-0">{triggerType}</span>
                                </div>
                                <div className="py-2 sm:py-1.5 flex items-start justify-between gap-3">
                                    <span className="text-slate-400 shrink-0">Target Group:</span>
                                    <span className="font-semibold text-white text-right break-words min-w-0">{audienceConfig.group || 'All Contacts'}</span>
                                </div>
                                <div className="py-2 sm:py-1.5 flex items-start justify-between gap-3">
                                    <span className="text-slate-400 shrink-0">Schedule Frequency:</span>
                                    <span className="font-semibold text-white text-right break-words min-w-0">{schedule.frequency || 'Event-driven'}</span>
                                </div>
                                <div className="py-2 sm:py-1.5 flex items-start justify-between gap-3">
                                    <span className="text-slate-400 shrink-0">Timezone:</span>
                                    <span className="font-semibold text-white text-right break-words min-w-0">{schedule.timezone || 'GMT+5:30 (IST)'}</span>
                                </div>
                                <div className="py-2 sm:py-1.5 flex items-start justify-between gap-3">
                                    <span className="text-slate-400 shrink-0">Next Occurrence:</span>
                                    <span className="font-semibold text-[#8B5CF6] font-mono text-right break-words min-w-0">{schedule.nextExecutionAt || 'On Trigger'}</span>
                                </div>
                                <div className="py-2 sm:py-1.5 flex items-start justify-between gap-3">
                                    <span className="text-slate-400 shrink-0">Template Used:</span>
                                    <span className="font-semibold text-[#25D366] text-right break-words min-w-0">{templateName} ({templateCategory})</span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3 min-w-0">
                            <h4 className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                                <FileText className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                                Message Template Preview
                            </h4>
                            <WhatsAppTemplatePreview
                                template={templateSnapshot || {
                                    header: 'Automated Notice',
                                    body: 'Standard automated trigger message.'
                                }}
                            />
                        </div>
                    </div>
                </div>

                <div className="px-4 py-3 sm:px-6 border-t border-[#2D333B] bg-[#111318] flex items-center justify-between gap-3 text-xs text-slate-500 shrink-0">
                    <span className="min-w-0 leading-snug">ID: <strong className="font-mono text-slate-400">{id}</strong> &bull; Created {new Date(createdAt).toLocaleDateString()}</span>
                    <button
                        type="button"
                        onClick={closeDetailsModal}
                        className="min-h-[42px] sm:min-h-0 px-4 py-2 sm:py-1.5 rounded-xl bg-[#1C1F26] border border-[#2D333B] text-slate-300 hover:text-white shrink-0 font-semibold sm:font-normal"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default AutomationDetailsModal;
