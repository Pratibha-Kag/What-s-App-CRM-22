import { create } from 'zustand';
import { apiRequest, isApiAuthEnabled } from '../services/api';
import { initialWhatsAppCampaigns } from '../mock/whatsapp/mockWhatsAppCampaigns';
import useAppStore from './useStore';

const CAMPAIGNS_STORAGE_KEY = 'whatsapp_crm_campaigns_dev1_v2';

const normalizeApiCampaign = (c) => {
    const recipients = Array.isArray(c.recipients) ? c.recipients : [];
    const total = c.totalRecipients ?? recipients.length ?? 0;
    const sent = c.sentCount ?? 0;
    const delivered = c.deliveredCount ?? 0;
    const read = c.readCount ?? 0;
    const failed = c.failedCount ?? 0;
    return {
        ...c,
        templateName: c.template?.title || c.template?.name || c.templateName || 'WhatsApp Template',
        templateCategory: c.template?.category || c.templateCategory || 'Marketing',
        recipients,
        stats: c.stats || {
            sent,
            delivered,
            read,
            failed,
            pending: Math.max(0, total - sent - failed),
        },
    };
};

const loadPersistedCampaigns = () => {
    if (isApiAuthEnabled()) {
        try {
            localStorage.removeItem(CAMPAIGNS_STORAGE_KEY);
        } catch {
            // ignore storage cleanup errors
        }
        return [];
    }
    try {
        const item = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch (err) {
        console.warn('[WhatsApp Campaign Store] Failed to load from localStorage:', err);
    }
    return initialWhatsAppCampaigns;
};

const persistCampaigns = (campaigns) => {
    if (isApiAuthEnabled()) return;
    try {
        localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(campaigns));
    } catch (err) {
        console.warn('[WhatsApp Campaign Store] Failed to persist campaigns:', err);
    }
};

