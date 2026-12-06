import { create } from 'zustand';
import { apiRequest, isApiAuthEnabled } from '../services/api';
import { 
    initialSalesAgentProviders, 
    initialSalesAgentConfig, 
    initialDemoConversation, 
    initialSalesAgentActivities,
    generateSimulatedAIResponse 
} from '../mock/whatsapp/mockWhatsAppSalesAgent';
import useAppStore from './useStore';

const CONFIG_STORAGE_KEY = 'whatsapp_crm_sales_agent_dev1_v2';
const PROVIDERS_STORAGE_KEY = 'whatsapp_crm_sales_agent_providers_v2';
const ACTIVITY_STORAGE_KEY = 'whatsapp_crm_sales_agent_activity_dev1_v1';
const CHAT_STORAGE_KEY = 'whatsapp_crm_sales_agent_chat_dev1_v1';

const clearLegacySalesAgentStorage = () => {
    if (!isApiAuthEnabled()) return;
    try {
        [CONFIG_STORAGE_KEY, PROVIDERS_STORAGE_KEY, ACTIVITY_STORAGE_KEY, CHAT_STORAGE_KEY].forEach((k) =>
            localStorage.removeItem(k)
        );
    } catch {
        // ignore storage cleanup errors
    }
};
clearLegacySalesAgentStorage();

const loadPersistedProviders = () => {
    if (isApiAuthEnabled()) return initialSalesAgentProviders;
    try {
        const item = localStorage.getItem(PROVIDERS_STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            if (parsed && typeof parsed === 'object') return parsed;
        }
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to load providers:', err);
    }
    return initialSalesAgentProviders;
};

const persistProviders = (providers) => {
    if (isApiAuthEnabled()) return;
    try {
        localStorage.setItem(PROVIDERS_STORAGE_KEY, JSON.stringify(providers));
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to persist providers:', err);
    }
};

const loadPersistedConfig = () => {
    if (isApiAuthEnabled()) {
        return {
            ...initialSalesAgentConfig,
            knowledgeBase: [],
        };
    }
    try {
        const item = localStorage.getItem(CONFIG_STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            if (parsed && typeof parsed === 'object') return parsed;
        }
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to load config:', err);
    }
    return initialSalesAgentConfig;
};

const persistConfig = (config) => {
    if (isApiAuthEnabled()) return;
    try {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to persist config:', err);
    }
};

const loadPersistedActivities = () => {
    if (isApiAuthEnabled()) return [];
    try {
        const item = localStorage.getItem(ACTIVITY_STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to load activities:', err);
    }
    return initialSalesAgentActivities;
};

const persistActivities = (activities) => {
    if (isApiAuthEnabled()) return;
    try {
        localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(activities));
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to persist activities:', err);
    }
};

const loadPersistedChat = () => {
    if (isApiAuthEnabled()) return [];
    try {
        const item = localStorage.getItem(CHAT_STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to load chat:', err);
    }
    return initialDemoConversation;
};

const persistChat = (chat) => {
    if (isApiAuthEnabled()) return;
    try {
        localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chat));
    } catch (err) {
        console.warn('[SalesAgentStore] Failed to persist chat:', err);
    }
};

let pendingResponseTimeout = null;

