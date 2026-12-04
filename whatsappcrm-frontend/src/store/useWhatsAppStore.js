import { create } from 'zustand';
import { 
    initialWhatsAppAccount, 
    initialWhatsAppConversations, 
    initialWhatsAppMessages 
} from '../mock/whatsapp/mockWhatsAppConversations';

const STORAGE_KEY = 'whatsapp_crm_dev1_store_v2';

const buildInitialAccountsByCustomer = () => ({
    'cust-001': { ...initialWhatsAppAccount, customerId: 'cust-001', businessName: 'Apex Digital Official', phone: '+1 (555) 210-8840', connected: true, status: 'connected', qualityRating: 'High (Green)', messagingLimit: '100K/day' },
    'cust-002': { ...initialWhatsAppAccount, customerId: 'cust-002', businessName: 'NovaRetail Official Store', phone: '+44 20 7946 0921', connected: true, status: 'connected', qualityRating: 'High (Green)', messagingLimit: '50K/day' },
    'cust-003': { ...initialWhatsAppAccount, customerId: 'cust-003', businessName: 'Crescent Health Desk', phone: '+971 4 321 9900', connected: true, status: 'connected', qualityRating: 'High (Green)', messagingLimit: '100K/day' },
    'cust-004': { ...initialWhatsAppAccount, customerId: 'cust-004', businessName: 'Horizon Commerce Support', phone: '+91 22 4000 7788', connected: true, status: 'connected', qualityRating: 'Medium (Yellow)', messagingLimit: '10K/day' },
    'cust-007': { connected: false, status: 'disconnected', businessName: 'BlankCanvas Trial Co', phone: '', verified: false, qualityRating: 'Unverified', messagingLimit: '250/day', channelType: 'Not Connected', lastSynced: 'Never' },
});

// Helper to load persisted state from localStorage safely
const loadPersistedState = () => {
    try {
        const item = localStorage.getItem(STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            return {
                account: parsed.account || initialWhatsAppAccount,
                accountsByCustomer: parsed.accountsByCustomer || buildInitialAccountsByCustomer(),
                conversations: parsed.conversations || initialWhatsAppConversations,
                messagesStore: parsed.messagesStore || initialWhatsAppMessages,
                selectedConvId: parsed.selectedConvId || initialWhatsAppConversations[0]?.id || null,
            };
        }
    } catch (err) {
        console.warn('[WhatsApp Store] Failed to load localStorage state:', err);
    }
    return {
        account: initialWhatsAppAccount,
        accountsByCustomer: buildInitialAccountsByCustomer(),
        conversations: initialWhatsAppConversations,
        messagesStore: initialWhatsAppMessages,
        selectedConvId: initialWhatsAppConversations[0]?.id || null,
    };
};

