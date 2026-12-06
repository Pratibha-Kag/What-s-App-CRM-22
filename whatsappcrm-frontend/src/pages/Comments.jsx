import React, { useEffect, useState } from 'react';
import { apiRequest, isApiAuthEnabled } from '../services/api';
import {
    Instagram,
    MessageCircle,
    Hash,
    Plus,
    Trash2,
    CheckCircle2,
    ShieldCheck,
    Send,
    ExternalLink,
    Clock,
    Copy,
    Check,
    AlertCircle,
    Play,
} from 'lucide-react';
import { toast } from '../components/ui/Toast';

const DEFAULT_KEYWORD_RULES = [
    {
        id: 'rule-1',
        keyword: 'PRICE',
        matchType: 'Contains',
        publicReply: 'Thanks for reaching out! We sent you the full pricing details via DM 📩',
        privateReply: 'Hey there! Thanks for your interest in Apex Digital. You can chat with our team directly on WhatsApp for custom pricing: https://wa.me/15552108840?text=Hi%2C%20I%20saw%20your%20Instagram%20pricing%20post',
        enabled: true,
        dispatchesCount: 48,
    },
    {
        id: 'rule-2',
        keyword: 'SUPPORT',
        matchType: 'Contains',
        publicReply: 'Our support details have been sent to your DMs!',
        privateReply: 'Hello! Thanks for reaching out. Click here to chat with our customer support desk directly on WhatsApp: https://wa.me/15552108840?text=Hi%2C%20I%20need%20assistance',
        enabled: true,
        dispatchesCount: 92,
    },
    {
        id: 'rule-3',
        keyword: 'DEMO',
        matchType: 'Exact',
        publicReply: 'Demo link sent directly to your DM inbox! Check it out 🚀',
        privateReply: 'Welcome! You can book a 1-on-1 live walkthrough directly via our WhatsApp desk: https://wa.me/15552108840?text=Hi%2C%20I%20want%20to%20schedule%20a%20demo',
        enabled: true,
        dispatchesCount: 35,
    },
];

const INITIAL_ACTIVITY_LOGS = [
    {
        id: 'disp-101',
        commenter: '@priya_sharma_99',
        postId: 'reel_post_9821',
        keyword: 'SUPPORT',
        replyTime: '10 mins ago',
        status: 'DM Sent with WhatsApp Link',
        guardrailExpires: 'In 7 days (Active)',
    },
    {
        id: 'disp-102',
        commenter: '@rahul_dev_tech',
        postId: 'post_84920',
        keyword: 'PRICE',
        replyTime: '35 mins ago',
        status: 'DM Sent with WhatsApp Link',
        guardrailExpires: 'In 7 days (Active)',
    },
    {
        id: 'disp-103',
        commenter: '@sarah_m_usa',
        postId: 'post_84920',
        keyword: 'DEMO',
        replyTime: '2 hours ago',
        status: 'DM Sent with WhatsApp Link',
        guardrailExpires: 'In 7 days (Active)',
    },
];