const useWhatsAppSalesAgentStore = create((set, get) => ({
    config: loadPersistedConfig(),
    providers: loadPersistedProviders(),
    chatMessages: loadPersistedChat(),
    activityHistory: loadPersistedActivities(),

    // UI States
    isTyping: false,
    activeConfigModal: null, // null | 'provider' | 'messageFormat' | 'businessInfo' | 'language' | 'imageRecognition'
    selectedActivityForDetail: null,
    activitySearchQuery: '',
    activityFilter: 'all',
    connectionTesting: false,
    connectionTestResult: null,
    loadingSalesAgent: false,
    salesAgentError: null,

    fetchAiAgent: async (customerId = null) => {
        if (!isApiAuthEnabled()) return;
        set({ loadingSalesAgent: true, salesAgentError: null });
        try {
            const query = customerId && customerId !== 'All' && customerId !== 'platform'
                ? `?customerId=${encodeURIComponent(customerId)}`
                : '';
            const res = await apiRequest(`/ai-agent${query}`);
            const data = res?.data || {};
            const cfg = data.config || data;
            const kb = Array.isArray(data.knowledgeItems)
                ? data.knowledgeItems
                : (Array.isArray(cfg.knowledgeItems) ? cfg.knowledgeItems : (get().config.knowledgeBase || []));
            set((state) => ({
                config: {
                    ...state.config,
                    agentEnabled: cfg.agentEnabled ?? state.config.agentEnabled,
                    automationEnabled: cfg.automationEnabled ?? state.config.automationEnabled,
                    selectedProvider: cfg.selectedProvider || state.config.selectedProvider,
                    autoFallbackEnabled: cfg.autoFallbackEnabled ?? state.config.autoFallbackEnabled,
                    fallbackProvider: cfg.fallbackProvider ?? state.config.fallbackProvider,
                    monthlySpendCapUsd: cfg.monthlySpendCapUsd ?? state.config.monthlySpendCapUsd,
                    businessGuidelines: cfg.systemInstructions ?? state.config.businessGuidelines,
                    ...(cfg.settings && typeof cfg.settings === 'object' ? cfg.settings : {}),
                    knowledgeBase: kb,
                },
                loadingSalesAgent: false,
                salesAgentError: null,
            }));
        } catch (err) {
            set({ loadingSalesAgent: false, salesAgentError: err?.message || 'Failed to load AI Sales Agent' });
            throw err;
        }
    },

    // Controls
    toggleAgent: async (val) => {
        const current = get().config;
        const newStatus = typeof val === 'boolean' ? val : !current.agentEnabled;
        if (isApiAuthEnabled()) {
            await apiRequest('/ai-agent', {
                method: 'PUT',
                body: { agentEnabled: newStatus },
            });
        }
        const updated = { ...current, agentEnabled: newStatus };
        persistConfig(updated);

        // Safely cancel any pending simulated response if agent is disabled
        if (!newStatus && pendingResponseTimeout) {
            clearTimeout(pendingResponseTimeout);
            pendingResponseTimeout = null;
            set({ isTyping: false });
        }

        get().logActivity({
            conversationName: 'Master Agent State',
            provider: get().providers[updated.selectedProvider]?.name || 'AI Provider',
            activityType: 'Agent Toggled',
            details: `Sales Agent ${newStatus ? 'Activated' : 'Disabled'} by user.`,
            status: 'Success'
        });

        set({ config: updated });
    },

    toggleAutomation: async (val) => {
        const current = get().config;
        const newStatus = typeof val === 'boolean' ? val : !current.automationEnabled;
        if (isApiAuthEnabled()) {
            await apiRequest('/ai-agent', {
                method: 'PUT',
                body: { automationEnabled: newStatus },
            });
        }
        const updated = { ...current, automationEnabled: newStatus };
        persistConfig(updated);

        get().logActivity({
            conversationName: 'Message Automation Engine',
            provider: get().providers[updated.selectedProvider]?.name || 'AI Provider',
            activityType: 'Agent Toggled',
            details: `Message Automation ${newStatus ? 'Enabled' : 'Paused'}.`,
            status: 'Success'
        });

        set({ config: updated });
    },

    selectProvider: async (providerId) => {
        if (!get().providers[providerId]) return;
        const current = get().config;
        if (isApiAuthEnabled()) {
            await apiRequest('/ai-agent', {
                method: 'PUT',
                body: { selectedProvider: providerId },
            });
        }
        const updated = { ...current, selectedProvider: providerId };
        persistConfig(updated);

        const providerObj = get().providers[providerId];
        get().logActivity({
            conversationName: 'Provider Switch',
            provider: providerObj.name,
            activityType: 'Provider Switch',
            details: `Active AI provider switched to ${providerObj.name} (${providerObj.selectedModel}).`,
            status: 'Simulation Sandbox'
        });

        set({ config: updated });
    },

    updateProviderModel: async (providerId, modelId) => {
        const currentProviders = get().providers;
        if (!currentProviders[providerId]) return;

        const updated = {
            ...currentProviders,
            [providerId]: {
                ...currentProviders[providerId],
                selectedModel: modelId
            }
        };
        if (isApiAuthEnabled()) {
            await apiRequest('/ai-agent', {
                method: 'PUT',
                body: {
                    selectedProvider: providerId,
                    settings: {
                        ...(get().config || {}),
                        providerModels: {
                            ...(get().config?.providerModels || {}),
                            [providerId]: modelId,
                        },
                    },
                },
            });
        }
        persistProviders(updated);
        set({ providers: updated });
    },

    addKnowledgeItem: async (item) => {
        if (isApiAuthEnabled()) {
            const rawType = String(item.type || 'faq').toLowerCase();
            const safeType = ['faq', 'document', 'product', 'policy'].includes(rawType) ? rawType : 'faq';
            const res = await apiRequest('/ai-agent/knowledge', {
                method: 'POST',
                body: {
                    type: safeType,
                    title: String(item.title || 'Untitled Source').trim(),
                    content: String(item.content || '').trim(),
                },
            });
            const created = res?.data;
            set((state) => ({
                config: {
                    ...state.config,
                    knowledgeBase: [created, ...(state.config.knowledgeBase || [])],
                },
            }));
            return created;
        }
        const current = get().config;
        const nextItem = {
            id: `kb-${Date.now()}`,
            type: item.type || 'FAQ',
            title: String(item.title || 'Untitled Source').trim(),
            content: String(item.content || '').trim(),
            updatedAt: new Date().toISOString().split('T')[0],
        };
        const updated = {
            ...current,
            knowledgeBase: [nextItem, ...(current.knowledgeBase || [])],
        };
        persistConfig(updated);
        set({ config: updated });
        return nextItem;
    },

    removeKnowledgeItem: async (kbId) => {
        if (isApiAuthEnabled()) {
            await apiRequest(`/ai-agent/knowledge/${kbId}`, {
                method: 'DELETE',
            });
            set((state) => ({
                config: {
                    ...state.config,
                    knowledgeBase: (state.config.knowledgeBase || []).filter((k) => k.id !== kbId),
                },
            }));
            return;
        }
        const current = get().config;
        const updated = {
            ...current,
            knowledgeBase: (current.knowledgeBase || []).filter((k) => k.id !== kbId),
        };
        persistConfig(updated);
        set({ config: updated });
    },

    updateConfig: async (partial) => {
        const current = get().config;
        if (isApiAuthEnabled()) {
            const payload = {
                ...(partial.agentEnabled !== undefined ? { agentEnabled: partial.agentEnabled } : {}),
                ...(partial.automationEnabled !== undefined ? { automationEnabled: partial.automationEnabled } : {}),
                ...(partial.selectedProvider !== undefined ? { selectedProvider: partial.selectedProvider } : {}),
                ...(partial.autoFallbackEnabled !== undefined ? { autoFallbackEnabled: partial.autoFallbackEnabled } : {}),
                ...(partial.fallbackProvider !== undefined ? { fallbackProvider: partial.fallbackProvider } : {}),
                ...(partial.monthlySpendCapUsd !== undefined ? { monthlySpendCapUsd: Number(partial.monthlySpendCapUsd) } : {}),
                ...(partial.businessGuidelines !== undefined ? { systemInstructions: partial.businessGuidelines } : {}),
                settings: partial,
            };
            await apiRequest('/ai-agent', {
                method: 'PUT',
                body: payload,
            });
        }
        const updated = { ...current, ...partial };
        persistConfig(updated);

        get().logActivity({
            conversationName: 'Admin Configuration',
            provider: get().providers[updated.selectedProvider]?.name || 'AI Provider',
            activityType: 'Config Update',
            details: 'AI Sales Agent settings and business guidelines updated.',
            status: 'Success'
        });

        set({ config: updated, activeConfigModal: null });
    },

    simulateConnectionTest: async (providerId) => {
        const pId = providerId || get().config.selectedProvider;
        const provider = get().providers[pId];
        if (!provider) return null;

        if (isApiAuthEnabled()) {
            const result = {
                providerId: pId,
                providerName: provider.name,
                model: provider.selectedModel,
                status: 'Unavailable',
                message: 'Live AI provider ping is scheduled for Phase 2. Save your API key via Configuration.',
            };
            set({ connectionTesting: false, connectionTestResult: result });
            return result;
        }

        set({ connectionTesting: true, connectionTestResult: null });

        // Simulate network roundtrip latency
        await new Promise(resolve => setTimeout(resolve, 600));

        const simulatedPing = Math.floor(Math.random() * 40) + 110; // 110-150ms
        const result = {
            providerId: pId,
            providerName: provider.name,
            model: provider.selectedModel,
            latencyMs: simulatedPing,
            status: 'Healthy',
            message: `Simulated Ping: ${simulatedPing}ms • ${provider.name} Sandbox Operational`
        };

        get().logActivity({
            conversationName: 'Provider Diagnostics',
            provider: provider.name,
            activityType: 'Connection Test',
            details: result.message,
            status: 'Success'
        });

        set({ connectionTesting: false, connectionTestResult: result });
        return result;
    },

    sendUserMessage: (userText) => {
        const clean = (userText || '').trim();
        if (!clean) return;

        const config = get().config;
        const provider = get().providers[config.selectedProvider] || get().providers.chatgpt;

        const userMsg = {
            id: `msg-${Date.now()}`,
            sender: 'user',
            senderName: 'You (Visitor / Lead)',
            text: clean,
            timestamp: new Date().toISOString()
        };

        const updatedChat = [...get().chatMessages, userMsg];
        persistChat(updatedChat);
        set({ chatMessages: updatedChat });

        // If agent is disabled, handle accordingly
        if (!config.agentEnabled || !config.automationEnabled) {
            setTimeout(() => {
                const noticeMsg = {
                    id: `msg-notice-${Date.now()}`,
                    sender: 'system',
                    senderName: 'System Notice',
                    text: '⚠️ AI Sales Agent is currently disabled. Enable the agent above to resume simulated automated responses.',
                    timestamp: new Date().toISOString()
                };
                const withNotice = [...get().chatMessages, noticeMsg];
                persistChat(withNotice);
                set({ chatMessages: withNotice });
            }, 300);
            return;
        }

        // Trigger typing state
        set({ isTyping: true });

        // Simulate AI thinking and reply generation (600-800ms) with cancellable timeout
        if (pendingResponseTimeout) {
            clearTimeout(pendingResponseTimeout);
        }

        pendingResponseTimeout = setTimeout(() => {
            pendingResponseTimeout = null;
            const appState = useAppStore.getState();
            const tenantId = appState.selectedAccount?.id && appState.selectedAccount.id !== 'platform'
                ? appState.selectedAccount.id
                : 'cust-001';

            // Failover handling if primary outage simulation is toggled on
            let activeProvider = provider;
            let failoverUsed = false;
            if (config.simulateOutage && config.autoFallbackEnabled) {
                const fallbackId = config.selectedProvider === 'chatgpt' ? 'kimi' : 'chatgpt';
                activeProvider = get().providers[fallbackId] || provider;
                failoverUsed = true;
            }

            // Tool simulation against live tenant CRM leads & KB
            const tenantLeads = (appState.leads || []).filter((l) => l.customerId === tenantId);
            const kbHit = (config.knowledgeBase || []).find((k) =>
                clean.toLowerCase().split(/\s+/).some((word) => word.length > 3 && `${k.title} ${k.content}`.toLowerCase().includes(word))
            );
            const lowerQ = clean.toLowerCase();
            const matchedTool = lowerQ.includes('appointment') || lowerQ.includes('slot') || lowerQ.includes('meeting')
                ? `CRM Tool: check_appointments(${tenantId}) -> ${tenantLeads.length} workspace leads active`
                : (lowerQ.includes('invoice') || lowerQ.includes('payment') || lowerQ.includes('fee'))
                ? `CRM Tool: check_invoices(${tenantId}) -> Payment reminder flow synced`
                : lowerQ.includes('human') || lowerQ.includes('agent') || lowerQ.includes('support')
                ? 'CRM Tool: escalate_to_human_agent -> Handover queued in Shared Inbox'
                : null;

            let replyText = generateSimulatedAIResponse(clean, config, activeProvider);
            if (kbHit) {
                replyText = `${kbHit.content} (Source: Knowledge Base "${kbHit.title}")`;
            }
            if (matchedTool && (lowerQ.includes('human') || lowerQ.includes('agent'))) {
                replyText = 'I have flagged your request for immediate human agent takeover. A workspace specialist will continue right here in the Shared Inbox.';
            }

            // Deduct simulated AI chat token usage from workspace wallet if balance permits
            if (tenantId) {
                appState.simulateMessageDeduction({
                    customerId: tenantId,
                    category: 'AI_Chat',
                    quantity: 1,
                    note: `AI Sales Agent reply via ${activeProvider.selectedModel}`,
                });
            }

            const aiMsg = {
                id: `msg-ai-${Date.now()}`,
                sender: 'ai',
                senderName: `${config.agentDisplayName || 'AI Assistant'}`,
                provider: `${activeProvider.name} · ${activeProvider.selectedModel}${failoverUsed ? ' (Failover)' : ''}`,
                toolTrace: matchedTool || (kbHit ? `RAG Knowledge Hit: ${kbHit.type} · ${kbHit.title}` : null),
                text: replyText,
                timestamp: new Date().toISOString()
            };

            const finalizedChat = [...get().chatMessages, aiMsg];
            persistChat(finalizedChat);
            set({ chatMessages: finalizedChat, isTyping: false });

            // Log activity
            get().logActivity({
                conversationName: `Demo Lead Inquiry ("${clean.slice(0, 30)}...")`,
                provider: activeProvider.name,
                activityType: matchedTool ? 'Tool & CRM Reply' : 'Simulated Reply',
                details: `${failoverUsed ? '[Auto-Failover] ' : ''}Dispatched AI response using ${activeProvider.selectedModel}.${matchedTool ? ` Tool executed: ${matchedTool}.` : ''}`,
                status: 'Success'
            });
        }, 750);
    },

    resetConversation: () => {
        if (pendingResponseTimeout) {
            clearTimeout(pendingResponseTimeout);
            pendingResponseTimeout = null;
        }

        const config = get().config;
        const provider = get().providers[config.selectedProvider] || get().providers.chatgpt;

        const welcome = [
            {
                id: `msg-init-${Date.now()}`,
                sender: 'ai',
                senderName: `${config.agentDisplayName || 'Aria (AI Sales Agent)'}`,
                provider: `${provider.name} · ${provider.selectedModel}`,
                text: `Hello! 👋 Welcome to ${config.businessName || 'WhatsApp CRM Enterprise'}. I am ${config.agentDisplayName}, your AI Sales Specialist. How can I help you scale your customer outreach today?`,
                timestamp: new Date().toISOString()
            }
        ];
        persistChat(welcome);
        set({ chatMessages: welcome, isTyping: false });
    },

    logActivity: (activity) => {
        const newRecord = {
            id: `ACT-${Math.floor(1000 + Math.random() * 9000)}`,
            conversationName: activity.conversationName || 'General Interaction',
            provider: activity.provider || 'OpenAI ChatGPT',
            activityType: activity.activityType || 'Simulated Reply',
            details: activity.details || '',
            status: activity.status || 'Success',
            timestamp: new Date().toISOString()
        };

        const updated = [newRecord, ...get().activityHistory];
        persistActivities(updated);
        set({ activityHistory: updated });
    },

    openConfigModal: (modalType) => set({ activeConfigModal: modalType }),
    closeConfigModal: () => set({ activeConfigModal: null, connectionTestResult: null }),
    setSelectedActivityForDetail: (act) => set({ selectedActivityForDetail: act }),
    setActivitySearchQuery: (q) => set({ activitySearchQuery: q }),
    setActivityFilter: (f) => set({ activityFilter: f }),

    getDashboardStats: () => {
        const config = get().config;
        const activities = get().activityHistory || [];
        const repliesCount = activities.filter(a => a.activityType === 'Simulated Reply').length;
        const testsCount = activities.filter(a => a.activityType === 'Connection Test').length;
        const activeProviderObj = get().providers[config.selectedProvider] || get().providers.chatgpt;

        let statusLabel = 'Active';
        if (!config.agentEnabled) {
            statusLabel = 'Disabled';
        }

        return {
            status: statusLabel,
            providerName: activeProviderObj.name,
            providerModel: activeProviderObj.selectedModel,
            isConfigured: activeProviderObj.isConfigured,
            conversationsHandled: 18 + repliesCount,
            repliesGenerated: 42 + repliesCount,
            testsRun: testsCount
        };
    }
}));

export default useWhatsAppSalesAgentStore;
