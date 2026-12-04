import React from 'react';
import { createPortal } from 'react-dom';
import { X, History, Sparkles, BrainCircuit, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import useWhatsAppSalesAgentStore from '../../../store/useWhatsAppSalesAgentStore';

const ActivityDetailModal = () => {
    const { selectedActivityForDetail, setSelectedActivityForDetail } = useWhatsAppSalesAgentStore();

    if (!selectedActivityForDetail) return null;

    const act = selectedActivityForDetail;
    const isKimi = act.provider?.includes('Kimi');

    return createPortal(
        <div className="glassmorphism-admin-root fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-[#0F2A4A]/18 backdrop-blur-md animate-fade-in overflow-hidden">
            <div className="glass-modal-dialog bg-[#16181D] border border-[#2D333B] w-full max-w-lg rounded-2xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden">
                
                {/* Header */}
                <div className="p-3.5 sm:p-5 border-b border-[#2D333B]/70 flex items-center justify-between gap-3 bg-[#1C1F26] shrink-0">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shrink-0">
                            <History className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm sm:text-base font-bold text-white flex flex-wrap items-center gap-2 break-words">
                                Activity Record #{act.id}
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5 break-words">{new Date(act.timestamp).toLocaleString()}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSelectedActivityForDetail(null)}
                        aria-label="Close modal"
                        className="min-w-[44px] min-h-[44px] -mr-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-[#2D333B] transition-colors shrink-0"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-3.5 sm:p-5 space-y-2.5 sm:space-y-3 bg-[#16181D] overflow-y-auto overscroll-contain flex-1 min-h-0">
                    <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                        <div className="p-3 sm:p-3.5 bg-[#111318] rounded-xl border border-[#2D333B]/80 min-w-0">
                            <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold block">Activity Type</span>
                            <p className="text-white font-semibold mt-1 break-words leading-snug">{act.activityType}</p>
                        </div>
                        <div className="p-3 sm:p-3.5 bg-[#111318] rounded-xl border border-[#2D333B]/80 min-w-0">
                            <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold block">Status</span>
                            <p className="text-emerald-400 font-semibold mt-1 break-words leading-snug">{act.status}</p>
                        </div>
                    </div>

                    <div className="p-3 sm:p-3.5 bg-[#111318] rounded-xl border border-[#2D333B]/80 text-xs space-y-1 min-w-0">
                        <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold block">AI Provider Engine</span>
                        <div className="flex flex-wrap items-center gap-2 font-bold text-white pt-0.5 min-w-0 break-words">
                            {isKimi ? (
                                <BrainCircuit className="w-4 h-4 text-[#6366F1] shrink-0" />
                            ) : (
                                <Sparkles className="w-4 h-4 text-[#10A37F] shrink-0" />
                            )}
                            <span className="break-words min-w-0">{act.provider}</span>
                        </div>
                    </div>

                    <div className="p-3 sm:p-3.5 bg-[#111318] rounded-xl border border-[#2D333B]/80 text-xs space-y-1 min-w-0">
                        <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold block">Conversation / Context</span>
                        <p className="text-white font-semibold pt-0.5 break-words [overflow-wrap:anywhere]">{act.conversationName}</p>
                    </div>

                    <div className="p-3 sm:p-3.5 bg-[#111318] rounded-xl border border-[#2D333B]/80 text-xs space-y-1 min-w-0">
                        <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold block">Activity Log Details</span>
                        <p className="text-slate-300 leading-relaxed pt-0.5 break-words [overflow-wrap:anywhere] whitespace-pre-wrap">{act.details}</p>
                    </div>

                    <div className="pt-1 sm:pt-2 flex justify-end">
                        <button
                            type="button"
                            onClick={() => setSelectedActivityForDetail(null)}
                            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:text-white bg-[#1C1F26] hover:bg-[#2D333B] border border-[#2D333B] transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>

            </div>
        </div>,
        document.body
    );
};

export default ActivityDetailModal;
