import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
    X, Sparkles, BrainCircuit, Check, CheckCircle2, 
    Zap, AlertTriangle, ShieldCheck, RefreshCw, Cpu, ChevronDown 
} from 'lucide-react';
import useWhatsAppSalesAgentStore from '../../../store/useWhatsAppSalesAgentStore';

const ResponsiveSelect = ({ id, value, options, onChange, mono = false, ariaLabel }) => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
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

    const selected = options.find((opt) => opt.value === value) || options[0];

    return (
        <div ref={containerRef} className="relative w-full min-w-0">
            <button
                id={id}
                type="button"
                aria-label={ariaLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full min-h-[42px] bg-[#111318] border rounded-xl px-3.5 py-2.5 text-xs text-slate-200 flex items-center justify-between gap-2.5 text-left transition-colors focus:outline-none ${
                    open ? 'border-purple-500' : 'border-[#2D333B] hover:border-slate-600'
                } ${mono ? 'font-mono' : ''}`}
            >
                <span className="min-w-0 flex-1 break-words leading-snug text-slate-200">
                    {selected ? selected.triggerLabel || selected.label : ''}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180 text-purple-400' : ''}`} />
            </button>

            {open && (
                <ul
                    role="listbox"
                    aria-labelledby={id}
                    className="mt-1.5 w-full max-w-full bg-[#111318] border border-[#2D333B] rounded-xl shadow-xl overflow-y-auto max-h-56 divide-y divide-[#2D333B]/60"
                >
                    {options.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                            <li key={opt.value} role="option" aria-selected={isSelected}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange(opt.value);
                                        setOpen(false);
                                    }}
                                    className={`w-full px-3.5 py-2.5 text-left text-xs flex items-start justify-between gap-2.5 transition-colors ${
                                        isSelected
                                            ? 'bg-purple-500/15 text-slate-200'
                                            : 'text-slate-300 hover:bg-[#1C1F26] hover:text-slate-200'
                                    }`}
                                >
                                    <div className="min-w-0 flex-1">
                                        <span className={`block break-words leading-snug ${mono ? 'font-mono font-semibold' : 'font-medium'}`}>
                                            {opt.label}
                                        </span>
                                        {opt.description && (
                                            <span className="block text-[11px] text-slate-400 mt-0.5 break-words leading-relaxed">
                                                {opt.description}
                                            </span>
                                        )}
                                    </div>
                                    {isSelected && <Check className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};

const ProviderConfigModal = () => {
    const { 
        activeConfigModal, 
        closeConfigModal, 
        config, 
        providers, 
        updateConfig, 
        updateProviderModel,
        simulateConnectionTest,
        connectionTesting,
        connectionTestResult
    } = useWhatsAppSalesAgentStore();

    const [formConfig, setFormConfig] = useState({ ...config });
    const [selectedProviderId, setSelectedProviderId] = useState(config.selectedProvider || 'chatgpt');
    const [feedback, setFeedback] = useState(null);

    if (activeConfigModal !== 'provider') return null;

    const currentProvider = providers[selectedProviderId] || providers.chatgpt;

    const handleModelChange = (modelId) => {
        updateProviderModel(selectedProviderId, modelId);
    };

    const handleTestPing = async () => {
        const res = await simulateConnectionTest(selectedProviderId);
        if (res) {
            setFeedback({ type: 'success', text: res.message });
            setTimeout(() => setFeedback(null), 4000);
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        updateConfig({
            ...formConfig,
            selectedProvider: selectedProviderId
        });
        setFeedback({ type: 'success', text: 'AI Provider configuration updated & saved successfully!' });
        setTimeout(() => {
            setFeedback(null);
            closeConfigModal();
        }, 1000);
    };

    return createPortal(
        <div className="glassmorphism-admin-root fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-[#0F2A4A]/18 backdrop-blur-md animate-fade-in overflow-hidden">
            <div className="glass-modal-dialog bg-[#16181D] border border-[#2D333B] w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden">
                
                {/* Header */}
                <div className="p-3.5 sm:p-5 border-b border-[#2D333B] flex items-start sm:items-center justify-between gap-3 bg-[#1C1F26] shrink-0">
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 shrink-0">
                            <Cpu className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm sm:text-base font-bold text-white flex flex-wrap items-center gap-2 leading-snug">
                                <span>AI Provider Configuration</span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30 shrink-0">
                                    Simulated Sandbox
                                </span>
                            </h2>
                            <p className="text-xs text-slate-400 mt-1 leading-relaxed break-words">
                                Configure OpenAI ChatGPT or Moonshot Kimi AI reasoning models.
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

                <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0 overflow-hidden bg-[#16181D]">
                    <div className="p-3.5 sm:p-5 overflow-y-auto overscroll-contain space-y-4 flex-1 min-h-0">
                    {feedback && (
                        <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                            feedback.type === 'success' 
                                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
                                : 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                        }`}>
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span className="break-words">{feedback.text}</span>
                        </div>
                    )}

                    {/* Provider Select Cards */}
                    <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-300">Select AI Provider</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {/* ChatGPT Option */}
                            <button
                                type="button"
                                onClick={() => setSelectedProviderId('chatgpt')}
                                className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all relative flex flex-col justify-between min-w-0 ${
                                    selectedProviderId === 'chatgpt'
                                        ? 'bg-[#1C1F26] border-[#10A37F] shadow-lg shadow-[#10A37F]/10'
                                        : 'bg-[#111318] border-[#2D333B] hover:border-slate-600'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Sparkles className="w-4 h-4 text-[#10A37F] shrink-0" />
                                        <span className="text-xs font-bold text-white truncate">OpenAI ChatGPT</span>
                                    </div>
                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${selectedProviderId === 'chatgpt' ? 'bg-[#10A37F]' : 'bg-slate-700'}`} />
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed break-words">
                                    High-accuracy reasoning with GPT-4o. Best for consultative sales.
                                </p>
                            </button>

                            {/* Kimi Option */}
                            <button
                                type="button"
                                onClick={() => setSelectedProviderId('kimi')}
                                className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all relative flex flex-col justify-between min-w-0 ${
                                    selectedProviderId === 'kimi'
                                        ? 'bg-[#1C1F26] border-[#6366F1] shadow-lg shadow-[#6366F1]/10'
                                        : 'bg-[#111318] border-[#2D333B] hover:border-slate-600'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <BrainCircuit className="w-4 h-4 text-[#6366F1] shrink-0" />
                                        <span className="text-xs font-bold text-white truncate">Moonshot Kimi</span>
                                    </div>
                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${selectedProviderId === 'kimi' ? 'bg-[#6366F1]' : 'bg-slate-700'}`} />
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed break-words">
                                    Long-context bilingual reasoning with Kimi k1.5. Ideal for complex documents.
                                </p>
                            </button>
                        </div>
                    </div>

                    {/* Model Selection Dropdown */}
                    <div className="space-y-1.5 min-w-0">
                        <label htmlFor="provider-model-select" className="block text-xs font-semibold text-slate-300 break-words">
                            Simulated Model Engine ({currentProvider.name})
                        </label>
                        <ResponsiveSelect
                            id="provider-model-select"
                            ariaLabel={`Simulated Model Engine (${currentProvider.name})`}
                            mono
                            value={currentProvider.selectedModel}
                            onChange={handleModelChange}
                            options={(currentProvider.models || []).map((m) => ({
                                value: m.id,
                                label: m.name,
                                description: m.description,
                                triggerLabel: `${m.name} — ${m.description}`,
                            }))}
                        />
                    </div>

                    {/* Agent Display Name & Business Name */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div className="space-y-1.5 min-w-0">
                            <label className="block text-xs font-semibold text-slate-300">Agent Display Name</label>
                            <input
                                type="text"
                                value={formConfig.agentDisplayName || ''}
                                onChange={(e) => setFormConfig({ ...formConfig, agentDisplayName: e.target.value })}
                                placeholder="e.g. Aria - AI Sales Specialist"
                                className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>
                        <div className="space-y-1.5 min-w-0">
                            <label className="block text-xs font-semibold text-slate-300">Business Name</label>
                            <input
                                type="text"
                                value={formConfig.businessName || ''}
                                onChange={(e) => setFormConfig({ ...formConfig, businessName: e.target.value })}
                                placeholder="e.g. WhatsApp CRM Enterprise"
                                className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
                            />
                        </div>
                    </div>

                    {/* Response Tone & Language */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div className="space-y-1.5 min-w-0">
                            <label htmlFor="provider-tone-select" className="block text-xs font-semibold text-slate-300">Response Tone</label>
                            <ResponsiveSelect
                                id="provider-tone-select"
                                ariaLabel="Response Tone"
                                value={formConfig.responseTone || 'Consultative & Solution-focused'}
                                onChange={(val) => setFormConfig({ ...formConfig, responseTone: val })}
                                options={[
                                    { value: 'Consultative & Solution-focused', label: 'Consultative & Solution-focused' },
                                    { value: 'Professional & Courteous', label: 'Professional & Courteous' },
                                    { value: 'Friendly & Conversational', label: 'Friendly & Conversational' },
                                    { value: 'Urgent & Promotional', label: 'Urgent & Promotional' },
                                ]}
                            />
                        </div>
                        <div className="space-y-1.5 min-w-0">
                            <label htmlFor="provider-language-select" className="block text-xs font-semibold text-slate-300">Preferred Language</label>
                            <ResponsiveSelect
                                id="provider-language-select"
                                ariaLabel="Preferred Language"
                                value={formConfig.responseLanguage || 'English (Global)'}
                                onChange={(val) => setFormConfig({ ...formConfig, responseLanguage: val })}
                                options={[
                                    { value: 'English (Global)', label: 'English (Global)' },
                                    { value: 'Hindi', label: 'Hindi' },
                                    { value: 'Hinglish', label: 'Hinglish (Colloquial)' },
                                    { value: 'Spanish', label: 'Spanish' },
                                    { value: 'Arabic', label: 'Arabic' },
                                ]}
                            />
                        </div>
                    </div>

                    {/* System Instructions / Prompt Guidelines */}
                    <div className="space-y-1.5 min-w-0">
                        <label className="text-xs font-semibold text-slate-300 flex flex-wrap items-center justify-between gap-1.5">
                            <span>Business Instructions &amp; System Prompt</span>
                            <span className="text-[10px] text-slate-500">Guides AI sales answers</span>
                        </label>
                        <textarea
                            rows={3}
                            value={formConfig.systemInstructions || ''}
                            onChange={(e) => setFormConfig({ ...formConfig, systemInstructions: e.target.value })}
                            placeholder="Enter behavioral guidelines for the AI assistant..."
                            className="w-full bg-[#111318] border border-[#2D333B] rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none leading-relaxed"
                        />
                    </div>

                    {/* Simulated Connection Diagnostic Box */}
                    <div className="p-3.5 sm:p-4 bg-[#111318] rounded-xl border border-[#2D333B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <span className="text-[10px] text-slate-500 uppercase font-bold block">API Gateway Sandbox</span>
                            <p className="text-xs text-slate-300 font-mono mt-0.5 break-words [overflow-wrap:anywhere]">
                                {currentProvider.endpoint}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleTestPing}
                            disabled={connectionTesting}
                            className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1C1F26] text-purple-400 border border-purple-500/30 hover:bg-purple-500/10 flex items-center justify-center gap-1.5 shrink-0"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${connectionTesting ? 'animate-spin' : ''}`} />
                            {connectionTesting ? 'Testing...' : 'Test Connection'}
                        </button>
                    </div>
                    </div>

                    {/* Actions */}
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
                            className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 transition-colors shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2"
                        >
                            <Check className="w-4 h-4" />
                            Save Provider Settings
                        </button>
                    </div>
                </form>

            </div>
        </div>,
        document.body
    );
};

export default ProviderConfigModal;
