import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    Building2,
    Search,
    Plus,
    Eye,
    Edit3,
    Package,
    CheckCircle2,
    Ban,
    Power,
    X,
    ChevronLeft,
    ChevronRight,
    Wallet,
    MessageSquare,
    Users,
    AlertCircle,
    Mail,
    Phone,
    Calendar,
} from 'lucide-react';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import { mockSoftwareProducts } from '../mock/mockData';
import { toast } from '../components/ui/Toast';
import '../styles/glassmorphismLanding.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS_BADGES = {
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Inactive: 'bg-slate-100 text-slate-700 border-slate-200',
    Suspended: 'bg-rose-50 text-rose-700 border-rose-200',
};

const Customers = () => {
    const {
        role,
        customers,
        fetchCustomers,
        addCustomer,
        updateCustomer,
        setCustomerStatus,
        updateCustomerReselling,
    } = useAppStore();

    const canView = normalizeRoleKey(role) === 'SUPER_ADMIN';

    useEffect(() => {
        if (canView && isApiAuthEnabled()) {
            fetchCustomers().catch((err) => {
                toast.error(err?.message || 'Failed to load customers from server.');
            });
        }
    }, [canView, fetchCustomers]);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [softwareFilter, setSoftwareFilter] = useState('All');
    const [perPage, setPerPage] = useState(5);
    const [currentPage, setCurrentPage] = useState(1);

    // Modals state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [formData, setFormData] = useState({
        companyName: '',
        contactPerson: '',
        email: '',
        phone: '',
        country: 'USA',
        industry: 'B2B SaaS',
        assignedSoftware: mockSoftwareProducts[0].name,
        planTier: mockSoftwareProducts[0].defaultPlan,
        monthlyQuotaCount: String(mockSoftwareProducts[0].defaultQuota),
        walletBalance: '500',
        status: 'Active',
    });
    const [formErrors, setFormErrors] = useState({});

    const [viewingCustomerId, setViewingCustomerId] = useState(null);
    const [detailTab, setDetailTab] = useState('overview'); // 'overview' | 'reselling'
    const [resellForm, setResellForm] = useState({
        product: '',
        plan: '',
        monthlyPrice: '',
        activationDate: '',
        billingCycle: 'Monthly',
        status: 'Active',
    });
    const [resellErrors, setResellErrors] = useState({});

    const [confirmAction, setConfirmAction] = useState(null); // { customer, nextStatus }

    const viewingCustomer = useMemo(
        () => customers.find((c) => c.id === viewingCustomerId) || null,
        [customers, viewingCustomerId]
    );

    const softwareOptions = useMemo(
        () => ['All', ...new Set([...mockSoftwareProducts.map((p) => p.name), ...customers.map((c) => c.assignedSoftware).filter(Boolean)])],
        [customers]
    );

    const filteredCustomers = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return customers.filter((c) => {
            if (statusFilter !== 'All' && c.status !== statusFilter) return false;
            if (softwareFilter !== 'All' && c.assignedSoftware !== softwareFilter) return false;
            if (q) {
                return (
                    (c.companyName || '').toLowerCase().includes(q) ||
                    (c.workspaceCode || '').toLowerCase().includes(q) ||
                    (c.contactPerson || '').toLowerCase().includes(q) ||
                    (c.email || '').toLowerCase().includes(q) ||
                    (c.phone || '').toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [customers, searchTerm, statusFilter, softwareFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedCustomers = filteredCustomers.slice(
        (safePage - 1) * perPage,
        safePage * perPage
    );

    if (!canView) {
        return (
            <div className="flex-1 p-6 md:p-8 flex items-center justify-center super-admin-glass-root min-h-full text-[#182B36]">
                <div className="text-center p-8 glass-card rounded-3xl border border-white/80 shadow-lg max-w-md w-full">
                    <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-rose-100">
                        <AlertCircle size={32} />
                    </div>
                    <h2 className="text-xl font-black text-[#182B36] tracking-tight mb-2">Access Denied</h2>
                    <p className="text-sm font-medium text-[#486581]">
                        Customer management is restricted to Super Admin accounts.
                    </p>
                </div>
            </div>
        );
    }

    const openAddModal = () => {
        setEditingCustomer(null);
        setFormErrors({});
        setFormData({
            companyName: '',
            contactPerson: '',
            email: '',
            phone: '',
            country: 'USA',
            industry: 'B2B SaaS',
            assignedSoftware: mockSoftwareProducts[0].name,
            planTier: mockSoftwareProducts[0].defaultPlan,
            monthlyQuotaCount: String(mockSoftwareProducts[0].defaultQuota),
            walletBalance: '500',
            status: 'Active',
        });
        setIsFormOpen(true);
    };

    const openEditModal = (cust) => {
        setEditingCustomer(cust);
        setFormErrors({});
        setFormData({
            companyName: cust.companyName || '',
            contactPerson: cust.contactPerson || '',
            email: cust.email || '',
            phone: cust.phone || '',
            country: cust.country || 'USA',
            industry: cust.industry || 'General Business',
            assignedSoftware: cust.assignedSoftware || mockSoftwareProducts[0].name,
            planTier: cust.planTier || 'Pro',
            monthlyQuotaCount: String(cust.monthlyQuotaCount || 50000),
            walletBalance: String(cust.walletBalance ?? 0),
            status: cust.status || 'Active',
        });
        setIsFormOpen(true);
    };

    const handleSoftwarePresetChange = (softwareName) => {
        const preset = mockSoftwareProducts.find((p) => p.name === softwareName);
        setFormData((prev) => ({
            ...prev,
            assignedSoftware: softwareName,
            planTier: preset ? preset.defaultPlan : prev.planTier,
            monthlyQuotaCount: preset ? String(preset.defaultQuota) : prev.monthlyQuotaCount,
        }));
    };

    const validateCustomerForm = () => {
        const errors = {};
        if (!formData.companyName.trim() || formData.companyName.trim().length < 2) {
            errors.companyName = 'Company name must be at least 2 characters.';
        }
        if (!formData.contactPerson.trim() || formData.contactPerson.trim().length < 2) {
            errors.contactPerson = 'Contact person name is required.';
        }
        if (!formData.email.trim() || !EMAIL_REGEX.test(formData.email.trim())) {
            errors.email = 'Please enter a valid email address.';
        } else {
            const duplicate = customers.find(
                (c) =>
                    c.email?.toLowerCase() === formData.email.trim().toLowerCase() &&
                    c.id !== editingCustomer?.id
            );
            if (duplicate) {
                errors.email = `Email is already used by ${duplicate.companyName}.`;
            }
        }
        if (!formData.phone.trim() || formData.phone.trim().length < 7) {
            errors.phone = 'Valid phone number is required.';
        }
        if (Number(formData.monthlyQuotaCount) < 1000 || Number.isNaN(Number(formData.monthlyQuotaCount))) {
            errors.monthlyQuotaCount = 'Quota must be at least 1,000 messages.';
        }
        if (Number(formData.walletBalance) < 0 || Number.isNaN(Number(formData.walletBalance))) {
            errors.walletBalance = 'Wallet balance cannot be negative.';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        if (!validateCustomerForm()) {
            toast.error('Please fix the highlighted customer form fields.');
            return;
        }

        const payload = {
            companyName: formData.companyName.trim(),
            contactPerson: formData.contactPerson.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
            country: formData.country.trim() || 'Global',
            industry: formData.industry.trim() || 'General Business',
            assignedSoftware: formData.assignedSoftware,
            planTier: formData.planTier,
            monthlyQuotaCount: Number(formData.monthlyQuotaCount),
            status: formData.status,
            ...(!editingCustomer ? { walletBalance: Number(formData.walletBalance) } : {}),
        };

        try {
            if (editingCustomer) {
                await updateCustomer(editingCustomer.id, payload);
                toast.success(`Updated customer "${payload.companyName}".`);
            } else {
                const preset = mockSoftwareProducts.find((p) => p.name === payload.assignedSoftware);
                await addCustomer({
                    ...payload,
                    monthlyPrice: preset?.defaultPrice || 199,
                });
                toast.success(`Added customer "${payload.companyName}".`);
            }
            setIsFormOpen(false);
        } catch (err) {
            toast.error(err?.message || 'Failed to save customer.');
        }
    };

    const openDetailsModal = (cust, initialTab = 'overview') => {
        setViewingCustomerId(cust.id);
        setDetailTab(initialTab);
        setResellErrors({});
        setResellForm({
            product: cust.reselling?.product || cust.assignedSoftware || mockSoftwareProducts[0].name,
            plan: cust.reselling?.plan || cust.planTier || 'Pro',
            monthlyPrice: String(cust.reselling?.monthlyPrice ?? 199),
            activationDate: cust.reselling?.activationDate || new Date().toISOString().split('T')[0],
            billingCycle: cust.reselling?.billingCycle || 'Monthly',
            status: cust.reselling?.status || cust.status || 'Active',
        });
    };

    const handleSaveReselling = async (e) => {
        e.preventDefault();
        if (!viewingCustomer) return;

        const errors = {};
        if (!resellForm.product) errors.product = 'Assigned product is required.';
        if (!resellForm.plan.trim()) errors.plan = 'Plan name is required.';
        if (Number(resellForm.monthlyPrice) <= 0 || Number.isNaN(Number(resellForm.monthlyPrice))) {
            errors.monthlyPrice = 'Price must be greater than $0.';
        }
        if (!resellForm.activationDate) errors.activationDate = 'Activation date is required.';

        setResellErrors(errors);
        if (Object.keys(errors).length > 0) {
            toast.error('Please fix the highlighted reselling fields.');
            return;
        }

        try {
            await updateCustomerReselling(viewingCustomer.id, {
                product: resellForm.product,
                plan: resellForm.plan.trim(),
                monthlyPrice: Number(resellForm.monthlyPrice),
                activationDate: resellForm.activationDate,
                billingCycle: resellForm.billingCycle,
                status: resellForm.status,
            });
            toast.success(`Software reselling updated for ${viewingCustomer.companyName}.`);
        } catch (err) {
            toast.error(err?.message || 'Failed to update reselling settings.');
        }
    };

    const handleConfirmStatusChange = async () => {
        if (!confirmAction) return;
        const { customer, nextStatus } = confirmAction;
        try {
            await setCustomerStatus(customer.id, nextStatus);
            toast.success(`${customer.companyName} status updated to ${nextStatus}.`);
            setConfirmAction(null);
        } catch (err) {
            toast.error(err?.message || 'Failed to update customer status.');
        }
    };

    return (
        <div className="super-admin-glass-root p-3.5 sm:p-6 md:p-8 sm:space-y-6 w-full max-w-[1600px] mx-auto pb-20 text-[#182B36] min-w-0 overflow-x-hidden relative">
            {/* Ambient Background Glows */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="absolute top-10 left-10 w-[450px] h-[350px] bg-white/70 rounded-full blur-[90px]" />
                <div className="absolute top-40 right-10 w-[500px] h-[400px] bg-[#0085F5]/10 rounded-full blur-[110px]" />
                <div className="absolute bottom-20 left-1/3 w-[600px] h-[300px] bg-[#82CCFC]/15 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 space-y-4 sm:space-y-6 w-full min-w-0">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
                    <div>
                        <h1 className="text-[22px] sm:text-[28px] font-bold text-[#182B36] tracking-tight leading-tight mb-1">
                            Customer Management
                        </h1>
                        <p className="text-xs sm:text-[13px] font-bold uppercase tracking-wider sm:tracking-widest leading-snug text-[#486581]">
                            Manage Software Accounts, Statuses & Reselling Subscriptions
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openAddModal}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 glass-button-primary text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md w-full sm:w-auto shrink-0"
                    >
                        <Plus size={16} /> Add Customer
                    </button>
                </div>

                {/* Filter Toolbar */}
                <div className="glass-card border border-white/80 rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-[0_4px_20px_rgba(35,115,185,0.06)]">
                    <div className="relative flex-1 min-w-0">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#627D98] sm:text-[#829AB1]" />
                        <input
                            type="text"
                            placeholder="Search company, code, contact, email, or phone..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white/95 sm:bg-white/90 border border-[#BAE3FF] rounded-xl pl-10 pr-4 py-2.5 sm:py-2 text-sm sm:text-xs font-medium text-[#182B36] placeholder:text-[#627D98] sm:placeholder:text-[#829AB1] focus:outline-none focus:border-[#0085F5]"
                        />
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2.5 w-full lg:w-auto min-w-0">
                        <select
                            aria-label="Filter customers by status"
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="order-1 w-full sm:w-auto min-w-0 max-w-full min-h-[44px] sm:min-h-[42px] bg-white/95 sm:bg-white/90 border border-[#BAE3FF] rounded-xl px-3.5 py-2 text-[13px] sm:text-xs font-medium text-[#182B36] focus:outline-none focus:border-[#0085F5] cursor-pointer"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                            <option value="Suspended">Suspended</option>
                        </select>

                        <select
                            aria-label="Filter customers by assigned software"
                            value={softwareFilter}
                            onChange={(e) => {
                                setSoftwareFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="order-3 sm:order-2 col-span-2 sm:col-span-1 w-full sm:w-auto min-w-0 max-w-full sm:max-w-[210px] min-h-[44px] sm:min-h-[42px] bg-white/95 sm:bg-white/90 border border-[#BAE3FF] rounded-xl px-3.5 py-2 text-[13px] sm:text-xs font-medium text-[#182B36] focus:outline-none focus:border-[#0085F5] cursor-pointer"
                        >
                            {softwareOptions.map((sw) => (
                                <option key={sw} value={sw}>
                                    {sw === 'All' ? 'All Software' : sw}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Rows per page"
                            value={perPage}
                            onChange={(e) => {
                                setPerPage(Number(e.target.value));
                                setCurrentPage(1);
                            }}
                            className="order-2 sm:order-3 w-full sm:w-auto min-w-0 max-w-full min-h-[44px] sm:min-h-[42px] bg-white/95 sm:bg-white/90 border border-[#BAE3FF] rounded-xl px-3 py-2 text-[13px] sm:text-xs font-medium text-[#182B36] focus:outline-none focus:border-[#0085F5] cursor-pointer"
                        >
                            <option value={5}>5 / page</option>
                            <option value={10}>10 / page</option>
                            <option value={20}>20 / page</option>
                        </select>
                    </div>
                </div>

                {/* Customers Table */}
                <div className="glass-card border border-white/80 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(35,115,185,0.06)]">
                    <div className="sm:hidden flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#BAE3FF]/60 bg-[#F0F7FF]/80">
                        <span className="text-xs font-bold text-[#486581]">
                            {filteredCustomers.length} {filteredCustomers.length === 1 ? 'Customer' : 'Customers'}
                        </span>
                        <span className="text-[11px] font-semibold text-[#0085F5]">
                            Swipe table →
                        </span>
                    </div>
                    <div className="overflow-x-auto overscroll-x-contain">
                        <table className="w-full text-left border-collapse whitespace-nowrap min-w-[1040px] sm:min-w-[960px]">
                            <thead className="bg-[#F0F7FF]/90">
                                <tr>
                                    {['Company', 'Contact Person', 'Assigned Software', 'Usage / Wallet', 'Status', 'Actions'].map((h) => (
                                        <th key={h} className="py-3.5 px-3.5 sm:py-4 sm:px-5 text-[11px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] border-b border-[#BAE3FF]/60">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedCustomers.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-sm text-[#627D98]">
                                            No customers found matching your filters.
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedCustomers.map((cust) => (
                                        <tr key={cust.id} className="border-b border-[#C8E1F5]/50 hover:bg-white/80 transition-colors">
                                            <td className="py-3.5 px-3.5 sm:py-4 sm:px-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-black text-sm shrink-0">
                                                        {(cust.companyName || 'C').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-[#182B36]">{cust.companyName}</p>
                                                        <p className="text-xs font-medium text-[#486581] sm:text-[#627D98]">{cust.workspaceCode} • {cust.country}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-3.5 sm:py-4 sm:px-5">
                                                <p className="text-sm font-semibold text-[#182B36]">{cust.contactPerson}</p>
                                                <p className="text-xs font-medium text-[#486581] sm:text-[#627D98]">{cust.email}</p>
                                                <p className="text-xs font-mono text-[#486581] sm:text-[#829AB1]">{cust.phone}</p>
                                            </td>
                                            <td className="py-3.5 px-3.5 sm:py-4 sm:px-5">
                                                <p className="text-sm font-semibold text-[#182B36]">{cust.assignedSoftware}</p>
                                                <p className="text-xs text-indigo-600 font-semibold sm:font-medium">
                                                    {cust.reselling?.plan || cust.planTier} • ${cust.reselling?.monthlyPrice ?? 199}/mo
                                                </p>
                                            </td>
                                            <td className="py-3.5 px-3.5 sm:py-4 sm:px-5">
                                                <p className="text-xs font-medium text-[#334E68] sm:text-[#486581]">
                                                    {(cust.messagesSent || 0).toLocaleString()} / {(cust.monthlyQuotaCount || 0).toLocaleString()} msgs
                                                </p>
                                                <p className="text-xs font-bold text-amber-600 mt-0.5">
                                                    Wallet: ${(Number(cust.walletBalance) || 0).toFixed(2)}
                                                </p>
                                            </td>
                                            <td className="py-3.5 px-3.5 sm:py-4 sm:px-5">
                                                <span className={`inline-block px-2.5 py-1 rounded-md text-[11px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest border ${STATUS_BADGES[cust.status] || STATUS_BADGES.Active}`}>
                                                    {cust.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3.5 sm:py-4 sm:px-5">
                                                <div className="flex items-center gap-2.5 sm:gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openDetailsModal(cust, 'overview')}
                                                        title="View Details"
                                                        className="min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:px-3 sm:py-1.5 rounded-xl sm:rounded-lg bg-white/80 border border-[#BAE3FF] hover:border-[#0085F5] text-[13px] sm:text-xs font-semibold text-[#182B36] hover:text-[#0085F5] inline-flex items-center justify-center gap-1.5 transition-colors"
                                                    >
                                                        <Eye size={14} className="sm:w-[13px] sm:h-[13px]" /> View
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openDetailsModal(cust, 'reselling')}
                                                        title="Manage Software Reselling"
                                                        className="min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:px-3 sm:py-1.5 rounded-xl sm:rounded-lg bg-indigo-50/80 border border-indigo-200 hover:border-indigo-400 text-[13px] sm:text-xs font-semibold text-indigo-700 inline-flex items-center justify-center gap-1.5 transition-colors"
                                                    >
                                                        <Package size={14} className="sm:w-[13px] sm:h-[13px]" /> Resell
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(cust)}
                                                        title="Edit Customer"
                                                        aria-label={`Edit ${cust.companyName}`}
                                                        className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 rounded-xl sm:rounded-lg inline-flex items-center justify-center bg-white/80 border border-[#BAE3FF] hover:border-[#0085F5] text-[#486581] hover:text-[#0085F5] transition-colors"
                                                    >
                                                        <Edit3 size={16} className="sm:w-[14px] sm:h-[14px]" />
                                                    </button>
                                                    {cust.status !== 'Active' ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmAction({ customer: cust, nextStatus: 'Active' })}
                                                            title="Activate Customer"
                                                            aria-label={`Activate ${cust.companyName}`}
                                                            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 rounded-xl sm:rounded-lg inline-flex items-center justify-center bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-100 transition-colors"
                                                        >
                                                            <Power size={16} className="sm:w-[14px] sm:h-[14px]" />
                                                        </button>
                                                    ) : (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmAction({ customer: cust, nextStatus: 'Inactive' })}
                                                                title="Deactivate Customer"
                                                                aria-label={`Deactivate ${cust.companyName}`}
                                                                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 rounded-xl sm:rounded-lg inline-flex items-center justify-center bg-slate-100 border border-slate-200 text-slate-600 hover:bg-slate-200 transition-colors"
                                                            >
                                                                <Power size={16} className="sm:w-[14px] sm:h-[14px]" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmAction({ customer: cust, nextStatus: 'Suspended' })}
                                                                title="Suspend Customer"
                                                                aria-label={`Suspend ${cust.companyName}`}
                                                                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 rounded-xl sm:rounded-lg inline-flex items-center justify-center bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition-colors"
                                                            >
                                                                <Ban size={16} className="sm:w-[14px] sm:h-[14px]" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 sm:px-5 sm:py-4 border-t border-[#BAE3FF]/60 bg-[#F0F7FF]/70">
                        <span className="text-xs font-medium text-[#486581] sm:text-[#627D98]">
                            Showing {paginatedCustomers.length} of {filteredCustomers.length} customers
                        </span>
                        <div className="flex items-center gap-3">
                            <span className="text-xs text-[#486581] font-medium">Page {safePage} / {totalPages}</span>
                            <div className="flex items-center gap-2 sm:gap-1.5">
                                <button
                                    type="button"
                                    disabled={safePage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    aria-label="Previous customer page"
                                    className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-[#BAE3FF] bg-white text-[#486581] hover:text-[#0085F5] disabled:opacity-40 transition-colors"
                                >
                                    <ChevronLeft size={16} className="sm:w-[15px] sm:h-[15px]" />
                                </button>
                                <button
                                    type="button"
                                    disabled={safePage >= totalPages}
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    aria-label="Next customer page"
                                    className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-[#BAE3FF] bg-white text-[#486581] hover:text-[#0085F5] disabled:opacity-40 transition-colors"
                                >
                                    <ChevronRight size={16} className="sm:w-[15px] sm:h-[15px]" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

            {/* Add / Edit Customer Modal */}
            {isFormOpen && createPortal(
                <div
                    className="super-admin-glass-root glassmorphism-admin-root fixed inset-0 z-[9999] bg-[#0F2A4A]/40 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
                    onClick={() => setIsFormOpen(false)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="customer-form-modal-title"
                        style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #EDF5FD 100%)' }}
                        className="glass-modal-dialog w-full max-w-2xl bg-white border border-sky-200/90 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[88dvh] sm:max-h-[90dvh] flex flex-col text-[#182B36] my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-4 sm:p-6 border-b border-sky-100 bg-[#F0F7FF] flex items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <h2
                                    id="customer-form-modal-title"
                                    className="text-base sm:text-lg font-black text-[#182B36] uppercase tracking-tight leading-snug"
                                >
                                    {editingCustomer ? 'Edit Customer Account' : 'Add New Customer'}
                                </h2>
                                <p className="text-xs font-medium text-[#486581] sm:text-[#627D98] mt-0.5">
                                    {editingCustomer ? `Updating ${editingCustomer.workspaceCode}` : 'Provision a new fictional customer workspace'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsFormOpen(false)}
                                aria-label="Close customer form"
                                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 inline-flex items-center justify-center rounded-xl text-[#486581] sm:text-[#627D98] hover:text-[#182B36] hover:bg-white/80 transition-colors shrink-0"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleFormSubmit} noValidate className="flex flex-col flex-1 min-h-0 overflow-hidden">
                            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 flex-1 min-h-0">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                                    <div>
                                        <label htmlFor="cust-company" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            Company Name *
                                        </label>
                                        <input
                                            id="cust-company"
                                            type="text"
                                            value={formData.companyName}
                                            onChange={(e) => {
                                                setFormData({ ...formData, companyName: e.target.value });
                                                setFormErrors((prev) => ({ ...prev, companyName: undefined }));
                                            }}
                                            placeholder="e.g. Summit Retail Ltd"
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] placeholder:text-[#627D98] sm:placeholder:text-[#829AB1] outline-none focus:border-[#0085F5]"
                                        />
                                        {formErrors.companyName && <p className="text-xs text-rose-500 mt-1">{formErrors.companyName}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="cust-contact" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            Contact Person *
                                        </label>
                                        <input
                                            id="cust-contact"
                                            type="text"
                                            value={formData.contactPerson}
                                            onChange={(e) => {
                                                setFormData({ ...formData, contactPerson: e.target.value });
                                                setFormErrors((prev) => ({ ...prev, contactPerson: undefined }));
                                            }}
                                            placeholder="Full name"
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] placeholder:text-[#627D98] sm:placeholder:text-[#829AB1] outline-none focus:border-[#0085F5]"
                                        />
                                        {formErrors.contactPerson && <p className="text-xs text-rose-500 mt-1">{formErrors.contactPerson}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="cust-email" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            Email Address *
                                        </label>
                                        <input
                                            id="cust-email"
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => {
                                                setFormData({ ...formData, email: e.target.value });
                                                setFormErrors((prev) => ({ ...prev, email: undefined }));
                                            }}
                                            placeholder="admin@company.com"
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] placeholder:text-[#627D98] sm:placeholder:text-[#829AB1] outline-none focus:border-[#0085F5]"
                                        />
                                        {formErrors.email && <p className="text-xs text-rose-500 mt-1">{formErrors.email}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="cust-phone" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            Phone / WhatsApp *
                                        </label>
                                        <input
                                            id="cust-phone"
                                            type="text"
                                            value={formData.phone}
                                            onChange={(e) => {
                                                setFormData({ ...formData, phone: e.target.value });
                                                setFormErrors((prev) => ({ ...prev, phone: undefined }));
                                            }}
                                            placeholder="+1 (555) 123-4567"
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] placeholder:text-[#627D98] sm:placeholder:text-[#829AB1] outline-none focus:border-[#0085F5]"
                                        />
                                        {formErrors.phone && <p className="text-xs text-rose-500 mt-1">{formErrors.phone}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="cust-software" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            Assigned Software
                                        </label>
                                        <select
                                            id="cust-software"
                                            value={formData.assignedSoftware}
                                            onChange={(e) => handleSoftwarePresetChange(e.target.value)}
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                        >
                                            {mockSoftwareProducts.map((p) => (
                                                <option key={p.id} value={p.name}>{p.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="cust-status" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            Account Status
                                        </label>
                                        <select
                                            id="cust-status"
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                        >
                                            <option value="Active">Active</option>
                                            <option value="Inactive">Inactive</option>
                                            <option value="Suspended">Suspended</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="cust-quota" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            Monthly Message Quota
                                        </label>
                                        <input
                                            id="cust-quota"
                                            type="number"
                                            min="1000"
                                            value={formData.monthlyQuotaCount}
                                            onChange={(e) => {
                                                setFormData({ ...formData, monthlyQuotaCount: e.target.value });
                                                setFormErrors((prev) => ({ ...prev, monthlyQuotaCount: undefined }));
                                            }}
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                        />
                                        {formErrors.monthlyQuotaCount && <p className="text-xs text-rose-500 mt-1">{formErrors.monthlyQuotaCount}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="cust-wallet" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                            {editingCustomer ? 'Wallet Balance (Ledger Managed)' : 'Initial Wallet Balance (USD)'}
                                        </label>
                                        <input
                                            id="cust-wallet"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            disabled={Boolean(editingCustomer)}
                                            value={formData.walletBalance}
                                            onChange={(e) => {
                                                setFormData({ ...formData, walletBalance: e.target.value });
                                                setFormErrors((prev) => ({ ...prev, walletBalance: undefined }));
                                            }}
                                            className="w-full min-h-[44px] sm:min-h-[42px] bg-white disabled:bg-slate-100 disabled:text-slate-500 border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                        />
                                        {editingCustomer && (
                                            <p className="text-xs sm:text-[11px] text-[#486581] mt-1">
                                                Direct balance overrides are locked to preserve ledger integrity. Use Wallet &amp; Billing → Adjust.
                                            </p>
                                        )}
                                        {formErrors.walletBalance && <p className="text-xs text-rose-500 mt-1">{formErrors.walletBalance}</p>}
                                    </div>
                                </div>
                            </div>

                            <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-t border-sky-100 sm:border-[#BAE3FF]/60 bg-[#F0F7FF]/90 sm:bg-transparent flex flex-col-reverse sm:flex-row sm:flex-wrap sm:justify-end gap-2.5 sm:gap-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsFormOpen(false)}
                                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[42px] px-5 rounded-xl bg-white sm:bg-transparent border border-[#BAE3FF] text-xs font-bold uppercase tracking-wider text-[#486581] hover:bg-slate-50 transition-colors flex items-center justify-center"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[42px] px-6 rounded-xl glass-button-primary text-white text-xs font-black uppercase tracking-wider shadow-md flex items-center justify-center"
                                >
                                    {editingCustomer ? 'Save Customer' : 'Create Customer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* View Customer Details & Software Reselling Modal */}
            {viewingCustomer && createPortal(
                <div
                    className="super-admin-glass-root glassmorphism-admin-root fixed inset-0 z-[9999] bg-[#0F2A4A]/40 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
                    onClick={() => setViewingCustomerId(null)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="view-customer-modal-title"
                        style={{ background: 'linear-gradient(180deg, #FFFFFF 0%, #EDF5FD 100%)' }}
                        className="glass-modal-dialog w-full max-w-3xl bg-white border border-sky-200/90 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[88dvh] sm:max-h-[90dvh] flex flex-col text-[#182B36] my-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-4 sm:p-6 border-b border-sky-100 bg-[#F0F7FF] flex items-start sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-black shrink-0">
                                    <Building2 size={19} className="sm:w-5 sm:h-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h2
                                        id="view-customer-modal-title"
                                        className="text-base sm:text-lg font-black text-[#182B36] truncate leading-snug"
                                    >
                                        {viewingCustomer.companyName}
                                    </h2>
                                    <p className="text-xs font-medium text-[#486581] sm:text-[#627D98] truncate mt-0.5">
                                        {viewingCustomer.workspaceCode} • {viewingCustomer.industry} • {viewingCustomer.country}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                <span className={`px-2 sm:px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider sm:tracking-widest border ${STATUS_BADGES[viewingCustomer.status] || STATUS_BADGES.Active}`}>
                                    {viewingCustomer.status}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setViewingCustomerId(null)}
                                    aria-label="Close customer details"
                                    className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2.5 sm:p-2 inline-flex items-center justify-center rounded-xl text-[#486581] sm:text-[#627D98] hover:text-[#182B36] hover:bg-white/80 transition-colors shrink-0"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="px-3 sm:px-6 pt-2 sm:pt-3 border-b border-sky-100 sm:border-[#BAE3FF]/70 bg-[#F0F7FF] grid grid-cols-2 sm:flex gap-1 sm:gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => setDetailTab('overview')}
                                className={`min-h-[44px] sm:min-h-0 px-2 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-normal sm:tracking-wider leading-tight text-center border-b-2 transition-colors flex items-center justify-center ${
                                    detailTab === 'overview'
                                        ? 'border-[#0085F5] text-[#0085F5]'
                                        : 'border-transparent text-[#486581] sm:text-[#627D98] hover:text-[#182B36]'
                                }`}
                            >
                                Account &amp; Wallet Overview
                            </button>
                            <button
                                type="button"
                                onClick={() => setDetailTab('reselling')}
                                className={`min-h-[44px] sm:min-h-0 px-2 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-normal sm:tracking-wider leading-tight text-center border-b-2 transition-colors flex items-center justify-center ${
                                    detailTab === 'reselling'
                                        ? 'border-[#0085F5] text-[#0085F5]'
                                        : 'border-transparent text-[#486581] sm:text-[#627D98] hover:text-[#182B36]'
                                }`}
                            >
                                Software Reselling
                            </button>
                        </div>

                        {detailTab === 'overview' ? (
                            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-4 sm:space-y-5">
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                                    <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#BAE3FF]/70 shadow-sm min-w-0">
                                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[#486581] sm:text-[#627D98] mb-1">
                                            <Users size={14} className="shrink-0" />
                                            <span className="truncate">Contacts</span>
                                        </div>
                                        <p className="text-lg sm:text-xl font-black text-[#182B36] truncate">{(viewingCustomer.contactsCount || 0).toLocaleString()}</p>
                                    </div>
                                    <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#BAE3FF]/70 shadow-sm min-w-0">
                                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[#486581] sm:text-[#627D98] mb-1">
                                            <CheckCircle2 size={14} className="shrink-0" />
                                            <span className="truncate">Conversions</span>
                                        </div>
                                        <p className="text-lg sm:text-xl font-black text-emerald-600 truncate">{(viewingCustomer.conversionsCount || 0).toLocaleString()}</p>
                                    </div>
                                    <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#BAE3FF]/70 shadow-sm min-w-0">
                                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[#486581] sm:text-[#627D98] mb-1">
                                            <MessageSquare size={14} className="shrink-0" />
                                            <span className="truncate">Messages</span>
                                        </div>
                                        <p className="text-lg sm:text-xl font-black text-[#0085F5] truncate">{(viewingCustomer.messagesSent || 0).toLocaleString()}</p>
                                    </div>
                                    <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-[#BAE3FF]/70 shadow-sm min-w-0">
                                        <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-[#486581] sm:text-[#627D98] mb-1">
                                            <Wallet size={14} className="shrink-0" />
                                            <span className="truncate">Wallet (Display)</span>
                                        </div>
                                        <p className="text-lg sm:text-xl font-black text-amber-600 truncate">${(Number(viewingCustomer.walletBalance) || 0).toFixed(2)}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 sm:p-4 rounded-2xl bg-white border border-[#BAE3FF]/70 shadow-sm">
                                    <div className="space-y-2 min-w-0">
                                        <p className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581]">Primary Contact</p>
                                        <p className="text-sm font-bold text-[#182B36]">{viewingCustomer.contactPerson}</p>
                                        <p className="text-xs font-medium text-[#486581] sm:text-[#627D98] flex items-center gap-2 break-all">
                                            <Mail size={13} className="shrink-0" /> {viewingCustomer.email}
                                        </p>
                                        <p className="text-xs font-medium text-[#486581] sm:text-[#627D98] flex items-center gap-2">
                                            <Phone size={13} className="shrink-0" /> {viewingCustomer.phone}
                                        </p>
                                    </div>
                                    <div className="space-y-2 min-w-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-sky-100">
                                        <p className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581]">Assigned Software</p>
                                        <p className="text-sm font-bold text-[#182B36]">{viewingCustomer.assignedSoftware}</p>
                                        <p className="text-xs text-indigo-600 font-semibold sm:font-medium">
                                            Plan: {viewingCustomer.reselling?.plan || viewingCustomer.planTier} (${viewingCustomer.reselling?.monthlyPrice ?? 199}/mo)
                                        </p>
                                        <p className="text-xs font-medium text-[#486581] sm:text-[#627D98] flex items-center gap-2">
                                            <Calendar size={13} className="shrink-0" /> Activated: {viewingCustomer.reselling?.activationDate || 'N/A'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleSaveReselling} noValidate className="flex flex-col flex-1 min-h-0 overflow-hidden">
                                <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                                        <div>
                                            <label htmlFor="resell-product" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                                Assigned Product
                                            </label>
                                            <select
                                                id="resell-product"
                                                value={resellForm.product}
                                                onChange={(e) => {
                                                    const prod = mockSoftwareProducts.find((p) => p.name === e.target.value);
                                                    setResellForm((prev) => ({
                                                        ...prev,
                                                        product: e.target.value,
                                                        plan: prod ? prod.defaultPlan : prev.plan,
                                                        monthlyPrice: prod ? String(prod.defaultPrice) : prev.monthlyPrice,
                                                    }));
                                                    setResellErrors((prev) => ({ ...prev, product: undefined }));
                                                }}
                                                className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                            >
                                                {mockSoftwareProducts.map((p) => (
                                                    <option key={p.id} value={p.name}>{p.name}</option>
                                                ))}
                                            </select>
                                            {resellErrors.product && <p className="text-xs text-rose-500 mt-1">{resellErrors.product}</p>}
                                        </div>

                                        <div>
                                            <label htmlFor="resell-plan" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                                Reselling Plan
                                            </label>
                                            <input
                                                id="resell-plan"
                                                type="text"
                                                value={resellForm.plan}
                                                onChange={(e) => {
                                                    setResellForm({ ...resellForm, plan: e.target.value });
                                                    setResellErrors((prev) => ({ ...prev, plan: undefined }));
                                                }}
                                                className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                            />
                                            {resellErrors.plan && <p className="text-xs text-rose-500 mt-1">{resellErrors.plan}</p>}
                                        </div>

                                        <div>
                                            <label htmlFor="resell-price" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                                Monthly Pricing (USD)
                                            </label>
                                            <input
                                                id="resell-price"
                                                type="number"
                                                min="1"
                                                value={resellForm.monthlyPrice}
                                                onChange={(e) => {
                                                    setResellForm({ ...resellForm, monthlyPrice: e.target.value });
                                                    setResellErrors((prev) => ({ ...prev, monthlyPrice: undefined }));
                                                }}
                                                className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                            />
                                            {resellErrors.monthlyPrice && <p className="text-xs text-rose-500 mt-1">{resellErrors.monthlyPrice}</p>}
                                        </div>

                                        <div>
                                            <label htmlFor="resell-date" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                                Activation Date
                                            </label>
                                            <input
                                                id="resell-date"
                                                type="date"
                                                value={resellForm.activationDate}
                                                onChange={(e) => {
                                                    setResellForm({ ...resellForm, activationDate: e.target.value });
                                                    setResellErrors((prev) => ({ ...prev, activationDate: undefined }));
                                                }}
                                                className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                            />
                                            {resellErrors.activationDate && <p className="text-xs text-rose-500 mt-1">{resellErrors.activationDate}</p>}
                                        </div>

                                        <div>
                                            <label htmlFor="resell-cycle" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                                Billing Cycle
                                            </label>
                                            <select
                                                id="resell-cycle"
                                                value={resellForm.billingCycle}
                                                onChange={(e) => setResellForm({ ...resellForm, billingCycle: e.target.value })}
                                                className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                            >
                                                <option value="Monthly">Monthly</option>
                                                <option value="Annual">Annual</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label htmlFor="resell-status" className="text-xs sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] block mb-1.5">
                                                License Status
                                            </label>
                                            <select
                                                id="resell-status"
                                                value={resellForm.status}
                                                onChange={(e) => setResellForm({ ...resellForm, status: e.target.value })}
                                                className="w-full min-h-[44px] sm:min-h-[42px] bg-white border border-[#BAE3FF] rounded-xl px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[#182B36] outline-none focus:border-[#0085F5]"
                                            >
                                                <option value="Active">Active</option>
                                                <option value="Trial">Trial</option>
                                                <option value="Inactive">Inactive</option>
                                                <option value="Suspended">Suspended</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-t border-sky-100 sm:border-[#BAE3FF]/60 bg-[#F0F7FF]/90 sm:bg-transparent flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setViewingCustomerId(null)}
                                        className="w-full sm:w-auto min-h-[44px] sm:min-h-[42px] px-5 rounded-xl bg-white sm:bg-transparent border border-[#BAE3FF] text-xs font-bold uppercase tracking-wider text-[#486581] hover:bg-slate-50 transition-colors flex items-center justify-center"
                                    >
                                        Close
                                    </button>
                                    <button
                                        type="submit"
                                        className="w-full sm:w-auto min-h-[44px] sm:min-h-[42px] px-6 rounded-xl glass-button-primary text-white text-xs font-black uppercase tracking-wider shadow-md flex items-center justify-center"
                                    >
                                        Save Reselling Config
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>,
                document.body
            )}

            {/* Status Change Confirmation Modal */}
            {confirmAction && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={() => setConfirmAction(null)}
                >
                    <div
                        className="w-full max-w-md bg-white/95 border border-white/90 rounded-3xl p-6 shadow-2xl space-y-5 text-[#182B36]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start gap-3">
                            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 shrink-0">
                                <AlertCircle size={20} />
                            </div>
                            <div>
                                <h3 className="text-base font-black text-[#182B36] uppercase tracking-tight">
                                    Confirm Status Change
                                </h3>
                                <p className="text-xs text-[#486581] mt-1 leading-relaxed">
                                    Are you sure you want to change <span className="font-bold text-[#182B36]">{confirmAction.customer.companyName}</span> to{' '}
                                    <span className="font-bold text-[#0085F5]">{confirmAction.nextStatus}</span>?
                                </p>
                            </div>
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setConfirmAction(null)}
                                className="min-h-[40px] px-4 rounded-xl border border-[#BAE3FF] text-xs font-bold uppercase tracking-wider text-[#486581] hover:bg-slate-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmStatusChange}
                                className="min-h-[40px] px-5 rounded-xl glass-button-primary text-white text-xs font-black uppercase tracking-wider shadow-md"
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}
            </div>
        </div>
    );
};

export default Customers;
