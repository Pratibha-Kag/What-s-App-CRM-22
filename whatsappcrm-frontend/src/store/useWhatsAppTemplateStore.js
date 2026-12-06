import { create } from 'zustand';
import { apiRequest, isApiAuthEnabled } from '../services/api';
import { initialWhatsAppTemplates } from '../mock/whatsapp/mockWhatsAppTemplates';

const TEMPLATES_STORAGE_KEY = 'whatsapp_crm_templates_dev1_v1';

const loadPersistedTemplates = () => {
    if (isApiAuthEnabled()) {
        try {
            localStorage.removeItem(TEMPLATES_STORAGE_KEY);
        } catch {
            // ignore storage cleanup errors
        }
        return [];
    }
    try {
        const item = localStorage.getItem(TEMPLATES_STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch (err) {
        console.warn('[WhatsApp Templates Store] Failed to load localStorage:', err);
    }
    return initialWhatsAppTemplates;
};

const persistTemplates = (templates) => {
    if (isApiAuthEnabled()) return;
    try {
        localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
    } catch (err) {
        console.warn('[WhatsApp Templates Store] Failed to persist templates:', err);
    }
};

const useWhatsAppTemplateStore = create((set, get) => ({
    templates: loadPersistedTemplates(),
    selectedTemplate: null,
    searchQuery: '',
    categoryFilter: 'All', // 'All' | 'Marketing' | 'Utility' | 'Authentication'
    statusFilter: 'All',     // 'All' | 'Approved' | 'Pending' | 'Draft' | 'Rejected'
    isCreateModalOpen: false,
    isPreviewModalOpen: false,
    isDeleteModalOpen: false,
    templateToDelete: null,
    editingTemplate: null,
    loadingTemplates: false,
    templatesError: null,

    fetchTemplates: async (customerId = null) => {
        if (!isApiAuthEnabled()) return get().templates;
        set({ loadingTemplates: true, templatesError: null });
        try {
            const query = customerId && customerId !== 'All' && customerId !== 'platform'
                ? `?limit=100&customerId=${encodeURIComponent(customerId)}`
                : '?limit=100';
            const res = await apiRequest(`/templates${query}`);
            const items = Array.isArray(res?.data) ? res.data : [];
            set({ templates: items, loadingTemplates: false, templatesError: null });
            return items;
        } catch (err) {
            set({ loadingTemplates: false, templatesError: err.message || 'Failed to load templates' });
            return [];
        }
    },

    // Filter & Search Actions
    setSearchQuery: (query) => set({ searchQuery: query }),
    setCategoryFilter: (category) => set({ categoryFilter: category }),
    setStatusFilter: (status) => set({ statusFilter: status }),

    // Modal Control Actions
    openCreateModal: (templateToEdit = null) => set({ 
        editingTemplate: templateToEdit, 
        isCreateModalOpen: true 
    }),
    closeCreateModal: () => set({ 
        isCreateModalOpen: false, 
        editingTemplate: null 
    }),

    openPreviewModal: (template) => set({ 
        selectedTemplate: template, 
        isPreviewModalOpen: true 
    }),
    closePreviewModal: () => set({ 
        isPreviewModalOpen: false, 
        selectedTemplate: null 
    }),

    openDeleteModal: (template) => set({ 
        templateToDelete: template, 
        isDeleteModalOpen: true 
    }),
    closeDeleteModal: () => set({ 
        isDeleteModalOpen: false, 
        templateToDelete: null 
    }),

    // CRUD Actions
    addTemplate: async (formData, submitForApproval = false) => {
        if (isApiAuthEnabled()) {
            const normalizedName = (formData.name || 'new_template')
                .toLowerCase()
                .replace(/\s+/g, '_')
                .replace(/[^a-z0-9_]/g, '');
            const payload = {
                ...(formData.customerId && formData.customerId !== 'All' && formData.customerId !== 'platform'
                    ? { customerId: formData.customerId }
                    : {}),
                name: normalizedName,
                title: formData.title || formData.name || 'Untitled Template',
                category: formData.category || 'Utility',
                language: formData.language || 'en_US',
                header: formData.header?.text ? { type: 'TEXT', text: formData.header.text } : null,
                body: formData.body || '',
                footer: formData.footer || null,
                variables: Array.isArray(formData.variables)
                    ? formData.variables
                          .map((v) => (typeof v === 'string' ? v : (v?.sample || v?.description || v?.key || '')))
                          .filter(Boolean)
                    : [],
                buttons: Array.isArray(formData.buttons) ? formData.buttons : [],
            };
            const res = await apiRequest('/templates', {
                method: 'POST',
                body: payload,
            });
            let created = res?.data;
            if (submitForApproval && created?.id) {
                const subRes = await apiRequest(`/templates/${created.id}/submit`, {
                    method: 'POST',
                });
                created = subRes?.data || created;
            }
            set((state) => ({
                templates: [created, ...state.templates],
                isCreateModalOpen: false,
                editingTemplate: null,
            }));
            return created;
        }

        const newTemplate = {
            id: 'tmpl-' + Date.now(),
            customerId: formData.customerId || 'cust-001',
            name: (formData.name || 'new_template').toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
            title: formData.title || formData.name || 'Untitled Template',
            category: formData.category || 'Utility',
            language: formData.language || 'English (US)',
            status: submitForApproval ? 'Pending' : 'Draft',
            header: formData.header?.text ? { type: 'TEXT', text: formData.header.text } : null,
            body: formData.body || '',
            footer: formData.footer || '',
            variables: formData.variables || [],
            buttons: formData.buttons || [],
            rejectionReason: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        set((state) => {
            const nextTemplates = [newTemplate, ...state.templates];
            persistTemplates(nextTemplates);
            return { 
                templates: nextTemplates,
                isCreateModalOpen: false,
                editingTemplate: null
            };
        });

        return newTemplate;
    },

    updateTemplate: async (templateId, formData, submitForApproval = false) => {
        if (isApiAuthEnabled()) {
            const payload = {
                ...(formData.title !== undefined ? { title: formData.title } : {}),
                ...(formData.category !== undefined ? { category: formData.category } : {}),
                ...(formData.header !== undefined
                    ? { header: formData.header?.text ? { type: 'TEXT', text: formData.header.text } : null }
                    : {}),
                ...(formData.body !== undefined ? { body: formData.body } : {}),
                ...(formData.footer !== undefined ? { footer: formData.footer || null } : {}),
                ...(formData.variables !== undefined
                    ? {
                          variables: Array.isArray(formData.variables)
                              ? formData.variables
                                    .map((v) => (typeof v === 'string' ? v : (v?.sample || v?.description || v?.key || '')))
                                    .filter(Boolean)
                              : [],
                      }
                    : {}),
                ...(formData.buttons !== undefined ? { buttons: formData.buttons } : {}),
            };
            const res = await apiRequest(`/templates/${templateId}`, {
                method: 'PATCH',
                body: payload,
            });
            let updated = res?.data;
            if (submitForApproval && updated?.id) {
                const subRes = await apiRequest(`/templates/${updated.id}/submit`, {
                    method: 'POST',
                });
                updated = subRes?.data || updated;
            }
            set((state) => ({
                templates: state.templates.map((tpl) => (tpl.id === templateId ? updated : tpl)),
                isCreateModalOpen: false,
                editingTemplate: null,
            }));
            return updated;
        }

        set((state) => {
            const nextTemplates = state.templates.map((tpl) => {
                if (tpl.id === templateId) {
                    // Rule: Editing an approved template returns the edited version to Draft (or Pending if submitted)
                    let nextStatus = tpl.status;
                    if (tpl.status === 'Approved') {
                        nextStatus = submitForApproval ? 'Pending' : 'Draft';
                    } else if (submitForApproval) {
                        nextStatus = 'Pending';
                    }

                    const categoryChanged = formData.category && formData.category !== tpl.category;
                    return {
                        ...tpl,
                        name: (formData.name || tpl.name).toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
                        title: formData.title || tpl.title,
                        category: formData.category || tpl.category,
                        previousCategory: categoryChanged ? tpl.category : tpl.previousCategory || null,
                        recategorizedAt: categoryChanged ? new Date().toISOString() : tpl.recategorizedAt || null,
                        language: formData.language || tpl.language,
                        status: nextStatus,
                        header: formData.header?.text ? { type: 'TEXT', text: formData.header.text } : null,
                        body: formData.body || tpl.body,
                        footer: formData.footer !== undefined ? formData.footer : tpl.footer,
                        variables: formData.variables || tpl.variables,
                        buttons: formData.buttons || tpl.buttons,
                        rejectionReason: nextStatus === 'Pending' ? null : tpl.rejectionReason,
                        updatedAt: new Date().toISOString()
                    };
                }
                return tpl;
            });

            persistTemplates(nextTemplates);
            return { 
                templates: nextTemplates,
                isCreateModalOpen: false,
                editingTemplate: null
            };
        });
    },

    deleteTemplate: async (templateId) => {
        if (isApiAuthEnabled()) {
            await apiRequest(`/templates/${templateId}`, {
                method: 'DELETE',
            });
            set((state) => ({
                templates: state.templates.filter((tpl) => tpl.id !== templateId),
                isDeleteModalOpen: false,
                templateToDelete: null,
            }));
            return;
        }

        set((state) => {
            const nextTemplates = state.templates.filter((tpl) => tpl.id !== templateId);
            persistTemplates(nextTemplates);
            return { 
                templates: nextTemplates,
                isDeleteModalOpen: false,
                templateToDelete: null
            };
        });
    },

    duplicateTemplate: async (templateId) => {
        const state = get();
        const original = state.templates.find((tpl) => tpl.id === templateId);
        if (!original) return;

        const copyName = `${original.name}_copy_${Math.floor(Math.random() * 900 + 100)}`;
        if (isApiAuthEnabled()) {
            return await get().addTemplate({
                customerId: original.customerId,
                name: copyName,
                title: `[Copy] ${original.title || original.name}`,
                category: original.category,
                language: original.language || 'en_US',
                header: original.header,
                body: original.body,
                footer: original.footer,
                variables: original.variables,
                buttons: original.buttons,
            }, false);
        }

        const duplicated = {
            ...original,
            id: 'tmpl-' + Date.now(),
            name: copyName,
            title: `[Copy] ${original.title || original.name}`,
            status: 'Draft',
            rejectionReason: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        set((state) => {
            const nextTemplates = [duplicated, ...state.templates];
            persistTemplates(nextTemplates);
            return { templates: nextTemplates };
        });

        return duplicated;
    },

    submitForApproval: async (templateId) => {
        if (isApiAuthEnabled()) {
            const res = await apiRequest(`/templates/${templateId}/submit`, {
                method: 'POST',
            });
            const updated = res?.data;
            set((state) => ({
                templates: state.templates.map((tpl) => (tpl.id === templateId ? updated : tpl)),
            }));
            return updated;
        }

        set((state) => {
            const nextTemplates = state.templates.map((tpl) => {
                if (tpl.id === templateId) {
                    return {
                        ...tpl,
                        status: 'Pending',
                        rejectionReason: null,
                        updatedAt: new Date().toISOString()
                    };
                }
                return tpl;
            });
            persistTemplates(nextTemplates);
            return { templates: nextTemplates };
        });
    },

    // Demo Controls: Simulate Meta Approval / Rejection
    simulateApproval: (templateId) => {
        set((state) => {
            const nextTemplates = state.templates.map((tpl) => {
                if (tpl.id === templateId) {
                    return {
                        ...tpl,
                        status: 'Approved',
                        rejectionReason: null,
                        updatedAt: new Date().toISOString()
                    };
                }
                return tpl;
            });
            persistTemplates(nextTemplates);
            return { templates: nextTemplates };
        });
    },

    simulateRejection: (templateId, customReason = null) => {
        const defaultReason = 'Template violates WhatsApp Commerce Policy regarding variable formatting and unverified promotional claims. Please specify clear sample values and re-submit.';
        const reason = customReason || defaultReason;

        set((state) => {
            const nextTemplates = state.templates.map((tpl) => {
                if (tpl.id === templateId) {
                    return {
                        ...tpl,
                        status: 'Rejected',
                        rejectionReason: reason,
                        updatedAt: new Date().toISOString()
                    };
                }
                return tpl;
            });
            persistTemplates(nextTemplates);
            return { templates: nextTemplates };
        });
    },

    // Reset templates to default mock data
    resetToDefaults: () => {
        localStorage.removeItem(TEMPLATES_STORAGE_KEY);
        set({
            templates: initialWhatsAppTemplates,
            searchQuery: '',
            categoryFilter: 'All',
            statusFilter: 'All',
            selectedTemplate: null,
            editingTemplate: null
        });
    },

    // Dynamic Statistics Calculation
    getStats: () => {
        const templates = get().templates;
        const total = templates.length;
        const approved = templates.filter((t) => t.status === 'Approved').length;
        const pending = templates.filter((t) => t.status === 'Pending').length;
        const rejected = templates.filter((t) => t.status === 'Rejected').length;
        const draft = templates.filter((t) => t.status === 'Draft').length;

        return {
            total,
            approved,
            pending,
            rejected,
            draft
        };
    }
}));

export default useWhatsAppTemplateStore;