const Comments = () => {
    const [rules, setRules] = useState(isApiAuthEnabled() ? [] : DEFAULT_KEYWORD_RULES);
    const [logs, setLogs] = useState(isApiAuthEnabled() ? [] : INITIAL_ACTIVITY_LOGS);

    useEffect(() => {
        if (!isApiAuthEnabled()) return;
        Promise.all([
            apiRequest('/instagram/comment-rules'),
            apiRequest('/instagram/logs'),
        ])
            .then(([rulesRes, logsRes]) => {
                const items = Array.isArray(rulesRes?.data) ? rulesRes.data : [];
                setRules(items.map((r) => ({
                    ...r,
                    matchType: r.matchType || 'Contains',
                    dispatchesCount: r.dispatchesCount ?? 0,
                })));
                const logItems = Array.isArray(logsRes?.data) ? logsRes.data : [];
                setLogs(logItems.map((l) => ({
                    id: l.id,
                    commenter: l.commenterHandle || l.commenter || 'Unknown',
                    postId: l.postId || '',
                    keyword: l.matchedKeyword || l.keyword || '',
                    replyTime: l.createdAt ? new Date(l.createdAt).toLocaleString() : 'Just now',
                    status: l.status || 'Logged',
                    guardrailExpires: l.guardrailExpiresAt ? new Date(l.guardrailExpiresAt).toLocaleDateString() : '7 days',
                })));
            })
            .catch((err) => {
                toast.error(err?.message || 'Failed to load Instagram rules & logs');
            });
    }, []);

    // New Rule Draft State
    const [newKeyword, setNewKeyword] = useState('');
    const [newPublicReply, setNewPublicReply] = useState('');
    const [newPrivateReply, setNewPrivateReply] = useState('');
    const [isCreatingRule, setIsCreatingRule] = useState(false);

    // Simulator State
    const [simCommenter, setSimCommenter] = useState('@alex_designer');
    const [simCommentText, setSimCommentText] = useState('Can you share the PRICE for this package?');
    const [simResult, setSimResult] = useState(null);

    const toggleRule = async (id) => {
        const target = rules.find((r) => r.id === id);
        if (!target) return;
        if (isApiAuthEnabled()) {
            try {
                const res = await apiRequest(`/instagram/comment-rules/${id}`, {
                    method: 'PATCH',
                    body: { enabled: !target.enabled },
                });
                const updated = res?.data;
                setRules((prev) =>
                    prev.map((r) => (r.id === id ? { ...r, enabled: updated?.enabled ?? !r.enabled } : r))
                );
                toast.success('Rule status updated.');
            } catch (err) {
                toast.error(err?.message || 'Failed to update rule status');
            }
            return;
        }
        setRules((prev) =>
            prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
        );
        toast.info('Rule status updated.');
    };

    const handleDeleteRule = async (id) => {
        if (isApiAuthEnabled()) {
            try {
                await apiRequest(`/instagram/comment-rules/${id}`, { method: 'DELETE' });
                setRules((prev) => prev.filter((r) => r.id !== id));
                toast.success('Keyword rule removed.');
            } catch (err) {
                toast.error(err?.message || 'Failed to delete keyword rule');
            }
            return;
        }
        setRules((prev) => prev.filter((r) => r.id !== id));
        toast.success('Keyword rule removed.');
    };

    const handleCreateRule = async (e) => {
        e.preventDefault();
        if (!newKeyword.trim() || !newPrivateReply.trim()) {
            toast.error('Enter keyword and private DM reply with WhatsApp link.');
            return;
        }

        if (isApiAuthEnabled()) {
            try {
                const res = await apiRequest('/instagram/comment-rules', {
                    method: 'POST',
                    body: {
                        keyword: newKeyword.trim().toUpperCase(),
                        publicReply: newPublicReply.trim() || 'Details sent to your DM!',
                        privateReply: newPrivateReply.trim(),
                        enabled: true,
                    },
                });
                const created = {
                    ...(res?.data || {}),
                    matchType: 'Contains',
                    dispatchesCount: 0,
                };
                setRules((prev) => [created, ...prev]);
                setNewKeyword('');
                setNewPublicReply('');
                setNewPrivateReply('');
                setIsCreatingRule(false);
                toast.success(`Keyword automation for "${created.keyword}" created.`);
            } catch (err) {
                toast.error(err?.message || 'Failed to create keyword rule');
            }
            return;
        }

        const created = {
            id: `rule-${Date.now()}`,
            keyword: newKeyword.trim().toUpperCase(),
            matchType: 'Contains',
            publicReply: newPublicReply.trim() || 'Details sent to your DM! 📩',
            privateReply: newPrivateReply.trim(),
            enabled: true,
            dispatchesCount: 0,
        };

        setRules((prev) => [created, ...prev]);
        setNewKeyword('');
        setNewPublicReply('');
        setNewPrivateReply('');
        setIsCreatingRule(false);
        toast.success(`Keyword automation for "${created.keyword}" created.`);
    };

    const handleTestSimulation = (e) => {
        e.preventDefault();
        setSimResult(null);

        const uppercaseComment = simCommentText.toUpperCase();
        const matched = rules.find((r) => r.enabled && uppercaseComment.includes(r.keyword));

        if (!matched) {
            setSimResult({
                matched: false,
                message: 'No active keyword rule matched this comment.',
            });
            return;
        }

        // Simulate 7-day rate-limit check (LD-3 Acceptance Criteria)
        const alreadyMessaged = logs.some(
            (l) => l.commenter.toLowerCase() === simCommenter.toLowerCase()
        );

        if (alreadyMessaged) {
            setSimResult({
                matched: true,
                blockedByRateLimit: true,
                rule: matched,
                message: `7-Day Guardrail Active: ${simCommenter} already received a private reply within the last 7 days and has not replied. Suppressing duplicate DM to protect account health.`,
            });
            return;
        }

        const newLog = {
            id: `disp-${Date.now()}`,
            commenter: simCommenter,
            postId: 'test_simulation_post',
            keyword: matched.keyword,
            replyTime: 'Just now',
            status: 'DM Sent with WhatsApp Link',
            guardrailExpires: 'In 7 days (Active)',
        };

        setLogs((prev) => [newLog, ...prev]);
        setSimResult({
            matched: true,
            blockedByRateLimit: false,
            rule: matched,
            publicReply: matched.publicReply,
            privateReply: matched.privateReply,
        });
        toast.success(`Matched keyword "${matched.keyword}"! Dispatched WhatsApp link via DM.`);
    };

    return (
        <div className="p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-6 max-w-[1600px] mx-auto pb-12 sm:pb-20 text-white w-full min-w-0 overflow-x-hidden">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        {/* Internal requirement ID hidden per scope cleanup
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-pink-500/10 border border-pink-500/20 text-[10px] font-black uppercase tracking-widest text-pink-400">
                            <Instagram size={13} />
                            F8: LD-3 Automation
                        </span>
                        */}
                        <span className="inline-flex items-center gap-1.5 max-w-full px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-emerald-400 break-words leading-snug">
                            <Instagram size={13} className="shrink-0" />
                            <span>Connected Account: @ApexDigitalHQ</span>
                        </span>
                    </div>
                    <h1 className="text-xl sm:text-[26px] md:text-[28px] font-bold text-white tracking-tight leading-tight break-words">
                        Instagram Comment &amp; DM Keyword Automation
                    </h1>
                    <p className="text-xs sm:text-[13px] font-bold text-slate-400 uppercase tracking-wide sm:tracking-widest leading-relaxed mt-1 break-words">
                        Reply to Instagram post comments &amp; DMs with trackable WhatsApp links
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreatingRule((prev) => !prev)}
                    className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0085F5] hover:bg-[#0070D0] text-xs font-bold text-white transition shadow-sm shrink-0"
                >
                    <Plus size={16} className="shrink-0" />
                    <span>{isCreatingRule ? 'Close Form' : 'New Keyword Rule'}</span>
                </button>
            </div>

            {/* 7-Day Acceptance Guardrail Banner */}
            <div className="bg-sky-500/10 border border-sky-500/25 rounded-2xl p-3.5 sm:p-4 flex items-start gap-2.5 sm:gap-3 text-xs sm:text-sm text-[#182B36] shadow-sm min-w-0">
                <ShieldCheck className="w-5 h-5 text-[#0085F5] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 leading-relaxed break-words">
                    <span className="font-bold text-[#0085F5]">7-Day Instagram Reply Guardrail:</span>{' '}
                    An Instagram commenter receives only <strong>one private reply within 7 days</strong> unless they respond, preventing spam flags and preserving Meta account health. All private DMs include verified WhatsApp links.
                </div>
            </div>

            {/* Create New Rule Form (Expandable) */}
            {isCreatingRule && (
                <div className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-3.5 sm:p-5 space-y-4 shadow-sm min-w-0">
                    <h3 className="text-sm font-bold text-white">Create Instagram Keyword Trigger Rule</h3>
                    <form onSubmit={handleCreateRule} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                            <div className="space-y-1.5 min-w-0">
                                <label className="text-[11px] font-bold uppercase text-slate-400 block">Trigger Keyword</label>
                                <input
                                    type="text"
                                    placeholder="e.g. PRICE, SUPPORT, DEMO"
                                    value={newKeyword}
                                    onChange={(e) => setNewKeyword(e.target.value)}
                                    className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-[#0085F5]"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5 min-w-0">
                                <label className="text-[11px] font-bold uppercase text-slate-400 block">Public Comment Reply</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Details sent to your DM! 📩"
                                    value={newPublicReply}
                                    onChange={(e) => setNewPublicReply(e.target.value)}
                                    className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#0085F5]"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5 min-w-0">
                            <label className="text-[11px] font-bold uppercase text-slate-400 block">
                                Private DM Reply (Must include WhatsApp link)
                            </label>
                            <textarea
                                rows={3}
                                placeholder="e.g. Thanks for asking! Chat with our team directly on WhatsApp: https://wa.me/15552108840?text=Hi"
                                value={newPrivateReply}
                                onChange={(e) => setNewPrivateReply(e.target.value)}
                                className="w-full min-h-[80px] bg-[#111318] border border-[#2D333B] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#0085F5] leading-relaxed"
                                required
                            />
                        </div>

                        <div className="flex flex-col-reverse min-[360px]:flex-row justify-end gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={() => setIsCreatingRule(false)}
                                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#111318] border border-[#2D333B] text-xs font-bold text-slate-300 text-center"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0085F5] hover:bg-[#0070D0] text-xs font-bold text-white transition shadow-sm text-center"
                            >
                                Save Rule
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Keyword Automation Rules Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-5">
                {rules.map((rule) => (
                    <div
                        key={rule.id}
                        className="bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-3.5 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4 shadow-sm min-w-0"
                    >
                        <div className="space-y-3 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-pink-500/10 border border-pink-500/20 text-xs font-mono font-bold text-pink-400 max-w-full break-all">
                                    <Hash size={13} className="shrink-0" />
                                    <span>{rule.keyword}</span>
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => toggleRule(rule.id)}
                                        className={`min-h-[28px] px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider border ${
                                            rule.enabled
                                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                        }`}
                                    >
                                        {rule.enabled ? 'Active' : 'Disabled'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteRule(rule.id)}
                                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-[#111318] transition-colors shrink-0"
                                        title="Delete rule"
                                        aria-label={`Delete ${rule.keyword} rule`}
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2.5 text-xs min-w-0">
                                <div className="min-w-0">
                                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Public Reply:</span>
                                    <p className="text-slate-300 italic mt-0.5 leading-relaxed break-words">"{rule.publicReply}"</p>
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Private DM (with WhatsApp Link):</span>
                                    <p className="text-slate-200 bg-[#111318] p-2.5 sm:p-3 rounded-xl border border-[#2D333B] break-words [overflow-wrap:anywhere] text-[11px] leading-relaxed mt-1">
                                        {rule.privateReply}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-[#2D333B]/60 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-400">
                            <span>Dispatched: <strong className="text-white">{rule.dispatchesCount}</strong> times</span>
                            <span className="text-emerald-400 font-semibold">WhatsApp Link Embedded</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Interactive Simulator & Activity Logs Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6">
                {/* Simulator Console */}
                <div className="xl:col-span-5 bg-[#1C1F26] border border-[#2D333B] rounded-2xl p-3.5 sm:p-5 space-y-4 shadow-sm min-w-0">
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold text-white flex items-center gap-2">
                            <Play size={16} className="text-[#0085F5] shrink-0" />
                            <span>Instagram Keyword &amp; Guardrail Simulator</span>
                        </h2>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed break-words">
                            Test how an Instagram comment triggers a public reply, private DM with WhatsApp link, and 7-day rate-limiting.
                        </p>
                    </div>

                    <form onSubmit={handleTestSimulation} className="space-y-3">
                        <div className="space-y-1.5 min-w-0">
                            <label className="text-[11px] font-bold uppercase text-slate-400 block">Commenter Handle</label>
                            <input
                                type="text"
                                value={simCommenter}
                                onChange={(e) => setSimCommenter(e.target.value)}
                                className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#0085F5]"
                                required
                            />
                        </div>

                        <div className="space-y-1.5 min-w-0">
                            <label className="text-[11px] font-bold uppercase text-slate-400 block">Simulated Comment Text</label>
                            <input
                                type="text"
                                value={simCommentText}
                                onChange={(e) => setSimCommentText(e.target.value)}
                                className="w-full min-h-[40px] bg-[#111318] border border-[#2D333B] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#0085F5]"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-[#0085F5] hover:bg-[#0070D0] text-xs font-bold text-white transition shadow-sm"
                        >
                            Simulate Inbound Comment
                        </button>
                    </form>

                    {simResult && (
                        <div
                            role="status"
                            className={`p-3.5 rounded-xl border text-xs space-y-1.5 min-w-0 ${
                                simResult.blockedByRateLimit
                                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                                    : simResult.matched
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                                    : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                            }`}
                        >
                            <div className="font-bold flex items-center gap-1.5">
                                {simResult.blockedByRateLimit ? (
                                    <Clock size={14} className="text-amber-400 shrink-0" />
                                ) : simResult.matched ? (
                                    <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                                ) : (
                                    <AlertCircle size={14} className="text-rose-400 shrink-0" />
                                )}
                                <span className="break-words">
                                    {simResult.blockedByRateLimit
                                        ? '7-Day Guardrail Active'
                                        : simResult.matched
                                        ? `Matched Keyword: ${simResult.rule.keyword}`
                                        : 'No Match Found'}
                                </span>
                            </div>
                            <p className="text-[11px] leading-relaxed break-words [overflow-wrap:anywhere]">
                                {simResult.message || `Public: "${simResult.publicReply}" • DM sent with WhatsApp link.`}
                            </p>
                        </div>
                    )}
                </div>

                {/* Recent Dispatches Log */}
                <div className="xl:col-span-7 bg-[#1C1F26] border border-[#2D333B] rounded-2xl overflow-hidden shadow-sm min-w-0">
                    <div className="p-3.5 sm:p-4 border-b border-[#2D333B] flex flex-wrap items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                            <h2 className="text-sm font-bold text-white">Recent Automation Activity &amp; Guardrail Logs</h2>
                            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">Audit trail of private DMs sent with WhatsApp links and 7-day cooldown timers.</p>
                        </div>
                        <span className="text-xs font-bold text-slate-300 bg-[#111318] border border-[#2D333B] px-3 py-1 rounded-xl shrink-0">
                            {logs.length} dispatches
                        </span>
                    </div>

                    {/* Mobile Activity Cards (< md) */}
                    <div className="md:hidden divide-y divide-[#2D333B]/60">
                        {logs.map((log) => (
                            <div key={log.id} className="p-3.5 space-y-2 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-bold text-white font-mono break-all">{log.commenter}</span>
                                    <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-300 font-mono text-[11px] border border-pink-500/20 shrink-0">
                                        {log.keyword}
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-semibold">
                                        <CheckCircle2 size={12} className="shrink-0" />
                                        <span>{log.status}</span>
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                    <span className="text-[11px] font-semibold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                                        {log.guardrailExpires}
                                    </span>
                                    <span className="text-slate-400 text-[11px]">{log.replyTime}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Desktop & Tablet Table (>= md) */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left text-xs whitespace-nowrap">
                            <thead className="bg-[#111318] text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-[#2D333B]">
                                <tr>
                                    <th className="p-3.5">Commenter</th>
                                    <th className="p-3.5">Trigger Keyword</th>
                                    <th className="p-3.5">Status</th>
                                    <th className="p-3.5">7-Day Guardrail</th>
                                    <th className="p-3.5 text-right">Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log) => (
                                    <tr key={log.id} className="border-b border-[#2D333B]/60 hover:bg-[#111318] transition-colors">
                                        <td className="p-3.5 font-bold text-white font-mono">{log.commenter}</td>
                                        <td className="p-3.5">
                                            <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-300 font-mono text-[11px] border border-pink-500/20">
                                                {log.keyword}
                                            </span>
                                        </td>
                                        <td className="p-3.5">
                                            <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-semibold">
                                                <CheckCircle2 size={12} />
                                                {log.status}
                                            </span>
                                        </td>
                                        <td className="p-3.5">
                                            <span className="text-[11px] font-semibold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                                                {log.guardrailExpires}
                                            </span>
                                        </td>
                                        <td className="p-3.5 text-right text-slate-400 text-[11px]">{log.replyTime}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Comments;
