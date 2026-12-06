import { create } from 'zustand';
import { apiRequest, isApiAuthEnabled } from '../services/api';
import { initialWhatsAppAudiences, initialAudienceGroups } from '../mock/whatsapp/mockWhatsAppAudiences';

const AUDIENCES_STORAGE_KEY = 'whatsapp_crm_audiences_dev1_v1';

const loadPersistedAudiences = () => {
    if (isApiAuthEnabled()) {
        try {
            localStorage.removeItem(AUDIENCES_STORAGE_KEY);
        } catch {
            // ignore storage cleanup errors
        }
        return [];
    }
    try {
        const item = localStorage.getItem(AUDIENCES_STORAGE_KEY);
        if (item) {
            const parsed = JSON.parse(item);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        }
    } catch (err) {
        console.warn('[WhatsApp Audience Store] Failed to load from localStorage:', err);
    }
    return initialWhatsAppAudiences;
};

const persistAudiences = (audiences) => {
    if (isApiAuthEnabled()) return;
    try {
        localStorage.setItem(AUDIENCES_STORAGE_KEY, JSON.stringify(audiences));
    } catch (err) {
        console.warn('[WhatsApp Audience Store] Failed to persist audiences:', err);
    }
};

const useWhatsAppAudienceStore = create((set, get) => ({
    audiences: loadPersistedAudiences(),
    groups: isApiAuthEnabled() ? ['All Contacts'] : initialAudienceGroups,
    selectedGroup: 'All Contacts',
    searchQuery: '',
    loadingAudiences: false,
    audiencesError: null,

    fetchAudiences: async (customerId = null) => {
        if (!isApiAuthEnabled()) return get().audiences;
        set({ loadingAudiences: true, audiencesError: null });
        try {
            const query = customerId && customerId !== 'All' && customerId !== 'platform'
                ? `?limit=100&customerId=${encodeURIComponent(customerId)}`
                : '?limit=100';
            const res = await apiRequest(`/audiences${query}`);
            const items = Array.isArray(res?.data) ? res.data.map((a) => ({
                ...a,
                group: a.groupName || a.group || 'General Inquiries',
            })) : [];
            const groupsSet = new Set(['All Contacts']);
            items.forEach((item) => {
                if (item.group) groupsSet.add(item.group);
            });
            set({
                audiences: items,
                groups: Array.from(groupsSet),
                loadingAudiences: false,
                audiencesError: null,
            });
            return items;
        } catch (err) {
            set({ loadingAudiences: false, audiencesError: err?.message || 'Failed to load audiences' });
            throw err;
        }
    },

    setSelectedGroup: (group) => set({ selectedGroup: group }),
    setSearchQuery: (query) => set({ searchQuery: query }),

    addCustomer: async (customer) => {
        if (isApiAuthEnabled()) {
            const groupName = customer.group || customer.groupName || 'General Inquiries';
            const res = await apiRequest('/audiences/import-csv', {
                method: 'POST',
                body: {
                    ...(customer.customerId && customer.customerId !== 'All' && customer.customerId !== 'platform'
                        ? { customerId: customer.customerId }
                        : {}),
                    groupName,
                    contacts: [{
                        name: customer.name || 'Unknown Contact',
                        phone: customer.phone,
                        email: customer.email || null,
                        city: customer.city || null,
                        dob: customer.dob || null,
                    }],
                },
            });
            await get().fetchAudiences(customer.customerId || null);
            return res?.data;
        }
        const newCustomer = {
            id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            customerId: customer.customerId || 'cust-001',
            name: customer.name || 'Unknown Contact',
            phone: customer.phone,
            dob: customer.dob || '',
            email: customer.email || '',
            group: customer.group || 'General Inquiries',
            city: customer.city || '',
            consentStatus: customer.consentStatus || 'Opted In',
            importSource: customer.importSource || 'MANUAL',
            createdAt: new Date().toISOString()
        };

        const updated = [newCustomer, ...get().audiences];
        persistAudiences(updated);
        set({ audiences: updated });
        return newCustomer;
    },

    addBulkCustomers: async (customerList, importSource = 'CSV_IMPORT') => {
        if (isApiAuthEnabled()) {
            const groupName = customerList[0]?.group || customerList[0]?.groupName || 'Imported Audience';
            const contacts = customerList
                .filter((c) => c.phone)
                .map((c, idx) => ({
                    name: c.name || `Contact ${idx + 1}`,
                    phone: c.phone,
                    email: c.email || null,
                    city: c.city || null,
                    dob: c.dob || null,
                }));
            if (contacts.length === 0) return 0;
            const res = await apiRequest('/audiences/import-csv', {
                method: 'POST',
                body: { groupName, contacts },
            });
            await get().fetchAudiences();
            return res?.data?.importedCount ?? contacts.length;
        }
        const currentAudiences = get().audiences;
        const existingPhones = new Set(currentAudiences.map(c => c.phone.replace(/\D/g, '')));

        const newRecords = [];
        customerList.forEach((c, idx) => {
            const cleanPhone = (c.phone || '').replace(/\D/g, '');
            // Prevent exact duplicates during bulk import
            if (cleanPhone && !existingPhones.has(cleanPhone)) {
                existingPhones.add(cleanPhone);
                newRecords.push({
                    id: `aud-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 4)}`,
                    name: c.name || `Contact ${idx + 1}`,
                    phone: c.phone,
                    dob: c.dob || '',
                    email: c.email || '',
                    group: c.group || 'Imported Audience',
                    city: c.city || '',
                    importSource,
                    createdAt: new Date().toISOString()
                });
            }
        });

        const updated = [...newRecords, ...currentAudiences];
        persistAudiences(updated);

        // Update groups list if new group was introduced
        const newGroupsSet = new Set(get().groups);
        newRecords.forEach(r => {
            if (r.group) newGroupsSet.add(r.group);
        });

        set({ 
            audiences: updated,
            groups: Array.from(newGroupsSet)
        });

        return newRecords.length;
    },

    deleteCustomer: async (id) => {
        if (isApiAuthEnabled()) {
            await apiRequest(`/audiences/${id}`, { method: 'DELETE' });
            set((state) => ({
                audiences: state.audiences.filter((c) => c.id !== id),
            }));
            return;
        }
        const updated = get().audiences.filter(c => c.id !== id);
        persistAudiences(updated);
        set({ audiences: updated });
    },

    resetToDefaults: () => {
        persistAudiences(initialWhatsAppAudiences);
        set({ 
            audiences: initialWhatsAppAudiences, 
            groups: initialAudienceGroups,
            selectedGroup: 'All Contacts',
            searchQuery: '' 
        });
    }
}));

export default useWhatsAppAudienceStore;