// Helper to save to localStorage
const persistState = (state) => {
    try {
        const payload = {
            account: state.account,
            accountsByCustomer: state.accountsByCustomer,
            conversations: state.conversations,
            messagesStore: state.messagesStore,
            selectedConvId: state.selectedConvId,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
        console.warn('[WhatsApp Store] Failed to persist state:', err);
    }
};

const initialData = loadPersistedState();

const useWhatsAppStore = create((set, get) => ({
    account: initialData.account,
    accountsByCustomer: initialData.accountsByCustomer,
    conversations: initialData.conversations,
    messagesStore: initialData.messagesStore,
    selectedConvId: initialData.selectedConvId,
    searchTerm: '',
    filterTab: 'all', // 'all' | 'unread' | 'read'
    channelFilter: 'all', // 'all' | 'WhatsApp' | 'Telegram'
    categoryTab: 'All Contacts', // 'All Contacts' | 'Order Request' | 'Unreplied' | 'Tickets'
    isStatsOpen: true,
    isConnectModalOpen: false,
    isDisconnectModalOpen: false,
    mobileView: 'list', // 'list' | 'chat'

    // Navigation & UI state
    setSelectedConvId: (id) => {
        set((state) => {
            const nextConversations = state.conversations.map((c) =>
                c.id === id ? { ...c, unread_count: 0 } : c
            );
            const nextState = {
                ...state,
                selectedConvId: id,
                conversations: nextConversations,
                mobileView: 'chat',
            };
            persistState(nextState);
            return nextState;
        });
    },

    setMobileView: (view) => set({ mobileView: view }),
    setSearchTerm: (term) => set({ searchTerm: term }),
    setFilterTab: (tab) => set({ filterTab: tab }),
    setChannelFilter: (channelFilter) => set({ channelFilter }),
    setCategoryTab: (tab) => set({ categoryTab: tab }),
    setIsStatsOpen: (open) => set({ isStatsOpen: open }),
    setIsConnectModalOpen: (open) => set({ isConnectModalOpen: open }),
    setIsDisconnectModalOpen: (open) => set({ isDisconnectModalOpen: open }),

    getAccountForCustomer: (customerId) => {
        const state = get();
        if (!customerId || customerId === 'platform' || customerId === 'All') {
            return state.account;
        }
        return state.accountsByCustomer?.[customerId] || {
            connected: false,
            status: 'disconnected',
            businessName: 'Not Connected',
            phone: '',
            verified: false,
            qualityRating: 'Unverified',
            messagingLimit: '250/day',
            channelType: 'WhatsApp Cloud API',
            lastSynced: 'Never',
        };
    },

    // Account Actions (per-tenant aware)
    connectAccount: (customData = {}, customerId = null) => {
        set((state) => {
            const targetCid = customerId || customData.customerId || 'cust-001';
            const prevAcc = state.accountsByCustomer?.[targetCid] || state.account;
            const nextAccount = {
                ...prevAcc,
                customerId: targetCid,
                connected: true,
                status: 'connected',
                verified: true,
                businessName: customData.businessName || prevAcc.businessName || 'WhatsApp Business Cloud',
                phone: customData.phone || prevAcc.phone || '+1 (555) 019-2834',
                wabaId: customData.wabaId || prevAcc.wabaId || `WABA-${targetCid.toUpperCase()}-901`,
                channelType: customData.channelType || 'WhatsApp Cloud API (Embedded Signup)',
                lastSynced: 'Just now',
                qualityRating: 'High (Green)',
                messagingLimit: customData.messagingLimit || '10K/day',
            };
            const nextMap = { ...state.accountsByCustomer, [targetCid]: nextAccount };
            const nextState = {
                ...state,
                account: targetCid === 'cust-001' ? nextAccount : state.account,
                accountsByCustomer: nextMap,
                isConnectModalOpen: false,
            };
            persistState(nextState);
            return nextState;
        });
    },

    setAccountStatus: (status, customerId = 'cust-001') => {
        set((state) => {
            const prevAcc = state.accountsByCustomer?.[customerId] || state.account;
            const nextAccount = { ...prevAcc, status };
            const nextMap = { ...state.accountsByCustomer, [customerId]: nextAccount };
            const nextState = { ...state, account: customerId === 'cust-001' ? nextAccount : state.account, accountsByCustomer: nextMap };
            persistState(nextState);
            return nextState;
        });
    },

    disconnectAccount: (customerId = 'cust-001') => {
        set((state) => {
            const prevAcc = state.accountsByCustomer?.[customerId] || state.account;
            const nextAccount = {
                ...prevAcc,
                connected: false,
                status: 'disconnected',
                lastSynced: 'Disconnected',
            };
            const nextMap = { ...state.accountsByCustomer, [customerId]: nextAccount };
            const nextState = {
                ...state,
                account: customerId === 'cust-001' ? nextAccount : state.account,
                accountsByCustomer: nextMap,
                isDisconnectModalOpen: false,
            };
            persistState(nextState);
            return nextState;
        });
    },

    reconnectAccount: (customerId = 'cust-001') => {
        set((state) => {
            const prevAcc = state.accountsByCustomer?.[customerId] || state.account;
            const nextAccount = {
                ...prevAcc,
                connected: true,
                status: 'connected',
                lastSynced: 'Just now',
            };
            const nextMap = { ...state.accountsByCustomer, [customerId]: nextAccount };
            const nextState = { ...state, account: customerId === 'cust-001' ? nextAccount : state.account, accountsByCustomer: nextMap };
            persistState(nextState);
            return nextState;
        });
    },

    assignConversation: (convId, assigneeId) => {
        set((state) => {
            const nextConversations = state.conversations.map((c) =>
                c.id === convId ? { ...c, assigned_to: assigneeId || '' } : c
            );
            const nextState = { ...state, conversations: nextConversations };
            persistState(nextState);
            return nextState;
        });
    },

    updateConversationTags: (convId, tags = []) => {
        set((state) => {
            const nextConversations = state.conversations.map((c) =>
                c.id === convId ? { ...c, tags, tag: tags[0] || c.tag } : c
            );
            const nextState = { ...state, conversations: nextConversations };
            persistState(nextState);
            return nextState;
        });
    },

    updateConversationNotes: (convId, notes = '') => {
        set((state) => {
            const nextConversations = state.conversations.map((c) =>
                c.id === convId ? { ...c, notes } : c
            );
            const nextState = { ...state, conversations: nextConversations };
            persistState(nextState);
            return nextState;
        });
    },

    toggleConversationOptOut: (convId, optedOut) => {
        set((state) => {
            const nextConversations = state.conversations.map((c) =>
                c.id === convId ? { ...c, optedOut: Boolean(optedOut) } : c
            );
            const nextState = { ...state, conversations: nextConversations };
            persistState(nextState);
            return nextState;
        });
    },

    toggleAiHandover: (convId, aiPaused) => {
        set((state) => {
            const nextConversations = state.conversations.map((c) =>
                c.id === convId ? { ...c, aiPaused: Boolean(aiPaused) } : c
            );
            const nextState = { ...state, conversations: nextConversations };
            persistState(nextState);
            return nextState;
        });
    },

    openOrCreateConversationForLead: (lead) => {
        if (!lead) return null;
        const state = get();
        const leadPhoneTail = String(lead.phone || '').replace(/\D/g, '').slice(-9);
        const existing = state.conversations.find((c) => {
            if (lead.customerId && c.customerId !== lead.customerId) return false;
            if (lead.id && String(c.lead_id) === String(lead.id)) return true;
            const cTail = String(c.lead_phone || '').replace(/\D/g, '').slice(-9);
            return leadPhoneTail.length >= 7 && cTail === leadPhoneTail;
        });
        if (existing) {
            get().setSelectedConvId(existing.id);
            return existing.id;
        }
        const newConvId = `conv-${Date.now()}`;
        const newConv = {
            id: newConvId,
            customerId: lead.customerId || 'cust-001',
            assigned_to: lead.assigned_to || '',
            lead_id: lead.id || null,
            lead_name: lead.name || 'New Contact',
            lead_phone: lead.phone || '',
            unread_count: 0,
            channel: lead.source === 'Telegram' ? 'Telegram' : 'WhatsApp',
            tag: lead.stage || 'New Lead',
            tags: [lead.stage || 'New Lead'],
            notes: '',
            optedOut: lead.consentStatus === 'Opted Out',
            aiPaused: false,
            lastInboundAt: new Date().toISOString(),
            last_message: 'Started direct CRM conversation thread',
            last_message_time: new Date().toISOString(),
            last_message_status: 'sent',
        };
        const nextConversations = [newConv, ...state.conversations];
        const nextMessagesStore = { ...state.messagesStore, [newConvId]: [] };
        const nextState = {
            ...state,
            conversations: nextConversations,
            messagesStore: nextMessagesStore,
            selectedConvId: newConvId,
            mobileView: 'chat',
        };
        persistState(nextState);
        set(nextState);
        return newConvId;
    },

    // Send Outgoing Message with Predictable Status Progression
    sendMessage: (convId, text, forceStatus = null) => {
        if (!text || !text.trim() || !convId) return;

        const messageId = 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
        const timestamp = new Date().toISOString();
        const initialStatus = forceStatus || 'sent';

        const newMsg = {
            id: messageId,
            conversation_id: convId,
            sender_type: 'Agent',
            message: text.trim(),
            created_at: timestamp,
            status: initialStatus,
            error_reason: initialStatus === 'failed' ? 'Simulated delivery failure' : null,
        };

        set((state) => {
            const convMessages = state.messagesStore[convId] || [];
            const nextMessagesStore = {
                ...state.messagesStore,
                [convId]: [...convMessages, newMsg],
            };

            const nextConversations = state.conversations.map((c) =>
                c.id === convId
                    ? {
                          ...c,
                          last_message: text.trim(),
                          last_message_time: timestamp,
                          last_message_status: initialStatus,
                      }
                    : c
            );

            const nextState = {
                ...state,
                messagesStore: nextMessagesStore,
                conversations: nextConversations,
            };
            persistState(nextState);
            return nextState;
        });

        // Predictable status transitions: sent -> delivered -> read (unless forced failed/sent)
        if (!forceStatus) {
            // Stage 1: Transition to 'delivered' after 1.4s
            setTimeout(() => {
                const currentStatus = get().messagesStore[convId]?.find((m) => m.id === messageId)?.status;
                if (currentStatus === 'sent') {
                    get().updateMessageStatus(convId, messageId, 'delivered');
                }
            }, 1400);

            // Stage 2: Transition to 'read' after 2.8s
            setTimeout(() => {
                const currentStatus = get().messagesStore[convId]?.find((m) => m.id === messageId)?.status;
                if (currentStatus === 'delivered') {
                    get().updateMessageStatus(convId, messageId, 'read');
                }
            }, 2800);
        }

        return messageId;
    },

    // Update Message Status (e.g. from sent -> delivered -> read)
    updateMessageStatus: (convId, messageId, newStatus) => {
        set((state) => {
            const convMessages = state.messagesStore[convId] || [];
            let hasUpdated = false;

            const nextConvMessages = convMessages.map((msg) => {
                if (msg.id === messageId) {
                    hasUpdated = true;
                    return {
                        ...msg,
                        status: newStatus,
                        error_reason: newStatus === 'failed' ? (msg.error_reason || 'Simulated delivery failure') : null,
                    };
                }
                return msg;
            });

            if (!hasUpdated) return state;

            const nextMessagesStore = {
                ...state.messagesStore,
                [convId]: nextConvMessages,
            };

            // Update conversation last_message_status if this was the last message
            const lastMsg = nextConvMessages[nextConvMessages.length - 1];
            const nextConversations = state.conversations.map((c) =>
                c.id === convId && lastMsg?.id === messageId
                    ? { ...c, last_message_status: newStatus }
                    : c
            );

            const nextState = {
                ...state,
                messagesStore: nextMessagesStore,
                conversations: nextConversations,
            };
            persistState(nextState);
            return nextState;
        });
    },

    // Retry a Failed Message (Updates existing message in place without creating a duplicate!)
    retryMessage: (convId, messageId) => {
        const state = get();
        const convMessages = state.messagesStore[convId] || [];
        const targetMsg = convMessages.find((m) => m.id === messageId);
        if (!targetMsg || targetMsg.status !== 'failed') return;

        // Transition from 'failed' to 'sent'
        get().updateMessageStatus(convId, messageId, 'sent');

        // Predictable follow-through: sent -> delivered -> read
        setTimeout(() => {
            get().updateMessageStatus(convId, messageId, 'delivered');
        }, 1200);

        setTimeout(() => {
            get().updateMessageStatus(convId, messageId, 'read');
        }, 2400);
    },

    // Simulate Customer Incoming Reply
    simulateCustomerReply: (convId, customText = null) => {
        const targetConvId = convId || get().selectedConvId;
        if (!targetConvId) return;

        const repliesPool = [
            'Thank you for confirming! I will check and get back to you shortly.',
            'Could you please share more information regarding the enterprise plan tiers?',
            'Sounds great. I am ready to schedule the consultation call.',
            'Yes, that works perfectly for my schedule. Thanks for the quick update!',
            'Got it! What are the primary steps needed for onboarding?'
        ];

        const text = customText || repliesPool[Math.floor(Math.random() * repliesPool.length)];
        const messageId = 'msg-reply-' + Date.now();
        const timestamp = new Date().toISOString();

        const incomingMsg = {
            id: messageId,
            conversation_id: targetConvId,
            sender_type: 'Customer',
            message: text,
            created_at: timestamp,
            status: null, // Incoming messages do not have outgoing delivery ticks
        };

        set((state) => {
            const isCurrentlySelected = state.selectedConvId === targetConvId;
            const convMessages = state.messagesStore[targetConvId] || [];
            const isStopKeyword = /^\s*(stop|unsubscribe|optout|opt-out)\s*$/i.test(text);

            const nextMessagesStore = {
                ...state.messagesStore,
                [targetConvId]: [...convMessages, incomingMsg],
            };

            const nextConversations = state.conversations.map((c) =>
                c.id === targetConvId
                    ? {
                          ...c,
                          optedOut: isStopKeyword ? true : c.optedOut,
                          lastInboundAt: timestamp,
                          last_message: text,
                          last_message_time: timestamp,
                          last_message_status: null,
                          unread_count: isCurrentlySelected ? 0 : (c.unread_count || 0) + 1,
                      }
                    : c
            );

            const nextState = {
                ...state,
                messagesStore: nextMessagesStore,
                conversations: nextConversations,
            };
            persistState(nextState);
            return nextState;
        });
    },

    // Demo Helper: Cycle Status on Message Click (for easy interactive reviewer testing)
    cycleMessageStatus: (convId, messageId) => {
        const msg = get().messagesStore[convId]?.find((m) => m.id === messageId);
        if (!msg || msg.sender_type !== 'Agent') return;

        const order = ['sent', 'delivered', 'read', 'failed'];
        const currentIndex = order.indexOf(msg.status || 'sent');
        const nextStatus = order[(currentIndex + 1) % order.length];

        get().updateMessageStatus(convId, messageId, nextStatus);
    },

    // Reset Store to initial mock dataset
    resetToDefaultData: () => {
        localStorage.removeItem(STORAGE_KEY);
        set({
            account: initialWhatsAppAccount,
            conversations: initialWhatsAppConversations,
            messagesStore: initialWhatsAppMessages,
            selectedConvId: initialWhatsAppConversations[0]?.id || null,
            searchTerm: '',
            filterTab: 'all',
            mobileView: 'list',
        });
    },

    // Dynamic Statistics Calculation
    getStats: (forSelectedConvOnly = false) => {
        const state = get();
        let targetMessages = [];

        if (forSelectedConvOnly && state.selectedConvId) {
            targetMessages = state.messagesStore[state.selectedConvId] || [];
        } else {
            Object.values(state.messagesStore).forEach((list) => {
                if (Array.isArray(list)) {
                    targetMessages.push(...list);
                }
            });
        }

        const total = targetMessages.length;
        const incoming = targetMessages.filter((m) => m.sender_type === 'Customer').length;
        const outgoing = targetMessages.filter((m) => m.sender_type === 'Agent');
        const outgoingCount = outgoing.length;

        const sent = outgoing.filter((m) => m.status === 'sent').length;
        const delivered = outgoing.filter((m) => m.status === 'delivered').length;
        const read = outgoing.filter((m) => m.status === 'read').length;
        const failed = outgoing.filter((m) => m.status === 'failed').length;

        return {
            total,
            incoming,
            outgoing: outgoingCount,
            sent,
            delivered,
            read,
            failed,
        };
    },
}));

export default useWhatsAppStore;
