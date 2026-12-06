import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Search, Filter, Send, MessageSquare, Loader2, Check, CheckCheck, 
    MoreVertical, Info, Star, MessageSquareOff, ChevronDown, Bell,
    UserSquare, ShoppingBag, MessageSquareX, Ticket, AlertCircle, 
    RefreshCw, RotateCcw, ArrowLeft, Bot, Sparkles, Smartphone,
    PowerOff, Power, Link2, ShieldCheck, CheckCircle2, Paperclip, Smile,
    FileText, Megaphone, Zap, Clock, ShieldAlert, Edit
} from 'lucide-react';
import useWhatsAppStore from '../store/useWhatsAppStore';
import { getSocketClient } from '../services/socket';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import { resolveScopedCustomerId } from '../lib/crmUtils';
import WhatsAppConnectModal from '../components/whatsapp/WhatsAppConnectModal';
import WhatsAppDisconnectModal from '../components/whatsapp/WhatsAppDisconnectModal';
import WhatsAppStatsBar from '../components/whatsapp/WhatsAppStatsBar';
import TemplatesLibrary from './TemplatesLibrary';
import CampaignsPage from './campaigns/CampaignsPage';
import AutomationsPage from './automations/AutomationsPage';
import { toast } from '../components/ui/Toast';

const SimpleInbox = () => {
    const {
        role,
        user,
        selectedAccount,
        users = [],
        leads = [],
        updateLeadConsent,
        assignCrmLead,
    } = useAppStore();

    const normalizedRole = normalizeRoleKey(role);
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN';
    const isAgent = ['AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'].includes(normalizedRole);
    const scopedTenantId = resolveScopedCustomerId(role, selectedAccount, 'All', user);

    const {
        account: defaultAccount,
        getAccountForCustomer,
        conversations,
        messagesStore,
        selectedConvId,
        setSelectedConvId,
        fetchInboxData,
        loadingInbox,
        searchTerm,
        setSearchTerm,
        filterTab,
        setFilterTab,
        categoryTab,
        setCategoryTab,
        isStatsOpen,
        setIsStatsOpen,
        setIsConnectModalOpen,
        setIsDisconnectModalOpen,
        reconnectAccount,
        mobileView,
        setMobileView,
        sendMessage,
        retryMessage,
        simulateCustomerReply,
        cycleMessageStatus,
        assignConversation,
        updateConversationTags,
        updateConversationNotes,
        toggleConversationOptOut,
        toggleAiHandover,
        openOrCreateConversationForLead,
    } = useWhatsAppStore();

    const account = isSuperAdmin
        ? defaultAccount
        : getAccountForCustomer(scopedTenantId);

    const [newMessage, setNewMessage] = useState('');
    const [retryingMsgId, setRetryingMsgId] = useState(null);
    const [selectedChannel, setSelectedChannel] = useState('whatsapp'); // 'whatsapp' | 'telegram' (TG-3)
    const [inboxViewMode, setInboxViewMode] = useState('chat'); // 'chat' | 'notes' (WA-5)
    const [newInternalNote, setNewInternalNote] = useState('');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    useEffect(() => {
        fetchInboxData(scopedTenantId);
    }, [fetchInboxData, scopedTenantId]);

    useEffect(() => {
        const socket = getSocketClient();
        if (!socket) return;

        const handleIncomingMessage = (msg) => {
            if (!msg?.conversationId) return;
            useWhatsAppStore.setState((state) => {
                const existing = state.messagesStore[msg.conversationId] || [];
                if (existing.some((m) => m.id === msg.id)) return state;
                const normalized = {
                    id: msg.id,
                    conversation_id: msg.conversationId,
                    sender_type: msg.senderType || 'Agent',
                    message: msg.body || '',
                    messageType: msg.messageType || 'text',
                    mediaUrl: msg.mediaUrl || null,
                    mediaMimeType: msg.mediaMimeType || null,
                    isInternalNote: Boolean(msg.isInternalNote),
                    created_at: msg.createdAt,
                    status: msg.status || null,
                    error_reason: msg.errorReason || null,
                };
                return {
                    messagesStore: {
                        ...state.messagesStore,
                        [msg.conversationId]: [...existing, normalized],
                    },
                    conversations: state.conversations.map((c) =>
                        c.id === msg.conversationId
                            ? {
                                  ...c,
                                  last_message: normalized.message,
                                  last_message_time: normalized.created_at,
                                  last_message_status: normalized.status,
                              }
                            : c
                    ),
                };
            });
        };

        const handleConversationUpdated = () => {
            fetchInboxData(scopedTenantId);
        };

        socket.on('conversation:message', handleIncomingMessage);
        socket.on('conversation:updated', handleConversationUpdated);
        return () => {
            socket.off('conversation:message', handleIncomingMessage);
            socket.off('conversation:updated', handleConversationUpdated);
        };
    }, [fetchInboxData, scopedTenantId]);
    const [newTagInput, setNewTagInput] = useState('');
    const [searchParams, setSearchParams] = useSearchParams();
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);

    const tabParam = searchParams.get('tab') || searchParams.get('module') || 'inbox';
    const activeModule = isAgent
        ? 'inbox'
        : (
            tabParam === 'templates' ? 'templates' :
            tabParam === 'campaigns' ? 'campaigns' :
            ['automations', 'birthday', 'festival', 'appointments', 'payments', 'rules', 'history'].includes(tabParam) ? 'automations' :
            'inbox'
        );

    // Tenant + Agent scoped conversations
    const scopedConversations = conversations.filter((conv) => {
        if (!isSuperAdmin && scopedTenantId !== 'All' && conv.customerId !== scopedTenantId) return false;
        if (isAgent && conv.assigned_to !== user?.id) return false;
        return true;
    });

    // Deep-link ?lead= or ?phone=
    useEffect(() => {
        const leadParam = searchParams.get('lead');
        const phoneParam = searchParams.get('phone');
        if (!leadParam && !phoneParam) return;
        const matchedLead = (leads || []).find((l) =>
            (leadParam && String(l.id) === String(leadParam)) ||
            (phoneParam && String(l.phone || '').replace(/\D/g, '').slice(-9) === String(phoneParam).replace(/\D/g, '').slice(-9))
        );
        if (matchedLead) {
            openOrCreateConversationForLead(matchedLead);
        }
    }, [searchParams, leads, openOrCreateConversationForLead]);

    const selectedConv = scopedConversations.find(c => c.id === selectedConvId) || scopedConversations[0] || null;
    const messages = selectedConv ? (messagesStore[selectedConv.id] || []) : [];

    const workspaceAgents = (users || []).filter((u) =>
        normalizeRoleKey(u.role) === 'AGENT' &&
        u.status === 'Active' &&
        (isSuperAdmin || u.customerId === scopedTenantId)
    );

    const getWindowRemainingLabel = (conv) => {
        if (!conv?.lastInboundAt) return '24h Window: Active';
        const elapsedMs = Date.now() - new Date(conv.lastInboundAt).getTime();
        const remainingMs = 24 * 3600 * 1000 - elapsedMs;
        if (remainingMs <= 0) return '24h Window Expired (Template Only)';
        const hrs = Math.floor(remainingMs / (3600 * 1000));
        const mins = Math.floor((remainingMs % (3600 * 1000)) / 60000);
        return `24h Window: ${hrs}h ${mins}m`;
    };

    // Scroll to bottom on message change or conversation select
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, selectedConvId]);

    // Handle send with Enter (Shift+Enter for newline)
    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend(e);
        }
    };

    const handleSend = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!newMessage.trim() || !selectedConv) return;

        if (!account.connected) {
            toast.warning('WhatsApp account is disconnected. Please reconnect to send messages.');
            setIsConnectModalOpen(true);
            return;
        }

        const text = newMessage.trim();
        try {
            await sendMessage(selectedConv.id, text);
            setNewMessage('');

            if (textareaRef.current) {
                textareaRef.current.style.height = 'auto';
            }
        } catch (err) {
            toast.error(err?.message || 'Failed to send message');
        }
    };

    // Retry a failed message
    const handleRetry = async (msgId) => {
        if (!selectedConv) return;
        setRetryingMsgId(msgId);
        try {
            await retryMessage(selectedConv.id, msgId);
            toast.info('Retrying message delivery...');
        } catch (err) {
            toast.error(err?.message || 'Failed to retry message');
        } finally {
            setRetryingMsgId(null);
        }
    };

    // Trigger demo failed message
    const handleSendTestFailed = () => {
        if (!selectedConv) return;
        sendMessage(selectedConv.id, 'Notice: Action required on your pending service invoice.', 'failed');
        toast.warning('Simulated failed message sent (Click retry on message to test recovery).');
    };

    // Filter conversations by channel, category tab, status filter, and search text
    const filteredConvs = scopedConversations.filter(conv => {
        const convChannel = (conv.channel || 'WhatsApp').toLowerCase();
        if (selectedChannel === 'telegram' && convChannel !== 'telegram') return false;
        if (selectedChannel === 'whatsapp' && convChannel === 'telegram') return false;

        const matchesSearch = 
            (conv.lead_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
            (conv.lead_phone || '').includes(searchTerm);

        if (!matchesSearch) return false;

        // Status Filter: all | unread | read
        if (filterTab === 'unread' && (!conv.unread_count || conv.unread_count === 0)) return false;
        if (filterTab === 'read' && conv.unread_count > 0) return false;

        // Category Tab Filter
        if (categoryTab === 'Unreplied' && (!conv.unread_count || conv.unread_count === 0)) return false;
        if (categoryTab === 'Order Request' && !conv.tag?.toLowerCase().includes('order') && !conv.tag?.toLowerCase().includes('enterprise') && !conv.tag?.toLowerCase().includes('renewal') && !conv.tag?.toLowerCase().includes('demo')) return false;
        if (categoryTab === 'Tickets' && !conv.tag?.toLowerCase().includes('ticket') && !conv.tag?.toLowerCase().includes('support') && !conv.tag?.toLowerCase().includes('urgent')) return false;

        return true;
    });

    // Counts for Category Tabs
    const unrepliedCount = scopedConversations.filter(c => c.unread_count > 0).length;
    const categoryTabs = [
        { id: 'All Contacts', count: scopedConversations.length, icon: UserSquare },
        { id: 'Order Request', count: scopedConversations.filter(c => c.tag?.toLowerCase().includes('order') || c.tag?.toLowerCase().includes('enterprise') || c.tag?.toLowerCase().includes('renewal') || c.tag?.toLowerCase().includes('demo')).length, icon: ShoppingBag },
        { id: 'Unreplied', count: unrepliedCount, icon: MessageSquareX },
        { id: 'Tickets', count: scopedConversations.filter(c => c.tag?.toLowerCase().includes('ticket') || c.tag?.toLowerCase().includes('support') || c.tag?.toLowerCase().includes('urgent')).length, icon: Ticket },
    ];

    return (
        <div className="flex flex-col h-full min-h-0 bg-[#111318] text-white overflow-hidden font-sans w-full min-w-0">
            {/* WHATSAPP CRM MODULE SWITCHER */}
            <div className={`bg-[#14161C] border-b border-[#1E232B] px-2.5 sm:px-4 py-1 sm:py-2 items-center justify-between gap-2 sm:gap-3 shrink-0 w-full min-w-0 ${
                activeModule === 'inbox' && mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
            }`}>
                <div className="flex items-center gap-1.5 overflow-x-auto w-full py-0.5 pb-1 sm:pb-0.5 touch-pan-x custom-scrollbar" style={{ WebkitOverflowScrolling: 'touch' }}>
                    <button
                        type="button"
                        id="tab-btn-inbox"
                        onClick={() => setSearchParams({ tab: 'inbox' })}
                        className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg max-sm:!text-xs text-xs font-bold transition-all flex items-center gap-1.5 ${
                            activeModule === 'inbox'
                                ? 'bg-[#8B5CF6] text-white shadow-sm'
                                : 'bg-[#1C1F26] text-slate-300 hover:text-white hover:bg-[#252A34] border border-[#2D333B]'
                        }`}
                    >
                        <MessageSquare size={13} />
                        <span>Live Inbox &amp; Tracking</span>
                    </button>
                    {!isAgent && (
                    <>
                    <button
                        type="button"
                        id="tab-btn-templates"
                        onClick={() => setSearchParams({ tab: 'templates' })}
                        className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg max-sm:!text-xs text-xs font-bold transition-all flex items-center gap-1.5 ${
                            activeModule === 'templates'
                                ? 'bg-[#8B5CF6] text-white shadow-sm'
                                : 'bg-[#1C1F26] text-slate-300 hover:text-white hover:bg-[#252A34] border border-[#2D333B]'
                        }`}
                    >
                        <FileText size={13} />
                        <span>Templates Library</span>
                    </button>
                    <button
                        type="button"
                        id="tab-btn-campaigns"
                        onClick={() => setSearchParams({ tab: 'campaigns' })}
                        className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg max-sm:!text-xs text-xs font-bold transition-all flex items-center gap-1.5 ${
                            activeModule === 'campaigns'
                                ? 'bg-[#8B5CF6] text-white shadow-sm'
                                : 'bg-[#1C1F26] text-slate-300 hover:text-white hover:bg-[#252A34] border border-[#2D333B]'
                        }`}
                    >
                        <Megaphone size={13} />
                        <span>Campaigns &amp; Wizard</span>
                    </button>
                    <button
                        type="button"
                        id="tab-btn-automations"
                        onClick={() => setSearchParams({ tab: 'automations' })}
                        className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg max-sm:!text-xs text-xs font-bold transition-all flex items-center gap-1.5 ${
                            activeModule === 'automations'
                                ? 'bg-[#8B5CF6] text-white shadow-sm'
                                : 'bg-[#1C1F26] text-slate-300 hover:text-white hover:bg-[#252A34] border border-[#2D333B]'
                        }`}
                    >
                        <Zap size={13} />
                        <span>Trigger Automations</span>
                    </button>
                    </>
                    )}
                </div>
            </div>

            {/* Sub-module Views */}
            {activeModule === 'templates' && (
                <div className="flex-1 w-full min-w-0 min-h-0 overflow-y-auto overflow-x-hidden">
                    <TemplatesLibrary />
                </div>
            )}

            {activeModule === 'campaigns' && (
                <div className="flex-1 w-full min-w-0 min-h-0 overflow-y-auto overflow-x-hidden">
                    <CampaignsPage />
                </div>
            )}

            {activeModule === 'automations' && (
                <div className="flex-1 w-full min-w-0 min-h-0 overflow-y-auto overflow-x-hidden">
                    <AutomationsPage />
                </div>
            )}

            {activeModule === 'inbox' && (
                <>
                    {/* 1. TOP ACCOUNT & CONNECTION BANNER */}
                    <div className={`bg-[#16181D] border-b border-[#1E232B] px-3.5 sm:px-4 py-2.5 sm:py-2 flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0 w-full min-w-0 ${
                        mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
                    }`}>
                {/* Account Status Info (+ Compact Mobile Disconnect Card) */}
                <div className="flex items-center justify-between gap-2 sm:gap-3 w-full sm:w-auto min-w-0 sm:flex-none max-sm:bg-white/60 max-sm:border max-sm:border-white/90 max-sm:rounded-xl max-sm:px-2.5 max-sm:py-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="relative shrink-0">
                            <div className="w-8 h-8 rounded-lg bg-[#25D366]/10 border border-[#25D366]/20 flex items-center justify-center text-[#25D366]">
                                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                                    <path d="M15.4 13.1c-.2-.1-.8-.4-1-.5-.2-.1-.3-.1-.4.1-.1.2-.4.5-.5.6-.1.1-.3.2-.5.1-.2-.1-.6-.2-1.1-.7-.4-.4-.7-.9-.8-1.1-.1-.2 0-.3.1-.4.1-.1.2-.2.3-.3.1-.1.1-.2.2-.3.1-.1.1-.3 0-.4-.1-.1-.4-1.1-.6-1.5-.2-.4-.3-.3-.4-.3h-.4c-.1 0-.3 0-.5.2-.2.2-.7.7-.7 1.8s.8 2.1.9 2.3c.1.1 1.5 2.3 3.7 3.2.5.2 1 .4 1.3.5.5.2 1 .1 1.4.1.4-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.2-.2-.5-.3z" fill="currentColor" stroke="none" />
                                </svg>
                            </div>
                            <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#16181D] ${
                                account.connected ? 'bg-emerald-500' : account.status === 'connecting' ? 'bg-amber-400 animate-ping' : 'bg-rose-500'
                            }`} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                                <span className="text-[13px] sm:text-sm font-bold text-white tracking-tight truncate">{account.businessName}</span>
                                {account.connected && (
                                    <span className="text-[10px] sm:text-[11px] font-bold bg-emerald-500/10 text-emerald-600 sm:text-emerald-400 border border-emerald-500/20 px-1.5 sm:px-2 py-0.5 rounded-md shrink-0 leading-none">
                                        Verified
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] sm:text-xs text-slate-400 font-mono truncate mt-0.5">
                                {account.phone} • <span className={account.connected ? 'text-emerald-600 sm:text-emerald-400 font-semibold sm:font-normal' : 'text-rose-500 sm:text-rose-400'}>{account.connected ? 'Live Sync Active' : 'Disconnected'}</span>
                            </p>
                        </div>
                    </div>

                    {/* Mobile Inline Connection Action */}
                    {!isAgent && (
                        <div className="sm:hidden shrink-0">
                            {account.connected ? (
                                <button
                                    type="button"
                                    onClick={() => setIsDisconnectModalOpen(true)}
                                    className="min-h-[34px] text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white/90 border border-rose-500/30 text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-1 active:scale-95 whitespace-nowrap"
                                    title="Disconnect WhatsApp Business Account"
                                >
                                    <PowerOff size={12} className="shrink-0" />
                                    <span>Disconnect</span>
                                </button>
                            ) : (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => reconnectAccount(scopedTenantId)}
                                        className="min-h-[34px] text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors flex items-center gap-1 active:scale-95 whitespace-nowrap"
                                    >
                                        <RefreshCw size={12} className="shrink-0" />
                                        <span>Reconnect</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsConnectModalOpen(true)}
                                        aria-label="Connection settings"
                                        className="min-h-[34px] min-w-[34px] p-1.5 rounded-lg bg-white/90 border border-[#BAE3FF] text-[#486581] flex items-center justify-center"
                                    >
                                        <Link2 size={13} />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Omnichannel Channel Switcher */}
                <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:items-center gap-1 bg-[#111318] p-1 rounded-xl border border-[#2D333B] order-3 sm:order-none">
                    <button
                        type="button"
                        onClick={() => setSelectedChannel('whatsapp')}
                        className={`w-full sm:w-auto sm:flex-none min-h-[36px] sm:min-h-0 justify-center whitespace-nowrap px-2 sm:px-3 py-1.5 sm:py-1 rounded-lg max-sm:!text-[11px] text-xs font-bold transition-all flex items-center gap-1.5 min-w-0 ${
                            selectedChannel === 'whatsapp'
                                ? 'bg-[#25D366] text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0"></span>
                        <span className="truncate">WhatsApp (Cloud API)</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setSelectedChannel('telegram')}
                        className={`w-full sm:w-auto sm:flex-none min-h-[36px] sm:min-h-0 justify-center whitespace-nowrap px-2 sm:px-3 py-1.5 sm:py-1 rounded-lg max-sm:!text-[11px] text-xs font-bold transition-all flex items-center gap-1.5 min-w-0 ${
                            selectedChannel === 'telegram'
                                ? 'bg-sky-500 text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                        }`}
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0"></span>
                        <span className="truncate">Telegram (Bot API)</span>
                    </button>
                </div>

                {/* Desktop Connection Controls & Sandbox Notice */}
                <div className="hidden sm:flex flex-wrap items-center justify-end gap-2 w-auto shrink-0">
                    <span className="inline-flex text-[10px] font-bold text-slate-400 bg-[#111318] border border-[#2D333B] px-2.5 py-1 rounded-lg">
                        Simulated Cloud API v20.0
                    </span>

                    {!isAgent && (account.connected ? (
                        <button
                            onClick={() => setIsDisconnectModalOpen(true)}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-1.5 active:scale-95 whitespace-nowrap"
                            title="Disconnect WhatsApp Business Account"
                        >
                            <PowerOff size={13} /> Disconnect
                        </button>
                    ) : (
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => reconnectAccount(scopedTenantId)}
                                className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-colors flex items-center gap-1.5 active:scale-95 whitespace-nowrap"
                            >
                                <RefreshCw size={13} /> Reconnect
                            </button>
                            <button
                                onClick={() => setIsConnectModalOpen(true)}
                                className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#2D333B] hover:border-slate-600 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap"
                            >
                                <Link2 size={13} /> Settings
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* 2. DYNAMIC MESSAGE DELIVERY TELEMETRY BAR */}
            <div className={mobileView === 'chat' ? 'hidden lg:block shrink-0' : 'block shrink-0'}>
                <WhatsAppStatsBar />
            </div>

            {/* 3. CATEGORY TABS & FILTER BAR */}
            <div className={`flex-col sm:flex-row sm:items-center justify-between border-b border-[#1E232B] px-3.5 sm:px-4 py-2.5 sm:pt-2 sm:pb-0 gap-2 sm:gap-2 lg:gap-2 shrink-0 bg-[#111318] w-full min-w-0 ${
                mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
            }`}>
                <div className="grid grid-cols-2 sm:flex sm:flex-nowrap lg:flex-wrap items-center gap-2 lg:gap-1.5 xl:gap-2 w-full sm:w-auto lg:min-w-0 sm:overflow-x-auto lg:overflow-visible sm:pb-0 touch-pan-x custom-scrollbar" style={{ WebkitOverflowScrolling: 'touch' }}>
                    {categoryTabs.map(tab => (
                        <button 
                            key={tab.id}
                            onClick={() => setCategoryTab(tab.id)}
                            className={`w-full sm:w-auto sm:shrink-0 min-h-[38px] sm:min-h-[34px] py-1.5 sm:py-2 px-2.5 sm:px-3 lg:px-2 xl:px-3 sm:mb-2 flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2 whitespace-nowrap transition-colors relative text-xs min-w-0 ${
                                categoryTab === tab.id 
                                    ? 'text-[#A855F7] font-bold bg-[#A855F7]/10 sm:bg-transparent border border-[#A855F7]/30 sm:border-transparent rounded-xl sm:rounded-none' 
                                    : 'max-sm:bg-white/60 border border-white/85 sm:border-[#2D333B] rounded-xl sm:rounded-lg text-slate-300 hover:bg-[#1C1F26] font-medium'
                            }`}
                        >
                            <span className="flex items-center gap-1.5 min-w-0">
                                <tab.icon size={14} className={`shrink-0 ${categoryTab === tab.id ? 'text-[#A855F7]' : 'text-slate-400'}`} />
                                <span className="text-[11px] min-[360px]:text-xs sm:text-[13px] truncate">{tab.id}</span>
                            </span>
                            <span className={`shrink-0 min-w-[22px] text-center text-[11px] px-1.5 py-0.5 rounded-md font-bold ${
                                categoryTab === tab.id ? 'bg-[#A855F7]/20 text-[#A855F7]' : 'bg-[#1C1F26] text-slate-400 border border-slate-800'
                            }`}>
                                {tab.count}
                            </span>
                            {categoryTab === tab.id && (
                                <div className="hidden sm:block absolute -bottom-[9px] left-0 right-0 h-[2px] bg-[#A855F7]" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Status Read/Unread Filters */}
                <div className="flex items-center gap-2.5 sm:justify-end sm:gap-2 sm:pl-2 shrink-0 sm:pb-0 sm:mb-2 w-full sm:w-auto">
                    <span className="text-xs font-bold text-[#486581] sm:hidden shrink-0">Filter</span>
                    <div className="flex-1 sm:flex-initial grid grid-cols-3 sm:flex sm:items-center bg-[#16181D] p-1 rounded-xl border border-[#2D333B] gap-1 sm:gap-0.5">
                        {['all', 'unread', 'read'].map((filter) => (
                            <button
                                key={filter}
                                onClick={() => setFilterTab(filter)}
                                className={`w-full sm:w-auto min-h-[32px] sm:min-h-[30px] px-2 sm:px-3 py-1 text-xs font-bold rounded-lg capitalize text-center flex items-center justify-center transition-all ${
                                    filterTab === filter
                                        ? 'bg-[#8B5CF6] text-white shadow-sm'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 4. MAIN INBOX CONTENT AREA */}
            <div className="flex flex-1 min-h-0 overflow-hidden border-t border-[#1E232B] relative w-full min-w-0">
                {/* 4A. LEFT PANEL: Conversations List */}
                <div className={`w-full lg:w-[250px] xl:w-[300px] 2xl:w-[340px] min-h-0 h-full border-r border-[#1E232B] flex flex-col shrink-0 bg-[#111318] ${
                    mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
                }`}>
                    {/* Search & Status Indicator */}
                    <div className="px-3.5 py-2.5 sm:p-3 flex items-center gap-2 border-b border-[#1E232B] shrink-0">
                        <div className="relative flex-1 min-w-0">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#627D98] sm:text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search by name or phone..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full min-h-[40px] sm:min-h-[38px] pl-9 pr-3 py-2 bg-white/80 sm:bg-transparent border border-[#BAE3FF] sm:border-[#2D333B] rounded-xl sm:rounded-lg text-[13px] sm:text-sm text-[#182B36] sm:text-white focus:outline-none focus:border-[#0085F5] sm:focus:border-[#8B5CF6] transition-colors placeholder:text-[#627D98] sm:placeholder:text-slate-500"
                            />
                        </div>
                    </div>

                    {/* Chat Conversation List */}
                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-800 [&::-webkit-scrollbar-thumb]:rounded-full px-3.5 py-2.5 sm:px-2 sm:py-2 space-y-2 sm:space-y-1.5">
                        {filteredConvs.length === 0 ? (
                            <div className="text-center text-slate-500 py-12 px-4 space-y-2">
                                <MessageSquareOff size={32} className="mx-auto text-slate-600" />
                                <p className="text-sm font-bold text-slate-400">No chats found</p>
                                <p className="text-xs text-slate-500">Try adjusting your search terms or filter selection.</p>
                            </div>
                        ) : (
                            filteredConvs.map(conv => {
                                const isSelected = selectedConv?.id === conv.id;
                                return (
                                    <div 
                                        key={conv.id}
                                        onClick={() => {
                                            setSelectedConvId(conv.id);
                                            setMobileView('chat');
                                        }}
                                        className={`p-3 rounded-xl cursor-pointer transition-all border ${
                                            isSelected 
                                                ? 'bg-white border-[#0085F5]/45 shadow-sm lg:bg-white/95 lg:border-[#0085F5]/50 lg:shadow-sm' 
                                                : 'bg-white/65 border-white/85 hover:bg-white lg:bg-white/45 lg:border-white/75 lg:hover:bg-white/90 lg:hover:border-[#0085F5]/35'
                                        }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            {/* Avatar with Channel Badge */}
                                            <div className="relative shrink-0 mt-0.5">
                                                <img 
                                                    src={conv.avatar || `https://i.pravatar.cc/150?u=${conv.id}`} 
                                                    alt={conv.lead_name} 
                                                    className="h-10 w-10 rounded-full object-cover border border-white/90 lg:border-slate-700"
                                                />
                                                <div className="absolute -bottom-1 -right-1 bg-[#25D366] text-white rounded-full p-0.5 shadow-sm">
                                                    <svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                                                    </svg>
                                                </div>
                                            </div>

                                            {/* Conversation Details */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-center gap-2 mb-0.5">
                                                    <h3 className="text-[13px] sm:text-sm font-bold truncate text-[#182B36]">
                                                        {conv.lead_name || 'Contact'}
                                                    </h3>
                                                    <span className="text-[11px] text-[#486581] lg:text-slate-400 font-semibold lg:font-medium shrink-0">
                                                        {conv.last_message_time ? new Date(conv.last_message_time).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                                                    </span>
                                                </div>

                                                <p className="text-[11px] text-[#486581] lg:text-slate-400 font-mono truncate mb-1">
                                                    {conv.lead_phone}
                                                </p>

                                                {/* Last Message with Delivery Tick */}
                                                <div className="flex items-center justify-between gap-2 min-w-0">
                                                    <div className="flex items-center gap-1.5 min-w-0 flex-1 text-xs text-[#334E68] lg:text-slate-300">
                                                        {conv.last_message_status === 'read' && (
                                                            <CheckCheck size={14} className="text-cyan-500 lg:text-cyan-400 shrink-0" title="Read" />
                                                        )}
                                                        {conv.last_message_status === 'delivered' && (
                                                            <CheckCheck size={14} className="text-slate-400 shrink-0" title="Delivered" />
                                                        )}
                                                        {conv.last_message_status === 'sent' && (
                                                            <Check size={13} className="text-slate-400 shrink-0" title="Sent" />
                                                        )}
                                                        {conv.last_message_status === 'failed' && (
                                                            <AlertCircle size={13} className="text-rose-500 lg:text-rose-400 shrink-0" title="Failed" />
                                                        )}
                                                        <span className="truncate">{conv.last_message || 'No messages yet'}</span>
                                                    </div>

                                                    {/* Unread Counter Badge */}
                                                    {conv.unread_count > 0 && (
                                                        <span className="shrink-0 bg-[#8B5CF6] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[20px] text-center shadow-sm">
                                                            {conv.unread_count}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* 4B. RIGHT PANEL: Active Chat Thread */}
                <div className={`flex-1 min-w-0 min-h-0 h-full flex flex-col bg-[#111318] ${
                    mobileView === 'list' ? 'hidden lg:flex' : 'flex'
                }`}>
                    {selectedConv ? (
                        <>
                            {/* Chat Header */}
                            <div className="sm:min-h-[68px] py-2 bg-[#1C1F26] border-b border-[#1E232B] px-2.5 sm:px-4 md:px-6 lg:px-3.5 xl:px-5 2xl:px-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-1.5 sm:gap-2 shrink-0 z-10 w-full min-w-0 lg:overflow-x-hidden">
                                <div className="flex items-center gap-2 sm:gap-3 min-w-0 sm:min-w-[200px] lg:min-w-[300px] flex-1">
                                    {/* Mobile Back Button */}
                                    <button
                                        type="button"
                                        onClick={() => setMobileView('list')}
                                        aria-label="Back to conversation list"
                                        className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white/80 border border-[#BAE3FF] text-[#182B36] hover:text-[#0085F5] inline-flex items-center justify-center transition-colors shrink-0"
                                        title="Back to conversation list"
                                    >
                                        <ArrowLeft size={16} className="sm:w-[18px] sm:h-[18px]" />
                                    </button>

                                    <div className="relative shrink-0">
                                        <img 
                                            src={selectedConv.avatar || `https://i.pravatar.cc/150?u=${selectedConv.id}`}
                                            alt={selectedConv.lead_name}
                                            className="h-8 w-8 sm:h-10 sm:w-10 rounded-full object-cover border border-slate-700"
                                        />
                                        <div className="absolute bottom-0 right-0 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-emerald-500 rounded-full border-2 border-[#1C1F26]" />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap sm:flex-wrap min-w-0">
                                            <h2 className="text-[13px] sm:text-sm font-bold text-white tracking-tight truncate">{selectedConv.lead_name}</h2>
                                            <span className="inline-block text-[10px] font-bold bg-[#8B5CF6]/15 text-[#A855F7] px-1.5 sm:px-2 py-0.5 rounded-md border border-[#8B5CF6]/30 truncate max-w-[115px] sm:max-w-[140px] shrink-0">
                                                {selectedConv.tag || 'Lead'}
                                            </span>
                                            {/* Dynamic 24-hour Customer Window Countdown Timer Badge (Desktop) */}
                                            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/25 whitespace-nowrap">
                                                <Clock size={11} className="text-amber-400" />
                                                <span>{getWindowRemainingLabel(selectedConv)}</span>
                                            </div>
                                        </div>
                                        <div className="text-[11px] sm:text-xs text-slate-400 font-mono flex items-center gap-1.5 sm:gap-2 sm:flex-wrap mt-0.5 min-w-0">
                                            <span className="truncate">{selectedConv.lead_phone}</span>
                                            <span className="shrink-0">•</span>
                                            <span className="text-emerald-400 font-medium shrink-0">
                                                <span className="sm:hidden">Online</span>
                                                <span className="hidden sm:inline">{selectedConv.channel || 'WhatsApp'} Online</span>
                                            </span>
                                            {/* Mobile Compact 24h Window Pill */}
                                            <div
                                                title={getWindowRemainingLabel(selectedConv)}
                                                className="sm:hidden inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-sans font-bold bg-amber-500/10 text-amber-700 border border-amber-500/25 whitespace-nowrap shrink-0 ml-auto max-w-[115px]"
                                            >
                                                <Clock size={10} className="text-amber-500 shrink-0" />
                                                <span className="truncate">
                                                    {getWindowRemainingLabel(selectedConv)
                                                        .replace('24h Window Expired (Template Only)', '24h Expired')
                                                        .replace('24h Window: ', '')}
                                                </span>
                                            </div>
                                            {!isAgent && (
                                                <select
                                                    aria-label="Assign conversation to agent"
                                                    value={selectedConv.assigned_to || ''}
                                                    onChange={(e) => {
                                                        const aid = e.target.value;
                                                        assignConversation(selectedConv.id, aid);
                                                        if (selectedConv.lead_id) assignCrmLead(selectedConv.lead_id, aid);
                                                        toast.success('Conversation assigned to agent.');
                                                    }}
                                                    className="hidden sm:inline-block bg-[#111318] border border-[#2D333B] text-[11px] font-sans font-bold text-slate-200 rounded-lg px-2 py-0.5 outline-none focus:border-[#8B5CF6]"
                                                >
                                                    <option value="">Unassigned</option>
                                                    {workspaceAgents.map((a) => (
                                                        <option key={a.id} value={a.id}>{a.name}</option>
                                                    ))}
                                                </select>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Header Demo Action Controls */}
                                <div className="flex items-center justify-between sm:justify-end lg:justify-start 2xl:justify-end gap-1.5 sm:gap-2 max-w-full w-full sm:w-auto lg:min-w-0 pt-1 sm:pt-0 border-t border-sky-100/70 sm:border-t-0">
                                    {!isAgent && (
                                        <select
                                            aria-label="Assign conversation to agent"
                                            value={selectedConv.assigned_to || ''}
                                            onChange={(e) => {
                                                const aid = e.target.value;
                                                assignConversation(selectedConv.id, aid);
                                                if (selectedConv.lead_id) assignCrmLead(selectedConv.lead_id, aid);
                                                toast.success('Conversation assigned to agent.');
                                            }}
                                            className="sm:hidden max-w-[130px] h-8 bg-[#111318] border border-[#2D333B] text-[11px] font-sans font-bold text-slate-200 rounded-lg px-2 py-0.5 outline-none focus:border-[#8B5CF6] truncate"
                                        >
                                            <option value="">Unassigned</option>
                                            {workspaceAgents.map((a) => (
                                                <option key={a.id} value={a.id}>{a.name}</option>
                                            ))}
                                        </select>
                                    )}
                                    <div className="flex items-center justify-end lg:justify-start 2xl:justify-end gap-1 sm:gap-2 lg:gap-1 xl:gap-1 2xl:gap-1.5 ml-auto sm:ml-0 flex-nowrap lg:flex-wrap 2xl:flex-nowrap shrink-0 lg:shrink lg:min-w-0 lg:max-w-full">
                                    {/* Internal Notes Toggle */}
                                    <button
                                        type="button"
                                        onClick={() => setInboxViewMode(inboxViewMode === 'notes' ? 'chat' : 'notes')}
                                        className={`w-8 h-8 sm:w-auto sm:h-auto justify-center sm:px-3 sm:py-1.5 lg:px-2 lg:py-1 2xl:px-2.5 2xl:py-1.5 whitespace-nowrap rounded-lg sm:rounded-xl text-xs lg:!text-[11px] 2xl:!text-xs font-bold transition-all flex items-center gap-1.5 lg:gap-1 2xl:gap-1.5 active:scale-95 shadow-sm border ${
                                            inboxViewMode === 'notes'
                                                ? 'bg-amber-400 text-slate-900 border-amber-300 font-black'
                                                : 'bg-[#111318] border-[#2D333B] text-slate-200 hover:text-white'
                                        }`}
                                        title="Toggle internal team notes for this contact"
                                    >
                                        <FileText size={13} className={inboxViewMode === 'notes' ? 'text-slate-900' : 'text-amber-400'} />
                                        <span className="hidden sm:inline">{inboxViewMode === 'notes' ? 'Chat Thread' : 'Internal Notes'}</span>
                                    </button>

                                    {/* AI Handover / Release to AI Toggle (AI-4) */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const nextPaused = !selectedConv.aiPaused;
                                            toggleAiHandover(selectedConv.id, nextPaused);
                                            toast.info(nextPaused ? 'Human takeover active — AI auto-reply paused.' : 'Released back to AI Sales Agent.');
                                        }}
                                        className={`w-8 h-8 sm:w-auto sm:h-auto justify-center sm:px-2.5 sm:py-1.5 lg:px-2 lg:py-1 2xl:px-2.5 2xl:py-1.5 whitespace-nowrap rounded-lg sm:rounded-xl text-xs lg:!text-[11px] 2xl:!text-xs font-bold transition-all flex items-center gap-1 border ${
                                            selectedConv.aiPaused
                                                ? 'bg-indigo-500/20 border-indigo-400 text-indigo-800'
                                                : 'bg-[#111318] border-[#2D333B] text-slate-300 hover:text-white'
                                        }`}
                                        title="Pause AI for human agent takeover or release back to AI"
                                    >
                                        <Bot size={13} />
                                        <span className="hidden md:inline">{selectedConv.aiPaused ? 'Human Takeover' : 'AI Active'}</span>
                                    </button>

                                    {/* Simulate STOP Opt-Out Toggle (Bidirectional Sync) */}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const nextOptOut = !selectedConv.optedOut;
                                            toggleConversationOptOut(selectedConv.id, nextOptOut);
                                            updateLeadConsent({
                                                leadId: selectedConv.lead_id,
                                                phone: selectedConv.lead_phone,
                                                customerId: selectedConv.customerId,
                                                consentStatus: nextOptOut ? 'Opted Out' : 'Opted In',
                                                source: 'Shared Inbox STOP Toggle',
                                            });
                                            toast[nextOptOut ? 'info' : 'success'](nextOptOut ? 'Customer sent STOP. Opt-out synced to CRM.' : 'Opt-out cleared and synced to CRM.');
                                        }}
                                        className={`w-8 h-8 sm:w-auto sm:h-auto justify-center sm:px-2.5 sm:py-1.5 lg:px-2 lg:py-1 2xl:px-2.5 2xl:py-1.5 whitespace-nowrap rounded-lg sm:rounded-xl text-xs lg:!text-[11px] 2xl:!text-xs font-bold transition-all flex items-center gap-1 active:scale-95 shadow-sm border ${
                                            selectedConv.optedOut
                                                ? 'bg-rose-500/20 border-rose-500 text-rose-700'
                                                : 'bg-[#111318] border-[#2D333B] text-slate-400 hover:text-white'
                                        }`}
                                        title="Simulate customer sending STOP opt-out keyword"
                                    >
                                        <ShieldAlert size={13} className={selectedConv.optedOut ? 'text-rose-400' : 'text-slate-400'} />
                                        <span className="hidden md:inline">{selectedConv.optedOut ? 'Opted Out' : 'Simulate STOP'}</span>
                                    </button>

                                    <button
                                        onClick={() => {
                                            simulateCustomerReply(selectedConv.id);
                                            toast.success('Simulated customer reply received!');
                                        }}
                                        className="w-8 h-8 sm:w-auto sm:h-auto justify-center bg-[#111318] border border-[#2D333B] hover:border-[#8B5CF6] text-xs lg:!text-[11px] 2xl:!text-xs font-bold text-slate-200 hover:text-white sm:px-3 sm:py-1.5 lg:px-2 lg:py-1 2xl:px-2.5 2xl:py-1.5 whitespace-nowrap rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 lg:gap-1 2xl:gap-1.5 active:scale-95 shadow-sm"
                                        title="Simulate an incoming response from this customer"
                                    >
                                        <Bot size={14} className="text-[#8B5CF6]" />
                                        <span className="hidden sm:inline">Simulate Reply</span>
                                    </button>

                                    <button
                                        onClick={handleSendTestFailed}
                                        className="w-8 h-8 sm:w-auto sm:h-auto justify-center bg-[#111318] border border-[#2D333B] hover:border-rose-500/50 text-xs lg:!text-[11px] 2xl:!text-xs font-bold text-rose-300 sm:px-3 sm:py-1.5 lg:px-2 lg:py-1 2xl:px-2.5 2xl:py-1.5 whitespace-nowrap rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 lg:gap-1 2xl:gap-1.5 active:scale-95"
                                        title="Trigger an outgoing failed message to test retry"
                                        aria-label="Test Failed Msg"
                                    >
                                        <AlertCircle size={14} className="text-rose-400" />
                                        <span className="hidden sm:inline">Test Failed Msg</span>
                                    </button>
                                    </div>
                                </div>
                            </div>

                            {/* Customer Opt-out Banner (WA-5) */}
                            {selectedConv.optedOut && (
                                <div className="bg-rose-500/15 border-b border-rose-500/30 px-4 py-2.5 flex items-center justify-between text-xs text-rose-300">
                                    <div className="flex items-center gap-2">
                                        <ShieldAlert size={15} className="text-rose-400 shrink-0" />
                                        <span><strong>Opted Out:</strong> Customer sent STOP keyword. Free-form outbound messaging is disabled. Use an approved Meta utility/marketing template to re-engage.</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            toggleConversationOptOut(selectedConv.id, false);
                                            updateLeadConsent({
                                                leadId: selectedConv.lead_id,
                                                phone: selectedConv.lead_phone,
                                                customerId: selectedConv.customerId,
                                                consentStatus: 'Opted In',
                                                source: 'Shared Inbox Opt-In Restore',
                                            });
                                            toast.success('Customer opt-out cleared.');
                                        }}
                                        className="underline text-[11px] font-bold text-rose-700 hover:text-rose-900 shrink-0 ml-3"
                                    >
                                        Clear Opt-out
                                    </button>
                                </div>
                            )}

                            {/* Disconnected Notice Banner */}
                            {!account.connected && (
                                <div className="bg-rose-500/10 border-b border-rose-500/20 px-4 py-2 flex items-center justify-between text-xs text-rose-300">
                                    <div className="flex items-center gap-2">
                                        <AlertCircle size={14} className="text-rose-400 shrink-0" />
                                        <span>WhatsApp Business is disconnected. Reconnect to send messages.</span>
                                    </div>
                                    <button
                                        onClick={() => setIsConnectModalOpen(true)}
                                        className="underline font-bold text-white hover:text-rose-200 ml-2"
                                    >
                                        Connect Now
                                    </button>
                                </div>
                            )}

                            {inboxViewMode === 'notes' ? (
                                <div className="flex-1 flex flex-col p-6 space-y-4 overflow-y-auto bg-[#111318]">
                                    <div className="bg-[#16181D] border border-amber-500/30 p-4 rounded-2xl">
                                        <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider mb-1">
                                            <FileText size={15} /> Internal Agent Notes (Team Only)
                                        </div>
                                        <p className="text-xs text-slate-400">
                                            Notes recorded here are visible only to your team agents and administrators. They are never dispatched to the customer on WhatsApp.
                                        </p>
                                    </div>

                                    {/* Existing Notes */}
                                    <div className="flex-1 space-y-2.5 overflow-y-auto">
                                        {(selectedConv.notes ? selectedConv.notes.split('\n').filter(Boolean) : ['Initial contact inquiry received.']).map((note, idx) => (
                                            <div key={idx} className="bg-[#1C1F26] border border-[#2D333B] p-3.5 rounded-xl text-xs space-y-1">
                                                <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                                    <span>Agent Note #{idx + 1}</span>
                                                    <span>Persisted</span>
                                                </div>
                                                <p className="text-slate-200 leading-relaxed">{note}</p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Add New Note */}
                                    <div className="pt-2 border-t border-[#2D333B] flex flex-col sm:flex-row gap-2">
                                        <input
                                            type="text"
                                            value={newInternalNote}
                                            onChange={(e) => setNewInternalNote(e.target.value)}
                                            placeholder="Write an internal note about this contact (Enter to save)..."
                                            className="flex-1 bg-[#1C1F26] border border-[#2D333B] rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-amber-400"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && newInternalNote.trim()) {
                                                    const updatedNotes = [selectedConv.notes, newInternalNote.trim()].filter(Boolean).join('\n');
                                                    updateConversationNotes(selectedConv.id, updatedNotes);
                                                    setNewInternalNote('');
                                                    toast.success('Internal note saved.');
                                                }
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (!newInternalNote.trim()) return;
                                                const updatedNotes = [selectedConv.notes, newInternalNote.trim()].filter(Boolean).join('\n');
                                                updateConversationNotes(selectedConv.id, updatedNotes);
                                                setNewInternalNote('');
                                                toast.success('Internal note saved.');
                                            }}
                                            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded-xl font-bold text-xs shadow transition-all active:scale-95"
                                        >
                                            Add Note
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Messages Thread Container */}
                                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 md:p-6 space-y-3 sm:space-y-3.5 custom-scrollbar">
                                {messages.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
                                        <MessageSquare size={36} className="text-slate-600 mb-2" />
                                        <p className="text-sm font-bold text-slate-300">No message history</p>
                                        <p className="text-xs text-slate-500 max-w-xs mt-1">Send a message below or click Simulate Reply to start the conversation.</p>
                                    </div>
                                ) : (
                                    messages.map((msg) => {
                                        const isAgent = msg.sender_type === 'Agent';

                                        return (
                                            <div 
                                                key={msg.id} 
                                                className={`flex min-w-0 ${isAgent ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`max-w-[85%] sm:max-w-[70%] min-w-0 rounded-2xl p-3.5 relative shadow-sm transition-all ${
                                                        isAgent 
                                                            ? 'bg-purple-600 text-white rounded-tr-sm' 
                                                            : 'max-lg:!bg-white bg-[#1C1F26] border border-[#BAE3FF] lg:border-[#2D333B] text-[#182B36] lg:text-slate-200 rounded-tl-sm'
                                                    }`}
                                                >
                                                    <p
                                                        className={`text-sm leading-relaxed whitespace-pre-wrap break-words ${
                                                            !isAgent ? 'max-lg:!text-[#182B36] max-lg:font-medium' : ''
                                                        }`}
                                                    >
                                                        {msg.message}
                                                    </p>

                                                    {/* Message Metadata & Delivery Tracking Ticks */}
                                                    <div className={`flex items-center justify-end gap-1.5 mt-1.5 pt-1 text-[10px] ${
                                                        isAgent
                                                            ? 'border-t border-white/15 text-white/90'
                                                            : 'border-t border-sky-100 text-[#486581] lg:border-white/10 lg:opacity-80'
                                                    }`}>
                                                        <span>
                                                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>

                                                        {/* Delivery Status Indicator for Agent Messages */}
                                                        {isAgent && (
                                                            <div 
                                                                className="flex items-center gap-1 cursor-pointer select-none"
                                                                onClick={() => cycleMessageStatus(selectedConv.id, msg.id)}
                                                                title={`Delivery Status: ${msg.status || 'sent'}. Click to cycle status.`}
                                                            >
                                                                {msg.status === 'read' && (
                                                                    <div className="flex items-center text-cyan-300 font-bold" title="Read by customer">
                                                                        <CheckCheck size={14} className="stroke-[2.5]" />
                                                                    </div>
                                                                )}
                                                                {msg.status === 'delivered' && (
                                                                    <div className="flex items-center text-slate-200" title="Delivered to recipient">
                                                                        <CheckCheck size={14} className="stroke-[2]" />
                                                                    </div>
                                                                )}
                                                                {msg.status === 'sent' && (
                                                                    <div className="flex items-center text-slate-200" title="Sent to WhatsApp servers">
                                                                        <Check size={13} className="stroke-[2]" />
                                                                    </div>
                                                                )}
                                                                {msg.status === 'failed' && (
                                                                    <div className="flex items-center text-rose-300 font-bold gap-1" title={msg.error_reason || 'Delivery failed'}>
                                                                        <AlertCircle size={13} />
                                                                        <span>Failed</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Failed Delivery Inline Retry Banner */}
                                                    {isAgent && msg.status === 'failed' && (
                                                        <div className="mt-2 pt-2 border-t border-rose-400/30 flex items-center justify-between gap-2 text-xs text-rose-200">
                                                            <span className="text-[11px] truncate">{msg.error_reason || 'Message failed to deliver'}</span>
                                                            <button
                                                                onClick={() => handleRetry(msg.id)}
                                                                disabled={retryingMsgId === msg.id}
                                                                className="px-2 py-0.5 bg-rose-500/20 hover:bg-rose-500/40 text-white rounded font-bold text-[11px] transition-colors flex items-center gap-1 shrink-0 border border-rose-400/40"
                                                            >
                                                                <RotateCcw size={11} className={retryingMsgId === msg.id ? 'animate-spin' : ''} />
                                                                Retry
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Message Composer */}
                            <div className="p-3 md:p-4 bg-[#111318] border-t border-[#1E232B] shrink-0 z-10">
                                <form onSubmit={handleSend} className="relative">
                                    <textarea 
                                        ref={textareaRef}
                                        rows={1}
                                        placeholder={
                                            selectedConv.optedOut
                                                ? "Opted out (STOP). Use approved template..."
                                                : account.connected 
                                                    ? `Type a ${selectedChannel === 'telegram' ? 'Telegram' : 'WhatsApp'} message...`
                                                    : "Account disconnected. Reconnect above..."
                                        }
                                        value={newMessage}
                                        disabled={!account.connected || Boolean(selectedConv.optedOut)}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        className="block w-full min-h-[44px] bg-[#1C1F26] border border-[#2D333B] text-white rounded-xl py-2.5 pl-4 pr-12 focus:outline-none focus:border-[#8B5CF6] transition-colors text-sm leading-snug resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                                        style={{ maxHeight: '120px' }}
                                    />
                                    <div className="absolute inset-y-0 right-2.5 flex items-center">
                                        <button 
                                            type="submit"
                                            disabled={!newMessage.trim() || !account.connected || Boolean(selectedConv.optedOut)}
                                            className="p-2 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-[#8B5CF6]/20 active:scale-95"
                                            title="Send message (Enter)"
                                        >
                                            <Send size={15} />
                                        </button>
                                    </div>
                                </form>

                                {showEmojiPicker && (
                                    <div className="mt-2 p-2 rounded-xl bg-[#1C1F26] border border-[#2D333B] flex flex-wrap gap-2">
                                        {['👋', '✅', '📅', '📄', '🎉', '🙏', '👍', '💬'].map((em) => (
                                            <button
                                                key={em}
                                                type="button"
                                                onClick={() => {
                                                    setNewMessage((prev) => `${prev}${em}`);
                                                    setShowEmojiPicker(false);
                                                }}
                                                className="px-2 py-1 rounded hover:bg-[#2D333B] text-base"
                                            >
                                                {em}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                {/* Action Shortcuts Bar */}
                                <div className="flex flex-wrap items-center justify-between gap-2 mt-2 px-1 text-[11px] font-bold text-slate-400">
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <button type="button" onClick={() => setShowEmojiPicker((v) => !v)} className="flex items-center gap-1 hover:text-white transition-colors"><Smile size={13} /> Emoji</button>
                                        <label className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer">
                                            <Paperclip size={13} /> Attach
                                            <input
                                                type="file"
                                                className="hidden"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        setNewMessage((prev) => `${prev ? prev + ' ' : ''}[Attachment: ${file.name}]`);
                                                        toast.info(`Attached "${file.name}" (demo)`);
                                                    }
                                                }}
                                            />
                                        </label>
                                        <button 
                                            type="button"
                                            onClick={() => setNewMessage('Hello! Here is the updated information you requested.')}
                                            disabled={Boolean(selectedConv.optedOut)}
                                            className="flex items-center gap-1 hover:text-white transition-colors text-[#8B5CF6] disabled:opacity-50"
                                        >
                                            Quick Reply
                                        </button>
                                        {selectedChannel === 'telegram' && (
                                            <button
                                                type="button"
                                                onClick={() => setNewMessage('/pricing [Inline Buttons: View Plans | Book Demo]')}
                                                className="flex items-center gap-1 text-sky-400 hover:text-sky-300"
                                            >
                                                /bot-buttons
                                            </button>
                                        )}
                                    </div>
                                    <span className="text-[10px] text-slate-500 font-mono">
                                        Press Enter ↵ to Send
                                    </span>
                                </div>
                            </div>
                            </>
                            )}
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
                            <MessageSquareOff size={56} className="text-slate-600 mb-3" />
                            <h3 className="text-base font-bold text-white mb-1">No conversation selected</h3>
                            <p className="text-xs text-slate-500 max-w-xs">Select a contact from the list on the left to start viewing and sending WhatsApp messages.</p>
                        </div>
                    )}
                </div>
            </div>
            </>
            )}

            {/* Modals */}
            <WhatsAppConnectModal />
            <WhatsAppDisconnectModal />
        </div>
    );
};

export default SimpleInbox;