const useWhatsAppCampaignStore = create((set, get) => ({
    campaigns: loadPersistedCampaigns(),
    selectedCampaign: null,
    searchQuery: '',
    statusFilter: 'All', // 'All' | 'Draft' | 'Scheduled' | 'Running' | 'Paused' | 'Completed' | 'Cancelled'
    typeFilter: 'All',   // 'All' | 'Manual' | 'Bulk'
    currentPage: 1,
    pageSize: 6,

    // Modal Visibility
    isWizardOpen: false,
    editingCampaign: null,
    isDetailsModalOpen: false,
    isDeleteModalOpen: false,
    campaignToDelete: null,
    isCancelModalOpen: false,
    campaignToCancel: null,
    loadingCampaigns: false,
    campaignsError: null,

    fetchCampaigns: async (customerId = null) => {
        if (!isApiAuthEnabled()) return get().campaigns;
        set({ loadingCampaigns: true, campaignsError: null });
        try {
            const query = customerId && customerId !== 'All' && customerId !== 'platform'
                ? `?limit=100&customerId=${encodeURIComponent(customerId)}`
                : '?limit=100';
            const res = await apiRequest(`/campaigns${query}`);
            const items = Array.isArray(res?.data) ? res.data.map(normalizeApiCampaign) : [];
            set({ campaigns: items, loadingCampaigns: false, campaignsError: null });
            return items;
        } catch (err) {
            set({ loadingCampaigns: false, campaignsError: err.message || 'Failed to load campaigns' });
            return [];
        }
    },

    // Filters & Pagination Actions
    setSearchQuery: (query) => set({ searchQuery: query, currentPage: 1 }),
    setStatusFilter: (status) => set({ statusFilter: status, currentPage: 1 }),
    setTypeFilter: (type) => set({ typeFilter: type, currentPage: 1 }),
    setCurrentPage: (page) => set({ currentPage: page }),

    // Wizard Controls
    openWizard: (campaignToEdit = null) => set({
        editingCampaign: campaignToEdit,
        isWizardOpen: true
    }),
    closeWizard: () => set({
        editingCampaign: null,
        isWizardOpen: false
    }),

    // Details Modal Controls
    openDetailsModal: (campaign) => set({
        selectedCampaign: campaign,
        isDetailsModalOpen: true
    }),
    closeDetailsModal: () => set({
        selectedCampaign: null,
        isDetailsModalOpen: false
    }),

    // Delete Modal Controls
    openDeleteModal: (campaign) => set({
        campaignToDelete: campaign,
        isDeleteModalOpen: true
    }),
    closeDeleteModal: () => set({
        campaignToDelete: null,
        isDeleteModalOpen: false
    }),

    // Cancel Modal Controls
    openCancelModal: (campaign) => set({
        campaignToCancel: campaign,
        isCancelModalOpen: true
    }),
    closeCancelModal: () => set({
        campaignToCancel: null,
        isCancelModalOpen: false
    }),

    // Campaign CRUD & Execution
    createCampaign: async (campaignData) => {
        if (isApiAuthEnabled()) {
            const recipients = (campaignData.recipients || [])
                .filter((r) => r.consentStatus !== 'Opted Out')
                .map((r) => ({ name: r.name || 'Recipient', phone: r.phone }));
            const payload = {
                ...(campaignData.customerId && campaignData.customerId !== 'All' && campaignData.customerId !== 'platform'
                    ? { customerId: campaignData.customerId }
                    : {}),
                ...(campaignData.templateId ? { templateId: campaignData.templateId } : {}),
                channel: campaignData.channel || 'WhatsApp',
                name: campaignData.name || 'Untitled Campaign',
                description: campaignData.description || null,
                type: campaignData.type || 'Bulk',
                audienceSource: campaignData.audienceSource || 'GROUP',
                audienceGroupName: campaignData.audienceGroupName || null,
                scheduledFor: campaignData.scheduledFor || null,
                timezone: campaignData.timezone || null,
                ...(recipients.length > 0 ? { recipients } : {}),
            };
            const res = await apiRequest('/campaigns', {
                method: 'POST',
                body: payload,
            });
            let created = normalizeApiCampaign(res?.data);
            if (campaignData.status === 'Running' && created?.id) {
                const sendRes = await apiRequest(`/campaigns/${created.id}/send`, { method: 'POST' });
                created = normalizeApiCampaign(sendRes?.data || created);
            }
            set((state) => ({ campaigns: [created, ...state.campaigns] }));
            return created;
        }

        const appState = useAppStore.getState();
        const customerId = campaignData.customerId || (
            appState.selectedAccount?.id && appState.selectedAccount.id !== 'platform'
                ? appState.selectedAccount.id
                : 'cust-001'
        );
        const recipients = (campaignData.recipients || []).filter((r) => r.consentStatus !== 'Opted Out');
        const category = campaignData.templateCategory || 'Marketing';
        const channel = campaignData.channel || 'WhatsApp';
        const unitPrice = channel === 'Telegram' ? 0 : (Number(appState.messagePricing?.[category]?.unitPrice) || 0.045);
        const estimatedCost = Number((recipients.length * unitPrice).toFixed(2));

        let requestedStatus = campaignData.status || (campaignData.scheduledFor ? 'Scheduled' : 'Draft');
        let walletHoldInfo = null;
        let pauseReason = null;

        if (requestedStatus === 'Running' && estimatedCost > 0) {
            const holdRes = appState.holdCustomerWalletBalance({
                customerId,
                campaignId: `camp-pending`,
                amount: estimatedCost,
                category,
                note: `Pre-send hold for "${campaignData.name || 'Campaign'}" (${recipients.length} recipients)`,
            });
            if (!holdRes.ok) {
                requestedStatus = 'Paused';
                pauseReason = holdRes.error || 'Insufficient wallet balance — campaign automatically paused.';
            } else {
                walletHoldInfo = { heldAmount: estimatedCost, unitPrice };
            }
        }

        const newCampaign = {
            id: `camp-${Date.now()}`,
            customerId,
            channel,
            name: campaignData.name || 'Untitled Campaign',
            description: campaignData.description || '',
            type: campaignData.type || 'Bulk',
            status: requestedStatus,
            pauseReason,
            walletHold: walletHoldInfo,
            estimatedCost,
            templateId: campaignData.templateId,
            templateName: campaignData.templateName || 'WhatsApp Template',
            templateCategory: category,
            templateSnapshot: campaignData.templateSnapshot || null,
            variableMappings: campaignData.variableMappings || [],
            audienceSource: campaignData.audienceSource || 'CRM_GROUP',
            audienceGroupName: campaignData.audienceGroupName || 'Target Audience',
            totalRecipients: recipients.length,
            stats: {
                sent: 0,
                delivered: 0,
                read: 0,
                failed: 0,
                pending: recipients.length
            },
            scheduledFor: campaignData.scheduledFor || null,
            timezone: campaignData.timezone || 'GMT+5:30 (IST)',
            createdAt: new Date().toISOString(),
            completedAt: null,
            recipients: recipients.map((r, idx) => ({
                id: `rec-${Date.now()}-${idx}`,
                name: r.name || `Recipient ${idx + 1}`,
                phone: r.phone,
                status: 'Pending',
                sentAt: null,
                deliveredAt: null,
                readAt: null,
                errorReason: null
            }))
        };

        const updated = [newCampaign, ...get().campaigns];
        persistCampaigns(updated);
        set({ campaigns: updated });

        if (newCampaign.status === 'Paused' && pauseReason) {
            appState.addNotification({
                customerId,
                targetRole: 'ADMIN',
                type: 'Alert',
                title: 'Campaign Auto-Paused (Zero/Low Wallet)',
                message: `${newCampaign.name} paused: ${pauseReason}`,
                route: '/wallet',
            });
        }

        // If launched immediately as Running, trigger simulation + settlement
        if (newCampaign.status === 'Running') {
            get().simulateCampaignDelivery(newCampaign.id);
        }

        return newCampaign;
    },

    updateCampaign: async (id, updates) => {
        if (isApiAuthEnabled()) {
            const payload = {
                ...(updates.templateId !== undefined ? { templateId: updates.templateId } : {}),
                ...(updates.name !== undefined ? { name: updates.name } : {}),
                ...(updates.description !== undefined ? { description: updates.description } : {}),
                ...(updates.audienceGroupName !== undefined ? { audienceGroupName: updates.audienceGroupName } : {}),
                ...(updates.scheduledFor !== undefined ? { scheduledFor: updates.scheduledFor } : {}),
                ...(updates.timezone !== undefined ? { timezone: updates.timezone } : {}),
            };
            const res = await apiRequest(`/campaigns/${id}`, {
                method: 'PATCH',
                body: payload,
            });
            const updatedCamp = normalizeApiCampaign(res?.data);
            set((state) => ({
                campaigns: state.campaigns.map((c) => (c.id === id ? updatedCamp : c)),
                selectedCampaign: state.selectedCampaign?.id === id ? updatedCamp : state.selectedCampaign,
            }));
            return updatedCamp;
        }
        const updated = get().campaigns.map(c => {
            if (c.id === id) {
                return { ...c, ...updates, updatedAt: new Date().toISOString() };
            }
            return c;
        });
        persistCampaigns(updated);
        set({ campaigns: updated });

        if (get().selectedCampaign?.id === id) {
            set({ selectedCampaign: updated.find(c => c.id === id) });
        }
    },

    deleteCampaign: async (id) => {
        if (isApiAuthEnabled()) {
            await apiRequest(`/campaigns/${id}`, { method: 'DELETE' });
            set((state) => ({
                campaigns: state.campaigns.filter((c) => c.id !== id),
                isDeleteModalOpen: false,
                campaignToDelete: null,
            }));
            return;
        }
        const updated = get().campaigns.filter(c => c.id !== id);
        persistCampaigns(updated);
        set({
            campaigns: updated,
            isDeleteModalOpen: false,
            campaignToDelete: null
        });
    },

    duplicateCampaign: async (id) => {
        const target = get().campaigns.find(c => c.id === id);
        if (!target) return null;
        if (isApiAuthEnabled()) {
            return await get().createCampaign({
                customerId: target.customerId,
                templateId: target.templateId,
                channel: target.channel || 'WhatsApp',
                name: `${target.name} (Copy)`,
                description: target.description,
                type: target.type || 'Bulk',
                audienceSource: target.audienceSource || 'GROUP',
                audienceGroupName: target.audienceGroupName,
                recipients: target.recipients || [],
                status: 'Draft',
            });
        }

        const clone = {
            ...target,
            id: `camp-${Date.now()}`,
            name: `${target.name} (Copy)`,
            status: 'Draft',
            createdAt: new Date().toISOString(),
            completedAt: null,
            scheduledFor: null,
            stats: {
                sent: 0,
                delivered: 0,
                read: 0,
                failed: 0,
                pending: target.recipients.length
            },
            recipients: target.recipients.map((r, idx) => ({
                ...r,
                id: `rec-${Date.now()}-${idx}`,
                status: 'Pending',
                sentAt: null,
                deliveredAt: null,
                readAt: null,
                errorReason: null
            }))
        };

        const updated = [clone, ...get().campaigns];
        persistCampaigns(updated);
        set({ campaigns: updated });
        return clone;
    },

    // Execution Simulation Engine
    sendNow: async (id) => {
        if (isApiAuthEnabled()) {
            const res = await apiRequest(`/campaigns/${id}/send`, { method: 'POST' });
            const updated = normalizeApiCampaign(res?.data);
            set((state) => ({
                campaigns: state.campaigns.map((c) => (c.id === id ? updated : c)),
                selectedCampaign: state.selectedCampaign?.id === id ? updated : state.selectedCampaign,
            }));
            return updated;
        }
        const campaign = get().campaigns.find(c => c.id === id);
        if (!campaign) return;
        if (campaign.status === 'Running' || campaign.status === 'Completed') return;

        // Transition to Running
        get().updateCampaign(id, {
            status: 'Running',
            scheduledFor: null
        });

        get().simulateCampaignDelivery(id);
    },

    executeScheduledCampaign: (id) => {
        return get().sendNow(id);
    },

    pauseCampaign: async (id) => {
        if (isApiAuthEnabled()) {
            const res = await apiRequest(`/campaigns/${id}/pause`, { method: 'POST' });
            const updated = normalizeApiCampaign(res?.data);
            set((state) => ({
                campaigns: state.campaigns.map((c) => (c.id === id ? updated : c)),
                selectedCampaign: state.selectedCampaign?.id === id ? updated : state.selectedCampaign,
            }));
            return updated;
        }
        const campaign = get().campaigns.find(c => c.id === id);
        if (!campaign || campaign.status !== 'Running') return;

        get().updateCampaign(id, { status: 'Paused' });
    },

    resumeCampaign: async (id) => {
        if (isApiAuthEnabled()) {
            const res = await apiRequest(`/campaigns/${id}/resume`, { method: 'POST' });
            const updated = normalizeApiCampaign(res?.data);
            set((state) => ({
                campaigns: state.campaigns.map((c) => (c.id === id ? updated : c)),
                selectedCampaign: state.selectedCampaign?.id === id ? updated : state.selectedCampaign,
            }));
            return updated;
        }
        const campaign = get().campaigns.find(c => c.id === id);
        if (!campaign || campaign.status !== 'Paused') return;

        get().updateCampaign(id, { status: 'Running' });
        get().simulateCampaignDelivery(id);
    },

    cancelCampaign: async (id) => {
        if (isApiAuthEnabled()) {
            const res = await apiRequest(`/campaigns/${id}/cancel`, { method: 'POST' });
            const updated = normalizeApiCampaign(res?.data);
            set((state) => ({
                campaigns: state.campaigns.map((c) => (c.id === id ? updated : c)),
                selectedCampaign: state.selectedCampaign?.id === id ? updated : state.selectedCampaign,
                isCancelModalOpen: false,
                campaignToCancel: null,
            }));
            return updated;
        }
        const campaign = get().campaigns.find(c => c.id === id);
        if (!campaign) return;

        get().updateCampaign(id, { 
            status: 'Cancelled',
            completedAt: new Date().toISOString()
        });
        set({ isCancelModalOpen: false, campaignToCancel: null });
    },

    // In-place retry of failed recipient without duplicate records
    retryFailedRecipient: (campaignId, recipientPhone) => {
        const campaigns = get().campaigns;
        const targetCamp = campaigns.find(c => c.id === campaignId);
        if (!targetCamp) return;

        const updatedRecipients = targetCamp.recipients.map(r => {
            if (r.phone === recipientPhone && r.status === 'Failed') {
                return {
                    ...r,
                    status: 'Sent',
                    sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    errorReason: null
                };
            }
            return r;
        });

        // Recalculate stats
        const stats = {
            sent: updatedRecipients.filter(r => ['Sent', 'Delivered', 'Read'].includes(r.status)).length,
            delivered: updatedRecipients.filter(r => ['Delivered', 'Read'].includes(r.status)).length,
            read: updatedRecipients.filter(r => r.status === 'Read').length,
            failed: updatedRecipients.filter(r => r.status === 'Failed').length,
            pending: updatedRecipients.filter(r => r.status === 'Pending').length
        };

        const updated = campaigns.map(c => {
            if (c.id === campaignId) {
                return { ...c, recipients: updatedRecipients, stats };
            }
            return c;
        });

        persistCampaigns(updated);
        set({ campaigns: updated });
        if (get().selectedCampaign?.id === campaignId) {
            set({ selectedCampaign: updated.find(c => c.id === campaignId) });
        }

        // Simulate delivery transition after 1 second
        setTimeout(() => {
            const currentCamp = get().campaigns.find(c => c.id === campaignId);
            if (!currentCamp) return;

            const deliveredRecipients = currentCamp.recipients.map(r => {
                if (r.phone === recipientPhone && r.status === 'Sent') {
                    return {
                        ...r,
                        status: 'Delivered',
                        deliveredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    };
                }
                return r;
            });

            const newStats = {
                sent: deliveredRecipients.filter(r => ['Sent', 'Delivered', 'Read'].includes(r.status)).length,
                delivered: deliveredRecipients.filter(r => ['Delivered', 'Read'].includes(r.status)).length,
                read: deliveredRecipients.filter(r => r.status === 'Read').length,
                failed: deliveredRecipients.filter(r => r.status === 'Failed').length,
                pending: deliveredRecipients.filter(r => r.status === 'Pending').length
            };

            const finalCampaigns = get().campaigns.map(c => {
                if (c.id === campaignId) {
                    return { ...c, recipients: deliveredRecipients, stats: newStats };
                }
                return c;
            });

            persistCampaigns(finalCampaigns);
            set({ campaigns: finalCampaigns });
            if (get().selectedCampaign?.id === campaignId) {
                set({ selectedCampaign: finalCampaigns.find(c => c.id === campaignId) });
            }
        }, 1200);
    },

    retryAllFailedRecipients: (campaignId) => {
        const campaign = get().campaigns.find(c => c.id === campaignId);
        if (!campaign) return;

        const failedRecipients = campaign.recipients.filter(r => r.status === 'Failed');
        failedRecipients.forEach(r => {
            get().retryFailedRecipient(campaignId, r.phone);
        });
    },

    // Step-by-step asynchronous simulation of campaign delivery
    simulateCampaignDelivery: (campaignId) => {
        const campaign = get().campaigns.find(c => c.id === campaignId);
        if (!campaign || campaign.recipients.length === 0) {
            get().updateCampaign(campaignId, { 
                status: 'Completed', 
                completedAt: new Date().toISOString() 
            });
            return;
        }

        // Phase 1: Mark all pending as Sent (Immediate)
        const sentRecipients = campaign.recipients.map(r => {
            if (r.status === 'Pending') {
                return {
                    ...r,
                    status: 'Sent',
                    sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
            }
            return r;
        });

        get().updateCampaign(campaignId, {
            recipients: sentRecipients,
            stats: {
                sent: sentRecipients.filter(r => ['Sent', 'Delivered', 'Read'].includes(r.status)).length,
                delivered: sentRecipients.filter(r => ['Delivered', 'Read'].includes(r.status)).length,
                read: sentRecipients.filter(r => r.status === 'Read').length,
                failed: sentRecipients.filter(r => r.status === 'Failed').length,
                pending: 0
            }
        });

        // Phase 2: After 1.2s, transition sent to Delivered (with 1 simulated failure if phone has 000)
        setTimeout(() => {
            const current = get().campaigns.find(c => c.id === campaignId);
            if (!current || current.status !== 'Running') return;

            const deliveredRecipients = current.recipients.map(r => {
                if (r.status === 'Sent') {
                    if (r.phone.includes('000') || r.phone.length < 7) {
                        return {
                            ...r,
                            status: 'Failed',
                            errorReason: 'WhatsApp number is invalid or not registered'
                        };
                    }
                    return {
                        ...r,
                        status: 'Delivered',
                        deliveredAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    };
                }
                return r;
            });

            get().updateCampaign(campaignId, {
                recipients: deliveredRecipients,
                stats: {
                    sent: deliveredRecipients.filter(r => ['Sent', 'Delivered', 'Read'].includes(r.status)).length,
                    delivered: deliveredRecipients.filter(r => ['Delivered', 'Read'].includes(r.status)).length,
                    read: deliveredRecipients.filter(r => r.status === 'Read').length,
                    failed: deliveredRecipients.filter(r => r.status === 'Failed').length,
                    pending: 0
                }
            });

            // Phase 3: After another 1.5s, transition majority of delivered to Read & mark Completed
            setTimeout(() => {
                const latest = get().campaigns.find(c => c.id === campaignId);
                if (!latest || latest.status !== 'Running') return;

                const readRecipients = latest.recipients.map((r, idx) => {
                    // Mark 80% as Read
                    if (r.status === 'Delivered' && idx % 4 !== 0) {
                        return {
                            ...r,
                            status: 'Read',
                            readAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        };
                    }
                    return r;
                });

                const finalStats = {
                    sent: readRecipients.filter(r => ['Sent', 'Delivered', 'Read'].includes(r.status)).length,
                    delivered: readRecipients.filter(r => ['Delivered', 'Read'].includes(r.status)).length,
                    read: readRecipients.filter(r => r.status === 'Read').length,
                    failed: readRecipients.filter(r => r.status === 'Failed').length,
                    pending: 0
                };

                // Settle Wallet Hold -> actual delivered debit + unused refund
                const appState = useAppStore.getState();
                const held = Number(latest.walletHold?.heldAmount) || 0;
                const unitPrice = Number(latest.walletHold?.unitPrice) || Number(appState.messagePricing?.[latest.templateCategory]?.unitPrice) || 0.045;
                if (held > 0 && latest.channel !== 'Telegram') {
                    const spentAmount = Number((finalStats.delivered * unitPrice).toFixed(2));
                    appState.releaseCustomerWalletHold({
                        customerId: latest.customerId || 'cust-001',
                        campaignId: latest.id,
                        heldAmount: held,
                        spentAmount,
                        category: latest.templateCategory || 'Marketing',
                        deliveredCount: finalStats.delivered,
                        note: `Settlement for "${latest.name}": ${finalStats.delivered} delivered, ${finalStats.failed} failed`,
                    });
                }

                get().updateCampaign(campaignId, {
                    status: 'Completed',
                    completedAt: new Date().toISOString(),
                    recipients: readRecipients,
                    stats: finalStats
                });
            }, 1500);
        }, 1200);
    },

    // Aggregated Metrics Calculation
    getOverallStats: () => {
        const campaigns = get().campaigns;
        const total = campaigns.length;
        const active = campaigns.filter(c => c.status === 'Running').length;
        const scheduled = campaigns.filter(c => c.status === 'Scheduled').length;
        const completed = campaigns.filter(c => c.status === 'Completed').length;

        let totalRecipients = 0;
        let totalSent = 0;
        let totalDelivered = 0;
        let totalRead = 0;
        let totalFailed = 0;

        campaigns.forEach(c => {
            totalRecipients += (c.totalRecipients || 0);
            if (c.stats) {
                totalSent += (c.stats.sent || 0);
                totalDelivered += (c.stats.delivered || 0);
                totalRead += (c.stats.read || 0);
                totalFailed += (c.stats.failed || 0);
            }
        });

        const deliveryRate = totalSent > 0 ? Math.round((totalDelivered / totalSent) * 100) : 0;
        const readRate = totalDelivered > 0 ? Math.round((totalRead / totalDelivered) * 100) : 0;

        return {
            total,
            active,
            scheduled,
            completed,
            totalRecipients,
            totalSent,
            totalDelivered,
            totalRead,
            totalFailed,
            deliveryRate,
            readRate
        };
    }
}));

export default useWhatsAppCampaignStore;
