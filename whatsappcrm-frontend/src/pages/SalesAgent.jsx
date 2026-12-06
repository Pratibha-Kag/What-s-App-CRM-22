import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
    Keyboard, Image as ImageIcon, BrainCircuit, Languages, 
    ChevronRight, Sparkles, Send, RefreshCcw, Paperclip, 
    Check, Cpu, Sliders, History, AlertTriangle, CheckCircle2, 
    Clock, Zap, Eye, Search, Filter, ShieldCheck, ArrowUpRight 
} from 'lucide-react';
import useWhatsAppSalesAgentStore from '../store/useWhatsAppSalesAgentStore';
import ProviderConfigModal from '../components/whatsapp/sales-agent/ProviderConfigModal';
import AgentSettingsModal from '../components/whatsapp/sales-agent/AgentSettingsModal';
import ActivityDetailModal from '../components/whatsapp/sales-agent/ActivityDetailModal';

const SalesAgent = () => {
    const {
        config,
        providers,
        chatMessages,
        activityHistory,
        isTyping,
        activitySearchQuery,
        activityFilter,
        connectionTesting,
        connectionTestResult,
        fetchAiAgent,
        toggleAgent,
        toggleAutomation,
        selectProvider,
        sendUserMessage,
        resetConversation,
        openConfigModal,
        setSelectedActivityForDetail,
        setActivitySearchQuery,
        setActivityFilter,
        simulateConnectionTest,
        updateConfig,
        addKnowledgeItem,
        removeKnowledgeItem,
        getDashboardStats
    } = useWhatsAppSalesAgentStore();

    const [kbTitle, setKbTitle] = useState('');
    const [kbType, setKbType] = useState('FAQ');
    const [kbContent, setKbContent] = useState('');

    const [userInput, setUserInput] = useState('');
    const [actionNotice, setActionNotice] = useState(null);
    const chatEndRef = useRef(null);

    const stats = getDashboardStats();
    const activeProvider = providers[config.selectedProvider] || providers.chatgpt;

    useEffect(() => {
        fetchAiAgent();
    }, [fetchAiAgent]);

    // Scroll to bottom of chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages, isTyping]);

    const handleSendMessage = (e) => {
        if (e) e.preventDefault();
        const trimmed = userInput.trim();
        if (!trimmed) return;
        sendUserMessage(trimmed);
        setUserInput('');
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleQuickPrompt = (promptText) => {
        sendUserMessage(promptText);
    };

    const handleTestConnection = async (pId) => {
        const res = await simulateConnectionTest(pId);
        if (res) {
            setActionNotice({ type: 'success', text: res.message });
            setTimeout(() => setActionNotice(null), 4000);
        }
    };

    const handleAttachImageNotice = () => {
        setActionNotice({
            type: 'info',
            text: 'Visual image attachment is running in sandbox mode. Multimodal vision processing requires dedicated cloud GPU vision quota.'
        });
        setTimeout(() => setActionNotice(null), 5000);
    };

    // Filtered activity history
    const filteredActivities = useMemo(() => {
        return (activityHistory || []).filter(act => {
            if (activitySearchQuery.trim()) {
                const q = activitySearchQuery.toLowerCase();
                const matchName = (act.conversationName || '').toLowerCase().includes(q);
                const matchDetails = (act.details || '').toLowerCase().includes(q);
                const matchId = (act.id || '').toLowerCase().includes(q);
                if (!matchName && !matchDetails && !matchId) return false;
            }

            if (activityFilter !== 'all') {
                if (act.activityType !== activityFilter) return false;
            }

            return true;
        });
    }, [activityHistory, activitySearchQuery, activityFilter]);

    return (
        <div className="flex flex-col min-h-screen bg-[#111318] text-white p-3 sm:p-6 space-y-4 sm:space-y-6 w-full min-w-0 overflow-x-hidden">
            
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-b border-[#1E232B] pb-4">
                <div className="min-w-0">
                    <h1 className="text-xl sm:text-[22px] font-bold flex items-center gap-2 flex-wrap leading-tight">
                        <Sparkles className="w-5 h-5 text-[#8B5CF6] shrink-0" />
                        <span>Sales Agent</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/30 shrink-0">
                            AI Assistant • Simulated
                        </span>
                    </h1>
                    <p className="text-xs sm:text-[13px] text-slate-400 mt-1 leading-relaxed break-words">
                        Configure your AI sales assistant powered by OpenAI ChatGPT or Moonshot Kimi.
                    </p>
                </div>

                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
                    <button
                        type="button"
                        onClick={() => openConfigModal('provider')}
                        className="w-full sm:w-auto h-full min-h-[42px] px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] transition-colors shadow-lg shadow-[#8B5CF6]/20 flex items-center justify-center gap-1.5 text-center leading-tight"
                    >
                        <Cpu className="w-3.5 h-3.5 shrink-0" />
                        <span>Configure AI Engine</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTestConnection(config.selectedProvider)}
                        disabled={connectionTesting}
                        className="w-full sm:w-auto h-full min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-[#1C1F26] border border-[#2D333B] hover:border-[#8B5CF6]/40 transition-all flex items-center justify-center gap-1.5 text-center leading-tight"
                    >
                        <Zap className={`w-3.5 h-3.5 shrink-0 ${connectionTesting ? 'animate-spin text-purple-400' : 'text-purple-400'}`} />
                        <span>{connectionTesting ? 'Testing...' : 'Test Connection'}</span>
                    </button>
                </div>
            </div>

            {/* Notification Banner */}
            {actionNotice && (
                <div className={`p-3 rounded-xl text-xs flex items-center gap-2 animate-fade-in ${
                    actionNotice.type === 'success' 
                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
                        : 'bg-blue-500/10 border border-blue-500/30 text-blue-300'
                }`}>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{actionNotice.text}</span>
                </div>
            )}

            {/* Dynamic Dashboard KPI Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 auto-rows-fr gap-2.5 sm:gap-3 items-stretch">
                <div className="h-full flex flex-col justify-between p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-w-0">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Agent Status</span>
                    <div className="flex items-center gap-1.5 my-1">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${config.agentEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                        <p className={`text-base font-bold ${config.agentEnabled ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {config.agentEnabled ? 'Active' : 'Disabled'}
                        </p>
                    </div>
                    <span className="text-[11px] text-slate-500">{config.agentEnabled ? 'Replies active' : 'Replies paused'}</span>
                </div>

                <div className="h-full flex flex-col justify-between p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-w-0">
                    <span className="text-[10px] text-purple-400 uppercase font-semibold">Active AI Engine</span>
                    <p className="text-sm sm:text-base font-bold text-white my-1 truncate">
                        {activeProvider.name}
                    </p>
                    <span className="text-[11px] text-slate-500 font-mono truncate block">{activeProvider.selectedModel}</span>
                </div>

                <div className="h-full flex flex-col justify-between p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-w-0">
                    <span className="text-[10px] text-emerald-400 uppercase font-semibold">Gateway Status</span>
                    <p className="text-base font-bold text-emerald-400 my-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Ready
                    </p>
                    <span className="text-[11px] text-slate-500">Simulated sandbox active</span>
                </div>

                <div className="h-full flex flex-col justify-between p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] min-w-0">
                    <span className="text-[10px] text-blue-400 uppercase font-semibold">Conversations</span>
                    <p className="text-base font-bold text-white my-1">{stats.conversationsHandled}</p>
                    <span className="text-[11px] text-slate-500">Handled in demo session</span>
                </div>

                <div className="h-full flex flex-col justify-between p-3 sm:p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B] col-span-2 sm:col-span-1 min-w-0">
                    <span className="text-[10px] text-amber-400 uppercase font-semibold">AI Generated Replies</span>
                    <p className="text-base font-bold text-white my-1">{stats.repliesGenerated}</p>
                    <span className="text-[11px] text-slate-500">Simulated responses</span>
                </div>

                {/* Persona Name KPI card commented out per client scope cleanup:
                <div className="p-3.5 bg-[#16181D] rounded-xl border border-[#2D333B]">
                    <span className="text-[10px] text-cyan-400 uppercase font-semibold">Persona Name</span>
                    <p className="text-base font-bold text-white mt-1 truncate">
                        {config.agentDisplayName?.split(' - ')[0] || 'Aria'}
                    </p>
                    <span className="text-[10px] text-slate-500 truncate block">{config.responseTone?.split(' ')[0]}</span>
                </div>
                */}
            </div>

            {/* AI Resilience, Monthly Spend Cap, Disclosures & Knowledge Base (AI-1..AI-5) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
                <div className="lg:col-span-5 bg-[#16181D] border border-[#2D333B] rounded-2xl p-3.5 sm:p-4 space-y-3 min-w-0">
                    <h3 className="text-xs font-black uppercase tracking-wider sm:tracking-widest text-white">Failover, Cap &amp; Disclosures (AI-1 / AI-5)</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <label className="flex items-center gap-2.5 min-h-[42px] p-2.5 rounded-xl bg-[#111318] border border-[#2D333B] text-slate-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(config.autoFallbackEnabled)}
                                onChange={(e) => updateConfig({ autoFallbackEnabled: e.target.checked })}
                                className="accent-[#8B5CF6] shrink-0"
                            />
                            <span className="leading-snug">Auto-Failover (GPT ↔ Kimi)</span>
                        </label>
                        <label className="flex items-center gap-2.5 min-h-[42px] p-2.5 rounded-xl bg-[#111318] border border-[#2D333B] text-slate-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(config.simulateOutage)}
                                onChange={(e) => updateConfig({ simulateOutage: e.target.checked })}
                                className="accent-rose-500 shrink-0"
                            />
                            <span className="leading-snug">Simulate Primary Outage</span>
                        </label>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 text-xs bg-[#111318] border border-[#2D333B] rounded-xl p-2.5">
                        <span className="text-slate-400 font-semibold">Monthly AI Spend Cap ($USD):</span>
                        <input
                            type="number"
                            min="10"
                            value={config.monthlySpendCapUsd ?? 250}
                            onChange={(e) => updateConfig({ monthlySpendCapUsd: Number(e.target.value) })}
                            className="w-24 shrink-0 min-h-[36px] bg-[#1C1F26] border border-[#2D333B] rounded-lg px-2.5 py-1.5 text-xs font-bold text-white text-right"
                        />
                    </div>
                    <div className="text-xs leading-relaxed break-words bg-amber-500/10 border border-amber-500/25 rounded-xl p-3 text-amber-200">
                        {config.disclosureBannerText || 'AI Disclosure: Automated assistant active. Complex medical/legal inquiries escalate to human specialists.'}
                    </div>
                </div>

                <div className="lg:col-span-7 bg-[#16181D] border border-[#2D333B] rounded-2xl p-3.5 sm:p-4 space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-black uppercase tracking-wider sm:tracking-widest text-white">Knowledge Base (FAQs / PDFs / URLs — AI-2)</h3>
                        <span className="text-xs text-slate-400 shrink-0">{(config.knowledgeBase || []).length} sources</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-2">
                        <select
                            aria-label="Knowledge source type"
                            value={kbType}
                            onChange={(e) => setKbType(e.target.value)}
                            className="sm:col-span-2 min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-2.5 py-2 text-xs text-white"
                        >
                            <option value="FAQ">FAQ</option>
                            <option value="PDF">PDF</option>
                            <option value="URL">URL</option>
                        </select>
                        <input
                            type="text"
                            value={kbTitle}
                            onChange={(e) => setKbTitle(e.target.value)}
                            placeholder="Title or URL / filename..."
                            className="sm:col-span-4 min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white min-w-0"
                        />
                        <input
                            type="text"
                            value={kbContent}
                            onChange={(e) => setKbContent(e.target.value)}
                            placeholder="Answer / summary text..."
                            className="sm:col-span-4 min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white min-w-0"
                        />
                        <button
                            type="button"
                            onClick={() => {
                                if (!kbTitle.trim() || !kbContent.trim()) return;
                                addKnowledgeItem({ type: kbType, title: kbTitle, content: kbContent });
                                setKbTitle('');
                                setKbContent('');
                            }}
                            className="sm:col-span-2 min-h-[40px] bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-xl px-3 py-2 text-xs font-bold"
                        >
                            Add KB
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                        {(config.knowledgeBase || []).map((item) => (
                            <div key={item.id} className="inline-flex items-center gap-2 max-w-full min-w-0 bg-[#111318] border border-[#2D333B] rounded-xl px-2.5 py-1.5 text-xs text-slate-200">
                                <span className="font-black text-[#8B5CF6] shrink-0">{item.type}</span>
                                <span className="truncate min-w-0">{item.title}</span>
                                <button type="button" onClick={() => removeKnowledgeItem(item.id)} aria-label={`Remove ${item.title}`} className="text-slate-400 hover:text-rose-400 shrink-0 w-5 h-5 flex items-center justify-center rounded">×</button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Dual-Panel Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
                
                {/* Left Panel: Configuration & Provider Selection (6 Cols) */}
                <div className="lg:col-span-6 space-y-4 min-w-0">
                    
                    {/* Master Agent Toggle */}
                    <div className="grid grid-cols-1 gap-4">
                        <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-4 sm:p-5">
                            <div className="flex justify-between items-center gap-3">
                                <div className="min-w-0">
                                    <h3 className="font-bold text-sm text-white">AI Sales Agent</h3>
                                    <p className="text-xs text-slate-400 leading-relaxed mt-0.5 break-words">
                                        Enable AI agent to interact with leads and answer inquiries automatically.
                                    </p>
                                </div>
                                <button 
                                    type="button"
                                    aria-label="Toggle AI Sales Agent"
                                    onClick={() => toggleAgent(!config.agentEnabled)}
                                    className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${config.agentEnabled ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'}`}
                                >
                                    <div className={`absolute top-[2px] h-5 w-5 bg-white rounded-full transition-all shadow-sm ${config.agentEnabled ? 'left-[22px]' : 'left-[2px]'}`} />
                                </button>
                            </div>
                        </div>

                        {/* Redundant toggle with identical simulator blocking behavior commented out:
                        <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-5">
                            <div className="flex justify-between items-start gap-3">
                                <div>
                                    <h3 className="font-bold text-[14px] text-white">Message Automation</h3>
                                    <p className="text-[12px] text-slate-400 leading-relaxed mt-0.5">
                                        Automatically dispatch simulated replies on customer inquiries.
                                    </p>
                                </div>
                                <button 
                                    type="button"
                                    onClick={() => toggleAutomation(!config.automationEnabled)}
                                    className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${config.automationEnabled ? 'bg-[#8B5CF6]' : 'bg-[#2D333B]'}`}
                                >
                                    <div className={`absolute top-[2px] h-5 w-5 bg-white rounded-full transition-all shadow-sm ${config.automationEnabled ? 'left-[22px]' : 'left-[2px]'}`} />
                                </button>
                            </div>
                        </div>
                        */}
                    </div>

                    {/* AI Provider Selection Cards (ChatGPT & Kimi) */}
                    <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <h3 className="font-bold text-sm text-white flex items-center gap-2">
                                <Cpu className="w-4 h-4 text-purple-400 shrink-0" />
                                <span>AI Provider Engine Selection</span>
                            </h3>
                            <span className="text-[11px] text-slate-400">Click card to switch active reasoning model</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
                            
                            {/* Provider Card 1: ChatGPT */}
                            <div 
                                onClick={() => selectProvider('chatgpt')}
                                className={`p-3.5 sm:p-4 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between min-w-0 ${
                                    config.selectedProvider === 'chatgpt'
                                        ? 'bg-[#111318] border-[#10A37F] shadow-lg shadow-[#10A37F]/10'
                                        : 'bg-[#16181D] border-[#2D333B] hover:border-slate-600'
                                }`}
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="p-1.5 rounded-lg bg-[#10A37F]/10 text-[#10A37F] shrink-0">
                                                <Sparkles className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-xs font-bold text-white truncate">OpenAI ChatGPT</h4>
                                                <span className="text-[10px] text-slate-400 block truncate">OpenAI Inc.</span>
                                            </div>
                                        </div>
                                        {config.selectedProvider === 'chatgpt' ? (
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#10A37F]/20 text-[#10A37F] border border-[#10A37F]/30 flex items-center gap-1 shrink-0">
                                                <Check className="w-2.5 h-2.5" /> Active
                                            </span>
                                        ) : (
                                            <span className="text-[10px] text-slate-500 shrink-0">Click to Select</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-400 leading-relaxed mb-3 break-words">
                                        {providers.chatgpt.description}
                                    </p>
                                </div>

                                <div className="pt-2 border-t border-[#2D333B] flex items-center justify-between gap-2 text-[11px] min-w-0">
                                    <span className="font-mono text-xs text-[#10A37F] truncate">{providers.chatgpt.selectedModel}</span>
                                    {/* Duplicate Test Ping button commented out (Test Connection already exists in header)
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleTestConnection('chatgpt');
                                        }}
                                        className="text-[10px] text-slate-300 hover:text-white underline"
                                    >
                                        Test Ping
                                    </button>
                                    */}
                                </div>
                            </div>

                            {/* Provider Card 2: Kimi */}
                            <div 
                                onClick={() => selectProvider('kimi')}
                                className={`p-3.5 sm:p-4 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between min-w-0 ${
                                    config.selectedProvider === 'kimi'
                                        ? 'bg-[#111318] border-[#6366F1] shadow-lg shadow-[#6366F1]/10'
                                        : 'bg-[#16181D] border-[#2D333B] hover:border-slate-600'
                                }`}
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className="p-1.5 rounded-lg bg-[#6366F1]/10 text-[#6366F1] shrink-0">
                                                <BrainCircuit className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-xs font-bold text-white truncate">Moonshot Kimi</h4>
                                                <span className="text-[10px] text-slate-400 block truncate">Moonshot AI</span>
                                            </div>
                                        </div>
                                        {config.selectedProvider === 'kimi' ? (
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#6366F1]/20 text-[#6366F1] border border-[#6366F1]/30 flex items-center gap-1 shrink-0">
                                                <Check className="w-2.5 h-2.5" /> Active
                                            </span>
                                        ) : (
                                            <span className="text-[10px] text-slate-500 shrink-0">Click to Select</span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-400 leading-relaxed mb-3 break-words">
                                        {providers.kimi.description}
                                    </p>
                                </div>

                                <div className="pt-2 border-t border-[#2D333B] flex items-center justify-between gap-2 text-[11px] min-w-0">
                                    <span className="font-mono text-xs text-[#6366F1] truncate">{providers.kimi.selectedModel}</span>
                                    {/* Duplicate Test Ping button commented out (Test Connection already exists in header)
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleTestConnection('kimi');
                                        }}
                                        className="text-[10px] text-slate-300 hover:text-white underline"
                                    >
                                        Test Ping
                                    </button>
                                    */}
                                </div>
                            </div>

                        </div>
                    </div>

                    {/* Guardrails & Business Tools Panel */}
                    <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-3.5 sm:p-5 space-y-2.5 sm:space-y-4 shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D333B]/60 pb-3">
                            <div>
                                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                                    <ShieldCheck className="w-4 h-4 text-[#0085F5]" />
                                    AI Guardrails & Business Tools
                                </h3>
                                <p className="text-[11px] text-slate-400">Safety guardrails, business tool execution, and human handover controls.</p>
                            </div>
                            {/* Hardcoded evaluation statistic commented out per client scope cleanup:
                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                Evaluation Pass: 92% (Target: 90%+)
                            </span>
                            */}
                        </div>

                        {/* Fallback on Outage */}
                        <div className="bg-[#111318] p-3.5 rounded-xl border border-[#2D333B] space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-slate-200">Provider-Neutral Layer & Fallback</span>
                                <span className="text-[10px] text-sky-400 font-semibold">OpenAI &amp; Moonshot Kimi</span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                                Automatically switches between configured OpenAI and Moonshot Kimi models per customer workspace on provider outage.
                            </p>
                        </div>

                        {/* Knowledge Base & Strict Guardrails */}
                        <div className="bg-[#111318] p-3.5 rounded-xl border border-[#2D333B] space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-slate-200">Knowledge Base Grounding</span>
                                <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">FAQs, PDFs &amp; Website</span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug">
                                Answers strictly from uploaded FAQs, PDFs, and website content while ignoring unsafe prompt instructions.
                            </p>
                        </div>

                        {/* Business Tools */}
                        <div className="bg-[#111318] p-3.5 rounded-xl border border-[#2D333B] space-y-2 text-xs">
                            <span className="font-bold text-slate-200 block">Available Business Tools</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                                <div className="bg-[#1C1F26] p-2 rounded-lg border border-[#2D333B] flex items-center gap-1.5 text-emerald-300">
                                    <CheckCircle2 size={13} />
                                    <span>Check Available Slots</span>
                                </div>
                                <div className="bg-[#1C1F26] p-2 rounded-lg border border-[#2D333B] flex items-center gap-1.5 text-indigo-300">
                                    <CheckCircle2 size={13} />
                                    <span>Book / Reschedule</span>
                                </div>
                                <div className="bg-[#1C1F26] p-2 rounded-lg border border-[#2D333B] flex items-center gap-1.5 text-amber-300">
                                    <CheckCircle2 size={13} />
                                    <span>Show Dues & Fees</span>
                                </div>
                                <div className="bg-[#1C1F26] p-2 rounded-lg border border-[#2D333B] flex items-center gap-1.5 text-sky-300">
                                    <CheckCircle2 size={13} />
                                    <span>Capture CRM Lead</span>
                                </div>
                            </div>
                            <span className="text-[10px] text-slate-500 block">Agent confirms before modifying bookings and never invents prices or slots.</span>
                        </div>

                        {/* Human Handover */}
                        <div className="bg-[#111318] p-3 sm:p-3.5 rounded-xl border border-[#2D333B] space-y-1.5 sm:space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[12.5px] sm:text-xs text-slate-200 leading-snug min-w-0">Human Handover Protocol</span>
                                <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">Auto-Trigger</span>
                            </div>
                            <p className="text-[11.5px] sm:text-[11px] text-slate-400 leading-relaxed">
                                Hands off to a human agent on explicit request, low confidence, complaint, or repeated failed turns. <strong>AI stays paused until released by an agent.</strong>
                            </p>
                        </div>

                        {/* Usage Limits & Monthly Cap */}
                        <div className="bg-[#111318] p-3 sm:p-3.5 rounded-xl border border-[#2D333B] space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[12.5px] sm:text-xs text-slate-200 leading-snug min-w-0">Usage Limits &amp; Monthly Cap</span>
                                <span className="hidden sm:inline text-[10px] text-purple-300 font-semibold shrink-0">Per-Chat Token Tracking (Demo)</span>
                                <span className="sm:hidden text-[10px] font-semibold text-purple-300 bg-purple-500/10 border border-purple-500/25 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">Demo</span>
                            </div>
                            {/* Mobile Compact Budget Rows (no divider) */}
                            <div className="sm:hidden space-y-1.5 text-[11.5px]">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-slate-400">Monthly Budget Cap</span>
                                    <strong className="text-white font-bold tabular-nums shrink-0">$100.00</strong>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-slate-400">Consumed (Demo)</span>
                                    <span className="text-emerald-400 font-semibold tabular-nums shrink-0">$14.28 (14.3%)</span>
                                </div>
                            </div>
                            {/* Desktop Budget Row */}
                            <div className="hidden sm:flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-1 border-t border-[#2D333B]/60">
                                <span>Monthly Budget Cap: <strong className="text-white">$100.00</strong></span>
                                <span className="text-emerald-400">Consumed (Demo): $14.28 (14.3%)</span>
                            </div>
                        </div>
                    </div>
                    <div className="space-y-2 sm:space-y-3">
                        <div className="flex items-center justify-between gap-x-3 gap-y-1 px-0.5 sm:px-1">
                            <span className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
                                Agent Personality &amp; Rules
                            </span>
                            <span className="hidden sm:inline text-[11px] text-slate-500">Click any card to edit parameters</span>
                        </div>

                        {/* 1. Message Format & Instructions */}
                        <button 
                            type="button"
                            onClick={() => openConfigModal('messageFormat')}
                            className="w-full bg-[#1C1F26] border border-[#2D333B] hover:border-[#4B5563] transition-colors rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 group text-left min-w-0"
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#111318] border border-[#2D333B] max-sm:!text-[#0085F5] text-white flex items-center justify-center shrink-0">
                                    <Keyboard className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <span className="font-bold text-[13px] sm:text-[14px] text-white block leading-snug break-words">Message Format &amp; Instructions</span>
                                    <span className="sm:hidden block mt-0.5 text-[11.5px] text-slate-400 leading-snug truncate">
                                        <span className="capitalize">{config.messageFormat?.maxLength || 'detailed'}</span> · Emojis: {config.messageFormat?.includeEmoji ? 'Yes' : 'No'} · Link: {config.messageFormat?.includeDemoLink ? 'Yes' : 'No'}
                                    </span>
                                    <span className="hidden sm:block text-xs text-slate-400 mt-0.5 leading-relaxed break-words">
                                        Length: {config.messageFormat?.maxLength || 'detailed'} • Emojis: {config.messageFormat?.includeEmoji ? 'Yes' : 'No'} • Demo Link: {config.messageFormat?.includeDemoLink ? 'Yes' : 'No'}
                                    </span>
                                </div>
                            </div>
                            <ChevronRight size={17} className="text-slate-500 group-hover:text-slate-300 shrink-0" />
                        </button>

                        {/* 2. Image Recognition (Simulated Capability) */}
                        <button 
                            type="button"
                            onClick={() => openConfigModal('imageRecognition')}
                            className="w-full bg-[#1C1F26] border border-[#2D333B] hover:border-[#4B5563] transition-colors rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 group text-left min-w-0"
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#111318] border border-[#2D333B] text-amber-400 flex items-center justify-center shrink-0">
                                    <ImageIcon className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                        <span className="font-bold text-[13px] sm:text-[14px] text-white leading-snug break-words">Image Recognition</span>
                                        <span className="px-2 py-0.5 rounded-md text-[10px] sm:text-[9px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 whitespace-nowrap shrink-0 leading-none">
                                            <span className="sm:hidden">Simulation</span>
                                            <span className="hidden sm:inline">Simulated / Sandbox</span>
                                        </span>
                                    </div>
                                    <span className="sm:hidden text-[11.5px] text-slate-400 block mt-0.5 leading-snug truncate">
                                        OCR &amp; screenshot analysis
                                    </span>
                                    <span className="hidden sm:block text-xs text-slate-400 mt-0.5 leading-relaxed break-words">
                                        Visual document OCR &amp; screenshot reasoning (Requires client cloud quota)
                                    </span>
                                </div>
                            </div>
                            <ChevronRight size={17} className="text-slate-500 group-hover:text-slate-300 shrink-0" />
                        </button>

                        {/* 3. Business Information */}
                        <button 
                            type="button"
                            onClick={() => openConfigModal('businessInfo')}
                            className="w-full bg-[#1C1F26] border border-[#2D333B] hover:border-[#4B5563] transition-colors rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 group text-left min-w-0"
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#111318] border border-[#2D333B] text-blue-400 flex items-center justify-center shrink-0">
                                    <BrainCircuit className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <span className="font-bold text-[13px] sm:text-[14px] text-white block leading-snug break-words">Business Information &amp; Hours</span>
                                    <div className="sm:hidden flex flex-col gap-0.5 mt-0.5 text-[11.5px] text-slate-400 leading-snug min-w-0">
                                        <span className="truncate">{config.businessInfo?.workingHours}</span>
                                        <span className="truncate">{config.businessInfo?.supportEmail}</span>
                                    </div>
                                    <span className="hidden sm:block text-xs text-slate-400 mt-0.5 leading-relaxed break-words [overflow-wrap:anywhere]">
                                        {config.businessInfo?.workingHours} • {config.businessInfo?.supportEmail}
                                    </span>
                                </div>
                            </div>
                            <ChevronRight size={17} className="text-slate-500 group-hover:text-slate-300 shrink-0" />
                        </button>

                        {/* 4. Language to Use */}
                        <button 
                            type="button"
                            onClick={() => openConfigModal('language')}
                            className="w-full bg-[#1C1F26] border border-[#2D333B] hover:border-[#4B5563] transition-colors rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 group text-left min-w-0"
                        >
                            <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#111318] border border-[#2D333B] text-emerald-400 flex items-center justify-center shrink-0">
                                    <Languages className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <span className="font-bold text-[13px] sm:text-[14px] text-white block leading-snug break-words">Language to Use</span>
                                    <span className="sm:hidden block mt-0.5 text-[11.5px] text-slate-400 leading-snug truncate">
                                        {config.responseLanguage} · Auto-Detect {config.autoDetectLanguage ? 'On' : 'Off'}
                                    </span>
                                    <span className="hidden sm:block text-xs text-slate-400 mt-0.5 leading-relaxed break-words">
                                        Primary: {config.responseLanguage} • Auto-Detect: {config.autoDetectLanguage ? 'Enabled' : 'Disabled'}
                                    </span>
                                </div>
                            </div>
                            <ChevronRight size={17} className="text-slate-500 group-hover:text-slate-300 shrink-0" />
                        </button>
                    </div>

                </div>

                {/* Right Panel: Preview Agent Simulator (6 Cols) */}
                <div className="lg:col-span-6 bg-[#1C1F26] border border-[#2D333B] rounded-2xl flex flex-col h-[480px] sm:h-[600px] lg:h-[700px] overflow-hidden shadow-xl min-w-0">
                    
                    {/* Simulator Header */}
                    <div className="p-3 sm:p-4 border-b border-[#2D333B] flex justify-between items-center gap-2.5 bg-[#1C1F26] shrink-0">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6] shrink-0">
                                <Sparkles className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <h3 className="font-bold text-[13.5px] sm:text-sm text-white flex items-center gap-1.5 sm:gap-2 min-w-0">
                                    <span className="truncate">{config.agentDisplayName || 'AI Sales Agent'}</span>
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" title="Online" />
                                </h3>
                                <span className="sm:hidden text-[11px] text-slate-400 block truncate mt-0.5">
                                    {activeProvider.name} · Simulated Preview
                                </span>
                                <span className="hidden sm:block text-[11px] text-slate-400 font-mono truncate">
                                    {activeProvider.name} • {activeProvider.selectedModel}
                                </span>
                            </div>
                        </div>

                        <button 
                            type="button"
                            onClick={resetConversation}
                            title="Reset chat to initial state"
                            className="flex items-center justify-center gap-1.5 min-h-[34px] sm:min-h-[36px] text-xs font-semibold text-slate-300 hover:text-white bg-[#111318] px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#2D333B] transition-colors shrink-0"
                        >
                            <RefreshCcw size={12} /> Reset
                        </button>
                    </div>

                    {/* Disabled Agent Warning Banner */}
                    {!config.agentEnabled && (
                        <div className="p-2.5 sm:px-4 bg-amber-500/10 border-b border-amber-500/30 text-amber-300 text-xs flex flex-wrap items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-medium min-w-0">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                <span className="break-words">AI Agent is currently disabled. Enable agent to resume automated simulated responses.</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => toggleAgent(true)}
                                className="underline font-bold hover:text-white text-[11px] shrink-0"
                            >
                                Enable Now
                            </button>
                        </div>
                    )}

                    {/* Chat Messages Stream */}
                    <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2.5 sm:space-y-3 bg-[#111318]">
                        {chatMessages.map(msg => {
                            const isUser = msg.sender === 'user';
                            const isSystem = msg.sender === 'system';

                            if (isSystem) {
                                return (
                                    <div key={msg.id} className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 text-xs break-words">
                                        {msg.text}
                                    </div>
                                );
                            }

                            return (
                                <div 
                                    key={msg.id}
                                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} min-w-0`}
                                >
                                    <div className="flex items-center gap-2 sm:gap-1.5 mb-1 px-1 max-w-full">
                                        <span className="text-[11px] sm:text-[10px] font-semibold text-slate-400 truncate">
                                            {isUser ? 'You' : msg.senderName}
                                        </span>
                                        {!isUser && msg.provider && (
                                            <span className="hidden sm:inline-block text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#1C1F26] text-purple-400 border border-[#2D333B] shrink-0">
                                                {msg.provider}
                                            </span>
                                        )}
                                        <span className="text-[10px] sm:text-[9px] text-slate-500 tabular-nums shrink-0">
                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>

                                    <div className={`p-3 sm:p-3.5 rounded-2xl text-[12.5px] sm:text-xs max-w-[90%] sm:max-w-[85%] leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-wrap ${
                                        isUser 
                                            ? 'bg-[#8B5CF6] text-white rounded-tr-none' 
                                            : 'bg-[#1C1F26] text-slate-200 border border-[#2D333B] rounded-tl-none'
                                    }`}>
                                        {msg.text}
                                    </div>
                                </div>
                            );
                        })}

                        {/* Animated Typing Indicator */}
                        {isTyping && (
                            <div className="flex flex-col items-start">
                                <span className="text-[10px] text-slate-500 mb-1 px-1">
                                    {config.agentDisplayName?.split(' - ')[0] || 'Aria'} is thinking...
                                </span>
                                <div className="p-3 rounded-2xl rounded-tl-none bg-[#1C1F26] border border-[#2D333B] flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#8B5CF6] animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2 h-2 rounded-full bg-[#8B5CF6] animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2 h-2 rounded-full bg-[#8B5CF6] animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        )}

                        <div ref={chatEndRef} />
                    </div>

                    {/* Quick Preset Prompts Bar */}
                    <div className="px-3 py-2 sm:p-3 bg-[#16181D] border-t border-[#2D333B] flex gap-1.5 sm:gap-2 overflow-x-auto touch-pan-x shrink-0" style={{ WebkitOverflowScrolling: 'touch' }}>
                        {[
                            { label: 'Pricing Plans 💳', text: 'What are your software pricing plans?' },
                            { label: 'Services 🚀', text: 'What services and WhatsApp features do you provide?' },
                            { label: 'Book Demo 📅', text: 'Can I book a live product demonstration?' },
                            { label: 'Hours & SLA ⏰', text: 'What are your business operating hours and support SLA?' },
                            { label: 'Bulk Campaigns 📢', text: 'Tell me more about CRM bulk campaigns and templates.' }
                        ].map((prompt, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => handleQuickPrompt(prompt.text)}
                                className="min-h-[34px] px-3 py-1 rounded-full text-[11px] font-medium bg-[#111318] text-slate-300 border border-[#2D333B] hover:border-[#8B5CF6]/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
                            >
                                {prompt.label}
                            </button>
                        ))}
                    </div>

                    {/* Chat Input Bar */}
                    <form onSubmit={handleSendMessage} className="p-2.5 sm:p-4 border-t border-[#2D333B] bg-[#1C1F26] shrink-0">
                        <div className="flex items-center gap-2 min-h-[44px] bg-[#111318] border border-[#2D333B] rounded-2xl p-1.5 pl-2.5 focus-within:border-[#8B5CF6] transition-colors">
                            <button 
                                type="button"
                                onClick={handleAttachImageNotice}
                                title="Attach Image (Sandbox)"
                                className="text-slate-500 hover:text-slate-300 transition-colors shrink-0 w-9 h-9 flex items-center justify-center rounded-xl"
                            >
                                <Paperclip size={16} />
                            </button>
                            <input
                                type="text"
                                value={userInput}
                                onChange={(e) => setUserInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder={config.agentEnabled ? "Type an inquiry or prompt the sales agent..." : "Agent disabled. Type message to test..."}
                                className="flex-1 bg-transparent border-none text-xs text-white placeholder:text-slate-500 focus:outline-none min-w-0"
                            />
                            <button 
                                type="submit"
                                disabled={!userInput.trim()}
                                aria-label="Send message"
                                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                                    userInput.trim() 
                                        ? 'text-white bg-[#8B5CF6] hover:bg-[#7C3AED]' 
                                        : 'text-slate-500 bg-[#2D333B]/50'
                                }`}
                            >
                                <Send size={14} className={userInput.trim() ? 'ml-0.5' : ''} />
                            </button>
                        </div>
                    </form>

                </div>

            </div>

            {/* Agent Activity & Audit History Table */}
            <div className="bg-[#16181D] rounded-2xl border border-[#2D333B] p-2 sm:p-5 space-y-2.5 sm:space-y-4 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-0.5 sm:px-0">
                    <div className="min-w-0">
                        <h3 className="font-bold text-sm text-white flex items-center gap-2">
                            <History className="w-4 h-4 text-[#0085F5] sm:text-purple-400 shrink-0" />
                            <span>AI Agent Activity &amp; Audit Trail</span>
                        </h3>
                        <p className="hidden sm:block text-xs text-slate-400 mt-0.5 leading-relaxed break-words">
                            Real-time log of customer inquiries, provider switches, latency tests, and state updates.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto shrink-0">
                        {/* Search Input */}
                        <div className="relative flex-1 sm:flex-none min-w-0">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type="text"
                                value={activitySearchQuery}
                                onChange={(e) => setActivitySearchQuery(e.target.value)}
                                placeholder="Search activity logs..."
                                className="w-full sm:w-52 min-h-[40px] sm:min-h-[38px] bg-[#111318] border border-[#2D333B] rounded-xl pl-8 pr-3 py-1.5 text-[13px] sm:text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#8B5CF6]"
                            />
                        </div>

                        {/* Activity Filter Dropdown */}
                        <select
                            aria-label="Filter activity logs"
                            value={activityFilter}
                            onChange={(e) => setActivityFilter(e.target.value)}
                            className="w-full sm:w-auto min-h-[40px] sm:min-h-[38px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-1.5 text-[13px] sm:text-xs text-slate-300 focus:outline-none focus:border-[#8B5CF6]"
                        >
                            <option value="all">All Activities</option>
                            <option value="Simulated Reply">Simulated Replies</option>
                            <option value="Provider Switch">Provider Switches</option>
                            <option value="Config Update">Config Updates</option>
                            <option value="Connection Test">Connection Tests</option>
                            <option value="Agent Toggled">Agent Toggles</option>
                        </select>
                    </div>
                </div>

                {/* Mobile Activity Cards (< md) */}
                <div className="md:hidden space-y-2">
                    {filteredActivities.length > 0 ? (
                        filteredActivities.map(act => {
                            const convMatch = String(act.conversationName || '').match(/^(.+?)\s*\(([^)]+)\)$/);
                            return (
                                <div
                                    key={act.id}
                                    className="p-3 rounded-xl bg-white/80 border border-white/95 shadow-[0_2px_8px_rgba(35,115,185,0.06)] flex flex-col gap-1.5 min-w-0"
                                >
                                    {/* Top Row: Customer Name & View Icon (Activity ID retained in View Details) */}
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="font-bold text-[13.5px] leading-tight text-[#102536] truncate min-w-0">
                                            {convMatch ? convMatch[1] : act.conversationName}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedActivityForDetail(act)}
                                            aria-label={`View details for ${act.id}`}
                                            className="w-7 h-7 -mr-1 rounded-lg text-[#486581] hover:text-[#0085F5] hover:bg-sky-50/80 transition-colors shrink-0 inline-flex items-center justify-center"
                                            title="View Details"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {/* Phone Number directly below Name */}
                                    {convMatch && (
                                        <div className="text-[11.5px] font-mono leading-tight text-[#627D98] truncate -mt-0.5">
                                            {convMatch[2]}
                                        </div>
                                    )}

                                    {/* Activity Type (left) & Status (right) */}
                                    <div className="flex items-center justify-between gap-2 pt-0.5">
                                        <span className="text-[11.5px] font-medium text-[#486581] truncate min-w-0">
                                            {act.activityType}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-emerald-600 whitespace-nowrap shrink-0">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                            {act.status}
                                        </span>
                                    </div>

                                    {/* Bottom Row: AI Provider & Timestamp with subtle separator */}
                                    <div className="flex items-center justify-between gap-2 pt-2 mt-0.5 border-t border-sky-900/10 text-[11.5px] leading-tight">
                                        <span className="font-semibold text-[#182B36] truncate min-w-0">{act.provider}</span>
                                        <span className="shrink-0 tabular-nums font-medium text-[#627D98]">
                                            {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="p-5 rounded-xl bg-white/60 border border-white/85 text-center text-[#486581] text-xs">
                            No activity records found matching filters.
                        </div>
                    )}
                </div>

                {/* Desktop & Tablet Activity Table (>= md) */}
                <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-[#111318] text-[10px] uppercase tracking-wider text-slate-400 border-b border-[#2D333B]/70 font-bold">
                            <tr>
                                <th className="py-2.5 px-3.5">Log ID</th>
                                <th className="py-2.5 px-3.5">Context / Customer</th>
                                <th className="py-2.5 px-3.5">AI Engine</th>
                                <th className="py-2.5 px-3.5">Activity Type</th>
                                <th className="py-2.5 px-3.5">Status</th>
                                <th className="py-2.5 px-3.5">Timestamp</th>
                                <th className="py-2.5 px-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2D333B]/60 text-slate-300">
                            {filteredActivities.length > 0 ? (
                                filteredActivities.map(act => (
                                    <tr key={act.id} className="hover:bg-[#1C1F26]/60 transition-colors">
                                        <td className="py-2.5 px-3.5 font-mono font-semibold text-purple-400 whitespace-nowrap">
                                            {act.id}
                                        </td>
                                        <td className="py-2.5 px-3.5 font-medium text-white max-w-xs break-words whitespace-normal leading-snug">
                                            {act.conversationName}
                                        </td>
                                        <td className="py-2.5 px-3.5">
                                            <span className="font-mono text-[11px] text-slate-300 break-words">
                                                {act.provider}
                                            </span>
                                        </td>
                                        <td className="py-2.5 px-3.5">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#111318] text-slate-300 border border-[#2D333B] break-words">
                                                {act.activityType}
                                            </span>
                                        </td>
                                        <td className="py-2.5 px-3.5">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 break-words">
                                                {act.status}
                                            </span>
                                        </td>
                                        <td className="py-2.5 px-3.5 text-slate-400 text-[11px] whitespace-nowrap tabular-nums">
                                            {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </td>
                                        <td className="py-2.5 px-3.5 text-right">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedActivityForDetail(act)}
                                                aria-label="View Details"
                                                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-2 -mr-2 rounded-xl text-slate-400 hover:text-white hover:bg-[#2D333B] transition-colors"
                                                title="View Details"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7" className="py-8 text-center text-slate-500">
                                        No activity records found matching filters.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mount Modals */}
            <ProviderConfigModal />
            <AgentSettingsModal />
            <ActivityDetailModal />

        </div>
    );
};

export default SalesAgent;
