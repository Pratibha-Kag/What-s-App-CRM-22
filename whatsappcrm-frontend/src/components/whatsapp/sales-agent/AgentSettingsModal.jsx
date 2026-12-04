import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
    X, Keyboard, Image as ImageIcon, BrainCircuit, 
    Languages, Check, CheckCircle2, AlertTriangle, ShieldCheck 
} from 'lucide-react';
import useWhatsAppSalesAgentStore from '../../../store/useWhatsAppSalesAgentStore';

const AgentSettingsModal = () => {
    const { 
        activeConfigModal, 
        closeConfigModal, 
        config, 
        updateConfig 
    } = useWhatsAppSalesAgentStore();

    // Map modal types to tabs
    const validModals = ['messageFormat', 'imageRecognition', 'businessInfo', 'language'];
    const isOpen = validModals.includes(activeConfigModal);

    const [activeTab, setActiveTab] = useState('messageFormat');
    const [formData, setFormData] = useState({ ...config });
    const [feedback, setFeedback] = useState(null);

    useEffect(() => {
        if (isOpen) {
            setActiveTab(activeConfigModal);
            setFormData({ ...config });
        }
    }, [activeConfigModal, isOpen, config]);

    if (!isOpen) return null;

    const handleSave = (e) => {
        e.preventDefault();
        updateConfig(formData);
        setFeedback({ type: 'success', text: 'Agent settings updated successfully!' });
        setTimeout(() => {
            setFeedback(null);
            closeConfigModal();
        }, 1000);
    };

    const SECTION_META = {
        messageFormat: {
            title: 'Message Format & Instructions',
            subtitle: 'Configure response length, friendly emojis, and demo booking link behavior.',
            icon: Keyboard,
            iconColor: 'text-purple-400'
        },
        imageRecognition: {
            title: 'Image Recognition',
            subtitle: 'Configure simulated visual document OCR and sandbox screenshot processing.',
            icon: ImageIcon,
            iconColor: 'text-amber-400'
        },
        businessInfo: {
            title: 'Business Information & Hours',
            subtitle: 'Configure industry, support contact details, operating hours, and pricing summary.',
            icon: BrainCircuit,
            iconColor: 'text-blue-400'
        },
        language: {
            title: 'Language to Use',
            subtitle: 'Configure primary conversation language and automatic inbound language detection.',
            icon: Languages,
            iconColor: 'text-emerald-400'
        }
    };

    const currentSection = SECTION_META[activeTab] || SECTION_META.messageFormat;
    const HeaderIcon = currentSection.icon;

    return createPortal(
        <div className="glassmorphism-admin-root fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-[#0F2A4A]/18 backdrop-blur-md animate-fade-in overflow-hidden">
            <div className="glass-modal-dialog bg-[#16181D] border border-[#2D333B] w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden">
                
                {/* Header */}
                <div className="p-3.5 sm:p-5 border-b border-[#2D333B] flex items-start sm:items-center justify-between gap-3 bg-[#1C1F26] shrink-0">
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className={`p-2.5 rounded-xl bg-[#111318] border border-[#2D333B] shrink-0 ${currentSection.iconColor}`}>
                            <HeaderIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm sm:text-base font-bold text-white flex flex-wrap items-center gap-2 leading-snug">
                                <span>{currentSection.title}</span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/30 shrink-0">
                                    Interactive
                                </span>
                            </h2>
                            <p className="text-xs text-slate-400 mt-1 leading-relaxed break-words">
                                {currentSection.subtitle}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={closeConfigModal}
                        aria-label="Close modal"
                        className="min-w-[44px] min-h-[44px] -mr-1.5 -mt-1 sm:mt-0 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-[#2D333B] transition-colors shrink-0"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Form Content */}
                <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0 overflow-hidden bg-[#16181D]">
                    <div className="p-3.5 sm:p-5 overflow-y-auto overscroll-contain space-y-4 flex-1 min-h-0">
                    {feedback && (
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span className="break-words">{feedback.text}</span>
                        </div>
                    )}

                    {/* TAB 1: MESSAGE FORMAT */}
                    {activeTab === 'messageFormat' && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="block text-xs font-semibold text-slate-300">Response Length Preference</label>
                                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 sm:gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({
                                            ...formData,
                                            messageFormat: { ...formData.messageFormat, maxLength: 'concise' }
                                        })}
                                        className={`p-3 sm:p-3.5 rounded-xl border text-left min-w-0 transition-colors ${
                                            formData.messageFormat?.maxLength === 'concise'
                                                ? 'bg-[#1C1F26] border-[#8B5CF6] text-white'
                                                : 'bg-[#111318] border-[#2D333B] text-slate-400 hover:text-white'
                                        }`}
                                    >
                                        <p className="text-xs font-bold leading-snug">Concise &amp; Crisp</p>
                                        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">1 to 2 direct bullet points.</p>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({
                                            ...formData,
                                            messageFormat: { ...formData.messageFormat, maxLength: 'detailed' }
                                        })}
                                        className={`p-3 sm:p-3.5 rounded-xl border text-left min-w-0 transition-colors ${
                                            formData.messageFormat?.maxLength === 'detailed'
                                                ? 'bg-[#1C1F26] border-[#8B5CF6] text-white'
                                                : 'bg-[#111318] border-[#2D333B] text-slate-400 hover:text-white'
                                        }`}
                                    >
                                        <p className="text-xs font-bold leading-snug">Detailed &amp; Consultative</p>
                                        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">3 to 4 points with call-to-actions.</p>
                                    </button>
                                </div>
                            </div>

                            <div className="p-3.5 sm:p-4 bg-[#111318] rounded-xl border border-[#2D333B] space-y-3">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-white leading-snug">Include Friendly Emojis</p>
                                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">Adds warmth and conversational tone to WhatsApp replies.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({
                                            ...formData,
                                            messageFormat: { ...formData.messageFormat, includeEmoji: !formData.messageFormat?.includeEmoji }
                                        })}
                                        className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                                            formData.messageFormat?.includeEmoji ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'
                                        }`}
                                    >
                                        <div className={`absolute top-[2px] h-4 w-4 bg-white rounded-full transition-all shadow-sm ${
                                            formData.messageFormat?.includeEmoji ? 'left-[22px]' : 'left-[2px]'
                                        }`} />
                                    </button>
                                </div>

                                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#2D333B]/70">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-white leading-snug">Auto-Attach Demo Booking Link</p>
                                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">Inserts calendar booking link when user asks for walkthrough.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({
                                            ...formData,
                                            messageFormat: { ...formData.messageFormat, includeDemoLink: !formData.messageFormat?.includeDemoLink }
                                        })}
                                        className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                                            formData.messageFormat?.includeDemoLink ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'
                                        }`}
                                    >
                                        <div className={`absolute top-[2px] h-4 w-4 bg-white rounded-full transition-all shadow-sm ${
                                            formData.messageFormat?.includeDemoLink ? 'left-[22px]' : 'left-[2px]'
                                        }`} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: BUSINESS INFORMATION */}
                    {activeTab === 'businessInfo' && (
                        <div className="space-y-3.5 sm:space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                <div className="space-y-1.5 min-w-0">
                                    <label className="block text-xs font-semibold text-slate-300">Industry / Vertical</label>
                                    <input
                                        type="text"
                                        value={formData.businessInfo?.industry || ''}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            businessInfo: { ...formData.businessInfo, industry: e.target.value }
                                        })}
                                        className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 sm:px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                                    />
                                </div>
                                <div className="space-y-1.5 min-w-0">
                                    <label className="block text-xs font-semibold text-slate-300">Support Email</label>
                                    <input
                                        type="email"
                                        value={formData.businessInfo?.supportEmail || ''}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            businessInfo: { ...formData.businessInfo, supportEmail: e.target.value }
                                        })}
                                        className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 sm:px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                <div className="space-y-1.5 min-w-0">
                                    <label className="block text-xs font-semibold text-slate-300">Support Phone</label>
                                    <input
                                        type="text"
                                        value={formData.businessInfo?.supportPhone || ''}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            businessInfo: { ...formData.businessInfo, supportPhone: e.target.value }
                                        })}
                                        className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 sm:px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                                    />
                                </div>
                                <div className="space-y-1.5 min-w-0">
                                    <label className="block text-xs font-semibold text-slate-300">Operating Hours</label>
                                    <input
                                        type="text"
                                        value={formData.businessInfo?.workingHours || ''}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            businessInfo: { ...formData.businessInfo, workingHours: e.target.value }
                                        })}
                                        className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 sm:px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5 min-w-0">
                                <label className="block text-xs font-semibold text-slate-300">Pricing Summary for AI</label>
                                <textarea
                                    rows={3}
                                    value={formData.businessInfo?.pricingSummary || ''}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        businessInfo: { ...formData.businessInfo, pricingSummary: e.target.value }
                                    })}
                                    className="w-full bg-[#111318] border border-[#2D333B] rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#8B5CF6] resize-none leading-relaxed"
                                />
                            </div>
                        </div>
                    )}

                    {/* TAB 3: LANGUAGE TO USE */}
                    {activeTab === 'language' && (
                        <div className="space-y-3.5 sm:space-y-4">
                            <div className="space-y-1.5 min-w-0">
                                <label className="block text-xs font-semibold text-slate-300">Primary Conversation Language</label>
                                <select
                                    value={formData.responseLanguage || 'English (Global)'}
                                    onChange={(e) => setFormData({ ...formData, responseLanguage: e.target.value })}
                                    className="w-full min-h-[42px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 sm:px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#8B5CF6]"
                                >
                                    <option value="English (Global)">English (Global)</option>
                                    <option value="Hindi">Hindi (Official)</option>
                                    <option value="Hinglish">Hinglish (Colloquial Conversational)</option>
                                    <option value="Spanish">Spanish</option>
                                    <option value="Arabic">Arabic</option>
                                </select>
                            </div>

                            <div className="p-3.5 sm:p-4 bg-[#111318] rounded-xl border border-[#2D333B] flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-white leading-snug">Auto-Detect Inbound Language</p>
                                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">If client messages in Hindi or Hinglish, agent automatically matches language.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFormData({
                                        ...formData,
                                        autoDetectLanguage: !formData.autoDetectLanguage
                                    })}
                                    className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                                        formData.autoDetectLanguage ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'
                                    }`}
                                >
                                    <div className={`absolute top-[2px] h-4 w-4 bg-white rounded-full transition-all shadow-sm ${
                                        formData.autoDetectLanguage ? 'left-[22px]' : 'left-[2px]'
                                    }`} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* TAB 4: IMAGE RECOGNITION (SIMULATED CAPABILITY) */}
                    {activeTab === 'imageRecognition' && (
                        <div className="space-y-3.5 sm:space-y-4">
                            <div className="p-3.5 sm:p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2">
                                <div className="flex items-start sm:items-center gap-2 text-amber-400 text-xs font-bold">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                                    <span className="leading-snug break-words">Simulated Capability — Requires Client Confirmation</span>
                                </div>
                                <p className="text-[11px] text-slate-300 leading-relaxed break-words">
                                    Visual image recognition (e.g. analyzing screenshots, payment receipts, prescription slips sent by customers) is currently running in a simulated sandbox. Live visual model processing requires dedicated cloud GPU vision quota and client confirmation before production activation.
                                </p>
                            </div>

                            <div className="p-3.5 sm:p-4 bg-[#111318] rounded-xl border border-[#2D333B] flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-white leading-snug">Sandbox Image Processing (Demo)</p>
                                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">Allows customer to attach sample demo images in the conversation preview.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFormData({
                                        ...formData,
                                        imageRecognition: { ...formData.imageRecognition, enabled: !formData.imageRecognition?.enabled }
                                    })}
                                    className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                                        formData.imageRecognition?.enabled ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'
                                    }`}
                                >
                                    <div className={`absolute top-[2px] h-4 w-4 bg-white rounded-full transition-all shadow-sm ${
                                        formData.imageRecognition?.enabled ? 'left-[22px]' : 'left-[2px]'
                                    }`} />
                                </button>
                            </div>
                        </div>
                    )}
                    </div>

                    {/* Footer Actions */}
                    <div className="p-3.5 sm:px-5 sm:py-4 flex flex-col-reverse min-[360px]:flex-row items-stretch min-[360px]:items-center justify-end gap-2.5 sm:gap-3 border-t border-[#2D333B] bg-[#16181D] shrink-0">
                        <button
                            type="button"
                            onClick={closeConfigModal}
                            className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-[#111318] border border-[#2D333B] transition-colors text-center"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] transition-colors shadow-lg shadow-[#8B5CF6]/20 flex items-center justify-center gap-2"
                        >
                            <Check className="w-4 h-4" />
                            Save Settings
                        </button>
                    </div>
                </form>

            </div>
        </div>,
        document.body
    );
};

export default AgentSettingsModal;
