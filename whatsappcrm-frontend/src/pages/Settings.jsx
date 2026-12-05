import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
    AlertCircle,
    User,
    Mail,
    Lock,
    Palette,
    Upload,
    RotateCcw,
    CheckCircle2,
    X,
    Eye,
    EyeOff,
    Sparkles,
    Building2,
} from 'lucide-react';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import api, { isApiAuthEnabled } from '../services/api';
import { toast } from '../components/ui/Toast';
import {
    DEFAULT_BRANDING,
    getContrastRatio,
    getContrastTextColor,
    isValidHexColor,
    readFileAsDataUrl,
    validateLogoFile,
} from '../lib/brandingUtils';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Settings = () => {
    const {
        role,
        user,
        branding,
        fetchBranding,
        setBranding,
        resetBranding,
        updateUserProfile,
    } = useAppStore();

    useEffect(() => {
        if (isApiAuthEnabled()) {
            fetchBranding().catch(() => {});
        }
    }, [fetchBranding]);

    const normalizedRole = normalizeRoleKey(role);
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN';
    const isCustomerAdmin = ['ADMIN', 'CUSTOMER_ADMIN'].includes(normalizedRole);
    const canView = ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'].includes(normalizedRole);
    const logoInputRef = useRef(null);

    // Profile State
    const [profileData, setProfileData] = useState({
        name: user?.name || 'Super Admin',
        email: user?.email || 'superadmin@example.com',
    });
    const [profileErrors, setProfileErrors] = useState({});
    const [profileFeedback, setProfileFeedback] = useState(null);

    // Simulated Password Update Panel State (never persisted to localStorage)
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [showPwFields, setShowPwFields] = useState({
        current: false,
        next: false,
        confirm: false,
    });
    const [passwordErrors, setPasswordErrors] = useState({});
    const [passwordFeedback, setPasswordFeedback] = useState(null);

    // White-Label Branding Draft State
    const [brandingDraft, setBrandingDraft] = useState(() => ({ ...DEFAULT_BRANDING, ...(branding || {}) }));
    const [brandingErrors, setBrandingErrors] = useState({});
    const [brandingFeedback, setBrandingFeedback] = useState(null);

    useEffect(() => {
        setProfileData({
            name: user?.name || 'Super Admin',
            email: user?.email || 'superadmin@example.com',
        });
    }, [user?.name, user?.email]);

    useEffect(() => {
        setBrandingDraft({ ...DEFAULT_BRANDING, ...(branding || {}) });
    }, [branding]);

    if (!canView) {
        return (
            <div className="flex-1 p-6 md:p-8 flex items-center justify-center bg-[#111318] min-h-full text-white">
                <div className="text-center p-8 bg-[#1C1F26] rounded-3xl border border-[#2D333B] max-w-md w-full">
                    <div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                        <AlertCircle size={32} />
                    </div>
                    <h2 className="text-xl font-black text-white tracking-tight mb-2">Access Denied</h2>
                    <p className="text-sm font-medium text-slate-400 mb-2">
                        You do not have the required permissions to access system settings.
                    </p>
                </div>
            </div>
        );
    }

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setProfileFeedback(null);
        const errors = {};
        const trimmedName = profileData.name.trim();
        const trimmedEmail = profileData.email.trim();

        if (!trimmedName || trimmedName.length < 2) {
            errors.name = 'Full name must be at least 2 characters.';
        }
        if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
            errors.email = 'Please enter a valid email address.';
        }

        setProfileErrors(errors);
        if (Object.keys(errors).length > 0) {
            setProfileFeedback({ type: 'error', message: 'Please correct the highlighted profile fields.' });
            return;
        }

        try {
            if (isApiAuthEnabled()) {
                await api.patch('/auth/profile', { name: trimmedName });
            }
            updateUserProfile({ name: trimmedName, email: trimmedEmail });
            setProfileFeedback({ type: 'success', message: 'Profile details updated successfully.' });
            toast.success('Profile settings saved.');
        } catch (err) {
            const msg = err?.message || 'Failed to update profile.';
            setProfileFeedback({ type: 'error', message: msg });
            toast.error(msg);
        }
    };

    const handlePasswordUpdate = async (e) => {
        e.preventDefault();
        setPasswordFeedback(null);
        const errors = {};
        const minLen = isApiAuthEnabled() ? 8 : 6;

        if (!passwordForm.currentPassword) {
            errors.currentPassword = 'Current password is required.';
        }
        if (!passwordForm.newPassword || passwordForm.newPassword.length < minLen) {
            errors.newPassword = `New password must be at least ${minLen} characters.`;
        }
        if (passwordForm.confirmPassword !== passwordForm.newPassword) {
            errors.confirmPassword = 'Passwords do not match.';
        }

        setPasswordErrors(errors);
        if (Object.keys(errors).length > 0) {
            setPasswordFeedback({ type: 'error', message: 'Please fix the validation errors below.' });
            return;
        }

        try {
            if (isApiAuthEnabled()) {
                await api.post('/auth/change-password', {
                    currentPassword: passwordForm.currentPassword,
                    newPassword: passwordForm.newPassword,
                });
            }
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setShowPasswordModal(false);
            toast.success('Password updated successfully.');
            setProfileFeedback({
                type: 'success',
                message: 'Password updated successfully.',
            });
        } catch (err) {
            const msg = err?.message || 'Failed to update password.';
            setPasswordFeedback({ type: 'error', message: msg });
            toast.error(msg);
        }
    };

    // Logo Upload Handler
    const handleLogoSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const validation = validateLogoFile(file);
        if (!validation.valid) {
            setBrandingErrors((prev) => ({ ...prev, logo: validation.error }));
            setBrandingFeedback({ type: 'error', message: validation.error });
            toast.error(validation.error);
            if (logoInputRef.current) logoInputRef.current.value = '';
            return;
        }

        try {
            const dataUrl = await readFileAsDataUrl(file);
            setBrandingDraft((prev) => ({ ...prev, logoDataUrl: dataUrl }));
            setBrandingErrors((prev) => ({ ...prev, logo: undefined }));
            setBrandingFeedback({ type: 'success', message: `Logo "${file.name}" loaded into preview. Click Save Changes to apply.` });
        } catch (err) {
            const msg = err.message || 'Could not read logo image.';
            setBrandingErrors((prev) => ({ ...prev, logo: msg }));
            setBrandingFeedback({ type: 'error', message: msg });
            toast.error(msg);
        }
    };

    const handleRemoveLogo = () => {
        setBrandingDraft((prev) => ({ ...prev, logoDataUrl: null }));
        setBrandingErrors((prev) => ({ ...prev, logo: undefined }));
        if (logoInputRef.current) logoInputRef.current.value = '';
    };

    const validateBrandingDraft = () => {
        const errors = {};
        if (!brandingDraft.companyName.trim()) {
            errors.companyName = 'Company name is required.';
        } else if (brandingDraft.companyName.trim().length > 50) {
            errors.companyName = 'Company name must be 50 characters or fewer.';
        }

        if (!brandingDraft.appName.trim()) {
            errors.appName = 'Application display name is required.';
        } else if (brandingDraft.appName.trim().length > 40) {
            errors.appName = 'Application display name must be 40 characters or fewer.';
        }

        if (!isValidHexColor(brandingDraft.primaryColor)) {
            errors.primaryColor = 'Primary color must be a valid 6-digit hex (e.g. #8B5CF6).';
        }
        if (!isValidHexColor(brandingDraft.accentColor)) {
            errors.accentColor = 'Accent color must be a valid 6-digit hex (e.g. #10B981).';
        }

        setBrandingErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSaveBranding = () => {
        setBrandingFeedback(null);
        if (!validateBrandingDraft()) {
            setBrandingFeedback({ type: 'error', message: 'Please fix the highlighted branding fields.' });
            toast.error('Invalid branding configuration.');
            return;
        }

        const sanitized = {
            ...brandingDraft,
            companyName: brandingDraft.companyName.trim(),
            appName: brandingDraft.appName.trim(),
        };
        setBranding(sanitized);
        setBrandingFeedback({ type: 'success', message: 'White-label branding saved and applied across the workspace.' });
        toast.success('Branding settings saved.');
    };

    const handleCancelBranding = () => {
        setBrandingDraft({ ...DEFAULT_BRANDING, ...(branding || {}) });
        setBrandingErrors({});
        setBrandingFeedback({ type: 'info', message: 'Unsaved branding changes discarded.' });
        if (logoInputRef.current) logoInputRef.current.value = '';
        toast.info('Unsaved branding changes discarded.');
    };

    const handleResetBranding = () => {
        resetBranding();
        setBrandingDraft({ ...DEFAULT_BRANDING });
        setBrandingErrors({});
        setBrandingFeedback({ type: 'success', message: 'Branding restored to application defaults.' });
        if (logoInputRef.current) logoInputRef.current.value = '';
        toast.success('Branding reset to default.');
    };

    const previewPrimary = isValidHexColor(brandingDraft.primaryColor)
        ? brandingDraft.primaryColor
        : DEFAULT_BRANDING.primaryColor;
    const previewAccent = isValidHexColor(brandingDraft.accentColor)
        ? brandingDraft.accentColor
        : DEFAULT_BRANDING.accentColor;
    const previewPrimaryFg = getContrastTextColor(previewPrimary);
    const previewAccentFg = getContrastTextColor(previewAccent);
    const primaryContrast = getContrastRatio(previewPrimary, previewPrimaryFg);

    const hasUnsavedBranding =
        brandingDraft.companyName !== branding?.companyName ||
        brandingDraft.appName !== branding?.appName ||
        brandingDraft.logoDataUrl !== branding?.logoDataUrl ||
        brandingDraft.primaryColor !== branding?.primaryColor ||
        brandingDraft.accentColor !== branding?.accentColor;

    return (
        <div className={`flex-1 w-full min-w-0 ${isCustomerAdmin ? 'p-4 sm:p-6 md:p-8' : 'p-3 sm:p-6 md:p-8'} bg-[#111318] min-h-full pb-20 text-white`}>
            <div className={isCustomerAdmin ? 'mb-4 sm:mb-8' : 'mb-5 sm:mb-8'}>
                <h1 className="text-[22px] sm:text-[28px] font-bold text-white tracking-tight mb-1 leading-tight">System Configuration</h1>
                <p className={`${isCustomerAdmin ? 'text-xs sm:text-[13px]' : 'text-[11px] sm:text-[13px]'} font-bold uppercase tracking-wider sm:tracking-widest text-slate-400`}>
                    Global Infrastructure & Preferences
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                {/* My Profile Section */}
                <motion.form
                    onSubmit={handleSaveProfile}
                    noValidate
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`bg-[#1C1F26] ${isCustomerAdmin ? 'p-3.5 sm:p-6' : 'p-4 sm:p-6'} rounded-2xl sm:rounded-3xl border border-[#2D333B] lg:col-span-2 min-w-0`}
                >
                    <div className={`flex items-center gap-3 sm:gap-4 ${isCustomerAdmin ? 'mb-3.5 sm:mb-6' : 'mb-4 sm:mb-6'}`}>
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#8B5CF6]/10 text-[#8B5CF6] rounded-xl sm:rounded-2xl flex items-center justify-center border border-[#8B5CF6]/20 shrink-0">
                            <User size={20} className="sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm sm:text-[16px] font-black text-white uppercase tracking-wider sm:tracking-widest">My Profile</h2>
                            <p className={`${isCustomerAdmin ? 'text-xs sm:text-[11px] leading-snug' : 'text-[10px] sm:text-[11px]'} font-bold text-slate-400 uppercase tracking-wider sm:tracking-widest mt-0.5`}>
                                Personal Account Settings
                            </p>
                        </div>
                    </div>

                    {profileFeedback && (
                        <div
                            role="alert"
                            className={`mb-4 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border flex items-start sm:items-center gap-2.5 text-xs font-semibold ${
                                profileFeedback.type === 'success'
                                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                                    : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                            }`}
                        >
                            {profileFeedback.type === 'success' ? (
                                <CheckCircle2 size={16} className="shrink-0 mt-0.5 sm:mt-0" />
                            ) : (
                                <AlertCircle size={16} className="shrink-0 mt-0.5 sm:mt-0" />
                            )}
                            <span className="break-words">{profileFeedback.message}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                        <div className="p-3 sm:p-4 bg-[#111318] rounded-xl sm:rounded-2xl border border-[#2D333B] min-w-0">
                            <label htmlFor="profile-name" className={`${isCustomerAdmin ? 'text-xs sm:text-[11px] tracking-wider sm:tracking-widest mb-1.5 sm:mb-2' : 'text-[11px] tracking-widest mb-2'} font-black uppercase text-slate-400 block`}>
                                Full Name
                            </label>
                            <div className="relative">
                                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                    id="profile-name"
                                    type="text"
                                    value={profileData.name}
                                    onChange={(e) => {
                                        setProfileData({ ...profileData, name: e.target.value });
                                        setProfileErrors((prev) => ({ ...prev, name: undefined }));
                                    }}
                                    className={`w-full ${isCustomerAdmin ? 'min-h-[44px] sm:min-h-[42px]' : 'min-h-[42px]'} bg-[#16181D] border border-[#2D333B] rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-medium text-white outline-none focus:ring-2 focus:ring-[#8B5CF6]/40 focus:border-[#8B5CF6] transition-all`}
                                />
                            </div>
                            {profileErrors.name && (
                                <p className="text-xs text-rose-400 mt-1.5 font-medium">{profileErrors.name}</p>
                            )}
                        </div>

                        <div className="p-3 sm:p-4 bg-[#111318] rounded-xl sm:rounded-2xl border border-[#2D333B] min-w-0">
                            <label htmlFor="profile-email" className={`${isCustomerAdmin ? 'text-xs sm:text-[11px] tracking-wider sm:tracking-widest mb-1.5 sm:mb-2' : 'text-[11px] tracking-widest mb-2'} font-black uppercase text-slate-400 block`}>
                                Email Address
                            </label>
                            <div className="relative">
                                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                <input
                                    id="profile-email"
                                    type="email"
                                    value={profileData.email}
                                    onChange={(e) => {
                                        setProfileData({ ...profileData, email: e.target.value });
                                        setProfileErrors((prev) => ({ ...prev, email: undefined }));
                                    }}
                                    className={`w-full ${isCustomerAdmin ? 'min-h-[44px] sm:min-h-[42px]' : 'min-h-[42px]'} bg-[#16181D] border border-[#2D333B] rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-medium text-white outline-none focus:ring-2 focus:ring-[#8B5CF6]/40 focus:border-[#8B5CF6] transition-all`}
                                />
                            </div>
                            {profileErrors.email && (
                                <p className="text-xs text-rose-400 mt-1.5 font-medium">{profileErrors.email}</p>
                            )}
                        </div>

                        <div className="p-3 sm:p-4 bg-[#111318] rounded-xl sm:rounded-2xl border border-[#2D333B] md:col-span-2 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                            <div className="min-w-0">
                                <h3 className="text-sm font-bold text-white">Account Password</h3>
                                <p className={`${isCustomerAdmin ? 'text-xs sm:text-[11px] font-medium sm:font-black normal-case sm:uppercase tracking-normal sm:tracking-widest leading-relaxed sm:leading-snug mt-1 sm:mt-0.5' : 'text-[10px] sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest leading-snug mt-0.5'} text-slate-500`}>
                                    Change your login password (demo simulation)
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setPasswordFeedback(null);
                                    setPasswordErrors({});
                                    setShowPasswordModal(true);
                                }}
                                className={`flex items-center justify-center gap-2 ${isCustomerAdmin ? 'min-h-[44px] sm:min-h-[42px] py-2.5 sm:py-2' : 'min-h-[42px] py-2'} bg-[#1C1F26] border border-[#2D333B] hover:border-[#4B5563] text-white px-5 rounded-xl text-xs font-black uppercase tracking-widest transition-colors w-full sm:w-auto shrink-0`}
                            >
                                <Lock size={14} /> Update
                            </button>
                        </div>
                    </div>
                    <div className={`${isCustomerAdmin ? 'mt-3 sm:mt-6' : 'mt-4 sm:mt-6'} flex justify-end`}>
                        <button
                            type="submit"
                            className={`w-full sm:w-auto ${isCustomerAdmin ? 'min-h-[44px] sm:min-h-[42px] px-6 sm:px-8' : 'min-h-[42px] px-8'} bg-[#8B5CF6] hover:bg-[#7C3AED] text-white py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(139,92,246,0.3)] flex items-center justify-center`}
                        >
                            Save Changes
                        </button>
                    </div>
                </motion.form>

                {/* White-Label Branding Section (Super Admin Only) */}
                {isSuperAdmin && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                    className="bg-[#1C1F26] p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#2D333B] lg:col-span-2"
                >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 mb-4 border-b border-[#2D333B]/60">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <div className="w-10 h-10 bg-[#10B981]/10 text-[#10B981] rounded-xl flex items-center justify-center border border-[#10B981]/20 shrink-0 mt-0.5 sm:mt-0">
                                <Palette size={20} />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-sm sm:text-base font-bold text-white leading-snug">
                                    White-Label Branding
                                </h2>
                                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                                    Customize Company Identity, Logo & Theme Colors (Demo Persistence)
                                </p>
                            </div>
                        </div>
                        {hasUnsavedBranding && (
                            <span className="self-start sm:self-center inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 shrink-0">
                                Unsaved Draft
                            </span>
                        )}
                    </div>

                    {brandingFeedback && (
                        <div
                            role="alert"
                            className={`mb-4 p-3 rounded-xl border flex items-center gap-2.5 text-xs font-semibold ${
                                brandingFeedback.type === 'success'
                                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                                    : brandingFeedback.type === 'info'
                                    ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300'
                                    : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                            }`}
                        >
                            {brandingFeedback.type === 'error' ? (
                                <AlertCircle size={15} className="shrink-0" />
                            ) : (
                                <CheckCircle2 size={15} className="shrink-0" />
                            )}
                            <span>{brandingFeedback.message}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
                        {/* Left Column: Branding Inputs */}
                        <div className="xl:col-span-7 space-y-3.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="min-w-0">
                                    <label htmlFor="branding-company-name" className="text-xs font-semibold text-slate-300 block mb-1.5">
                                        Company Name
                                    </label>
                                    <div className="relative">
                                        <Building2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            id="branding-company-name"
                                            type="text"
                                            value={brandingDraft.companyName}
                                            onChange={(e) => {
                                                setBrandingDraft({ ...brandingDraft, companyName: e.target.value });
                                                setBrandingErrors((prev) => ({ ...prev, companyName: undefined }));
                                            }}
                                            placeholder="WhatsApp CRM"
                                            className="w-full h-10 bg-[#16181D] border border-[#2D333B] rounded-xl pl-9 pr-3 text-xs font-medium text-white outline-none focus:ring-2 focus:ring-[#8B5CF6]/40 focus:border-[#8B5CF6] transition-all"
                                        />
                                    </div>
                                    {brandingErrors.companyName && (
                                        <p className="text-xs text-rose-400 mt-1.5 font-medium">{brandingErrors.companyName}</p>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <label htmlFor="branding-app-name" className="text-xs font-semibold text-slate-300 block mb-1.5">
                                        Application Display Name
                                    </label>
                                    <div className="relative">
                                        <Sparkles size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            id="branding-app-name"
                                            type="text"
                                            value={brandingDraft.appName}
                                            onChange={(e) => {
                                                setBrandingDraft({ ...brandingDraft, appName: e.target.value });
                                                setBrandingErrors((prev) => ({ ...prev, appName: undefined }));
                                            }}
                                            placeholder="WhatsApp CRM"
                                            className="w-full h-10 bg-[#16181D] border border-[#2D333B] rounded-xl pl-9 pr-3 text-xs font-medium text-white outline-none focus:ring-2 focus:ring-[#8B5CF6]/40 focus:border-[#8B5CF6] transition-all"
                                        />
                                    </div>
                                    {brandingErrors.appName && (
                                        <p className="text-xs text-rose-400 mt-1.5 font-medium">{brandingErrors.appName}</p>
                                    )}
                                </div>
                            </div>

                            {/* Logo Upload */}
                            <div className="p-3.5 bg-[#111318] rounded-2xl border border-[#2D333B]/80 space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label htmlFor="branding-logo-upload" className="text-xs font-semibold text-slate-300">
                                        Company Logo (PNG, JPG, WEBP, SVG • Max 1 MB)
                                    </label>
                                    {brandingDraft.logoDataUrl && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveLogo}
                                            className="text-xs font-semibold text-rose-400 hover:text-rose-300 inline-flex items-center gap-1"
                                        >
                                            <X size={14} /> Remove Logo
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center gap-3">
                                    <div className="w-14 h-14 rounded-xl bg-[#16181D] border border-[#2D333B] flex items-center justify-center overflow-hidden shrink-0">
                                        {brandingDraft.logoDataUrl ? (
                                            <img
                                                src={brandingDraft.logoDataUrl}
                                                alt="Brand logo preview"
                                                className="w-full h-full object-contain p-1"
                                            />
                                        ) : (
                                            <span className="text-[11px] font-bold text-slate-500">Default</span>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0 space-y-1.5">
                                        <input
                                            ref={logoInputRef}
                                            id="branding-logo-upload"
                                            type="file"
                                            accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                                            onChange={handleLogoSelect}
                                            className="sr-only"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => logoInputRef.current?.click()}
                                            className="inline-flex items-center justify-center gap-2 h-9 px-3.5 bg-[#1C1F26] border border-[#2D333B] hover:border-[#4B5563] rounded-xl text-xs font-bold text-white transition-colors w-full sm:w-auto"
                                        >
                                            <Upload size={14} className="shrink-0" />
                                            <span>Select Logo Image</span>
                                        </button>
                                        <p className="text-[11px] text-slate-500 leading-snug">
                                            Stored locally in browser storage for demo preview only.
                                        </p>
                                    </div>
                                </div>

                                {brandingErrors.logo && (
                                    <p className="text-xs text-rose-400 font-medium">{brandingErrors.logo}</p>
                                )}
                            </div>

                            {/* Colors */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="min-w-0">
                                    <label htmlFor="branding-primary-color" className="text-xs font-semibold text-slate-300 block mb-1.5">
                                        Primary Brand Color
                                    </label>
                                    <div className="flex items-center gap-2.5">
                                        <input
                                            aria-label="Primary color picker"
                                            type="color"
                                            value={previewPrimary}
                                            onChange={(e) => {
                                                setBrandingDraft({ ...brandingDraft, primaryColor: e.target.value.toUpperCase() });
                                                setBrandingErrors((prev) => ({ ...prev, primaryColor: undefined }));
                                            }}
                                            className="h-10 w-11 rounded-xl bg-transparent border border-[#2D333B] cursor-pointer shrink-0 p-1"
                                        />
                                        <input
                                            id="branding-primary-color"
                                            type="text"
                                            value={brandingDraft.primaryColor}
                                            onChange={(e) => {
                                                setBrandingDraft({ ...brandingDraft, primaryColor: e.target.value });
                                                setBrandingErrors((prev) => ({ ...prev, primaryColor: undefined }));
                                            }}
                                            placeholder="#8B5CF6"
                                            className="flex-1 min-w-0 h-10 bg-[#16181D] border border-[#2D333B] rounded-xl px-3 text-xs font-mono text-white outline-none focus:border-[#8B5CF6]"
                                        />
                                    </div>
                                    <p className="text-[11px] text-slate-500 mt-1.5">
                                        Auto text contrast: <span className="text-slate-300 font-semibold">{primaryContrast}:1</span> ({previewPrimaryFg})
                                    </p>
                                    {brandingErrors.primaryColor && (
                                        <p className="text-xs text-rose-400 mt-1 font-medium">{brandingErrors.primaryColor}</p>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <label htmlFor="branding-accent-color" className="text-xs font-semibold text-slate-300 block mb-1.5">
                                        Accent Color
                                    </label>
                                    <div className="flex items-center gap-2.5">
                                        <input
                                            aria-label="Accent color picker"
                                            type="color"
                                            value={previewAccent}
                                            onChange={(e) => {
                                                setBrandingDraft({ ...brandingDraft, accentColor: e.target.value.toUpperCase() });
                                                setBrandingErrors((prev) => ({ ...prev, accentColor: undefined }));
                                            }}
                                            className="h-10 w-11 rounded-xl bg-transparent border border-[#2D333B] cursor-pointer shrink-0 p-1"
                                        />
                                        <input
                                            id="branding-accent-color"
                                            type="text"
                                            value={brandingDraft.accentColor}
                                            onChange={(e) => {
                                                setBrandingDraft({ ...brandingDraft, accentColor: e.target.value });
                                                setBrandingErrors((prev) => ({ ...prev, accentColor: undefined }));
                                            }}
                                            placeholder="#10B981"
                                            className="flex-1 min-w-0 h-10 bg-[#16181D] border border-[#2D333B] rounded-xl px-3 text-xs font-mono text-white outline-none focus:border-[#8B5CF6]"
                                        />
                                    </div>
                                    <p className="text-[11px] text-slate-500 mt-1.5">
                                        Used for active status highlights and badges.
                                    </p>
                                    {brandingErrors.accentColor && (
                                        <p className="text-xs text-rose-400 mt-1 font-medium">{brandingErrors.accentColor}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Live Branding Preview */}
                        <div className="xl:col-span-5 bg-[#111318] border border-[#2D333B]/80 rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold text-slate-300 mb-2.5">
                                    Live Branding Preview
                                </p>
                                <div className="rounded-xl border border-[#2D333B]/80 bg-[#16181D] overflow-hidden">
                                    {/* Mini Topbar Preview */}
                                    <div className="px-3.5 py-2.5 bg-[#111318] border-b border-[#2D333B]/70 flex items-center justify-between gap-2.5">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            {brandingDraft.logoDataUrl ? (
                                                <img
                                                    src={brandingDraft.logoDataUrl}
                                                    alt="Preview logo"
                                                    className="h-7 w-7 rounded-lg object-contain bg-white/5 p-0.5 shrink-0"
                                                />
                                            ) : (
                                                <div
                                                    className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                                                    style={{ backgroundColor: previewPrimary, color: previewPrimaryFg }}
                                                >
                                                    {(brandingDraft.appName || 'W').charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold text-white truncate">
                                                    {brandingDraft.appName || 'WhatsApp CRM'}
                                                </p>
                                                <p className="text-[11px] text-slate-400 truncate">
                                                    {brandingDraft.companyName || 'WhatsApp CRM'}
                                                </p>
                                            </div>
                                        </div>
                                        <span
                                            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0"
                                            style={{ backgroundColor: previewAccent, color: previewAccentFg }}
                                        >
                                            Online
                                        </span>
                                    </div>

                                    {/* Mini Sidebar / Action Preview */}
                                    <div className="p-3.5 space-y-2.5">
                                        <div className="flex items-center gap-2">
                                            <div
                                                className="px-3 py-1.5 rounded-lg text-xs font-bold flex-1 text-center"
                                                style={{ backgroundColor: previewPrimary, color: previewPrimaryFg }}
                                            >
                                                Primary Action
                                            </div>
                                            <div
                                                className="px-3 py-1.5 rounded-lg text-xs font-bold border"
                                                style={{ borderColor: previewAccent, color: previewAccent }}
                                            >
                                                Accent Tag
                                            </div>
                                        </div>
                                        <p className="text-[11px] text-slate-400 leading-relaxed">
                                            Preview updates Sidebar, Topbar, and Login Gateway branding when saved.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#2D333B]/60">
                                <button
                                    type="button"
                                    onClick={handleResetBranding}
                                    className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#2D333B] bg-[#16181D] hover:border-slate-500 text-xs font-bold text-slate-300 hover:text-white transition-colors flex-1 sm:flex-none whitespace-nowrap"
                                >
                                    <RotateCcw size={13} className="shrink-0" />
                                    <span>Reset to Default</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCancelBranding}
                                    className="inline-flex items-center justify-center h-10 px-3.5 rounded-xl border border-[#2D333B] bg-transparent hover:bg-[#1C1F26] text-xs font-bold text-slate-300 hover:text-white transition-colors flex-1 sm:flex-none whitespace-nowrap"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveBranding}
                                    className="inline-flex items-center justify-center h-10 px-5 rounded-xl text-xs font-bold transition-all shadow-lg w-full sm:w-auto whitespace-nowrap"
                                    style={{ backgroundColor: previewPrimary, color: previewPrimaryFg }}
                                >
                                    Save Branding
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>
                )}
            </div>

            {/* Simulated Password Update Modal */}
            {showPasswordModal && createPortal(
                <div
                    className="glassmorphism-admin-root fixed inset-0 z-[9999] bg-[#0F2A4A]/18 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-hidden"
                    onClick={() => setShowPasswordModal(false)}
                >
                    <div
                        className="glass-modal-dialog w-full max-w-md bg-[#1C1F26] border border-[#2D333B] rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 max-h-[90dvh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-black text-white uppercase tracking-wider">
                                    Update Password
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Frontend simulation only — passwords are never saved.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPasswordModal(false)}
                                aria-label="Close password dialog"
                                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-[#111318]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {passwordFeedback && (
                            <div
                                role="alert"
                                className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-300 font-semibold"
                            >
                                {passwordFeedback.message}
                            </div>
                        )}

                        <form onSubmit={handlePasswordUpdate} noValidate className="space-y-4">
                            {[
                                {
                                    key: 'currentPassword',
                                    visKey: 'current',
                                    label: 'Current Password',
                                    placeholder: 'Enter current password',
                                },
                                {
                                    key: 'newPassword',
                                    visKey: 'next',
                                    label: 'New Password',
                                    placeholder: 'Minimum 6 characters',
                                },
                                {
                                    key: 'confirmPassword',
                                    visKey: 'confirm',
                                    label: 'Confirm New Password',
                                    placeholder: 'Re-enter new password',
                                },
                            ].map((field) => (
                                <div key={field.key} className="space-y-1.5">
                                    <label className={`${isCustomerAdmin ? 'text-xs sm:text-[11px]' : 'text-[11px]'} font-black uppercase tracking-widest text-slate-400 block`}>
                                        {field.label}
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPwFields[field.visKey] ? 'text' : 'password'}
                                            value={passwordForm[field.key]}
                                            onChange={(e) => {
                                                setPasswordForm({ ...passwordForm, [field.key]: e.target.value });
                                                setPasswordErrors((prev) => ({ ...prev, [field.key]: undefined }));
                                            }}
                                            placeholder={field.placeholder}
                                            className="w-full min-h-[44px] bg-[#111318] border border-[#2D333B] rounded-xl pl-4 pr-11 py-2.5 text-sm text-white outline-none focus:border-[#8B5CF6]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowPwFields((prev) => ({
                                                    ...prev,
                                                    [field.visKey]: !prev[field.visKey],
                                                }))
                                            }
                                            aria-label={`Toggle ${field.label} visibility`}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-slate-400 hover:text-white"
                                        >
                                            {showPwFields[field.visKey] ? <EyeOff size={15} /> : <Eye size={15} />}
                                        </button>
                                    </div>
                                    {passwordErrors[field.key] && (
                                        <p className="text-xs text-rose-400 font-medium">{passwordErrors[field.key]}</p>
                                    )}
                                </div>
                            ))}

                            <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowPasswordModal(false)}
                                    className={`w-full sm:flex-1 ${isCustomerAdmin ? 'min-h-[44px] sm:min-h-[42px]' : 'min-h-[42px]'} rounded-xl border border-[#2D333B] text-xs font-bold uppercase tracking-wider text-slate-300 hover:bg-[#111318]`}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className={`w-full sm:flex-1 ${isCustomerAdmin ? 'min-h-[44px] sm:min-h-[42px]' : 'min-h-[42px]'} rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-black uppercase tracking-wider`}
                                >
                                    Simulate Update
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default Settings;
