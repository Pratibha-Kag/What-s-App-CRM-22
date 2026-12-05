import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    ShieldCheck,
    Mail,
    Lock,
    ArrowRight,
    ArrowLeft,
    UserCircle,
    Building2,
    Users,
    Headphones,
    Loader2,
    Settings,
    Eye,
    EyeOff,
} from 'lucide-react'
import { useNavigate, Link } from 'react-router-dom'
import { mockCustomerAccounts, mockDemoCredentials, mockUsers } from '../../mock/mockData'
import api, { isApiAuthEnabled, setAccessToken } from '../../services/api'
import useAppStore, { PLATFORM_ACCOUNT, ROLE_MAP, getRolePath } from '../../store/useStore'
import { toast } from '../../components/ui/Toast'
import { DEFAULT_BRANDING, getContrastTextColor, isValidHexColor } from '../../lib/brandingUtils'
import '../../styles/glassmorphismLanding.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const demoAccounts = [
    {
        role: 'Super Admin',
        roleKey: 'SUPER_ADMIN',
        email: 'superadmin@example.com',
        icon: ShieldCheck,
        color: 'text-rose-500',
        bg: 'bg-rose-50/80 border-rose-100',
        hoverColor: 'hover:border-rose-400 hover:bg-rose-50/40',
    },
    {
        role: 'Customer Admin',
        roleKey: 'ADMIN',
        email: 'admin@example.com',
        icon: Settings,
        color: 'text-[#0085F5]',
        bg: 'bg-sky-50/80 border-sky-100',
        hoverColor: 'hover:border-sky-400 hover:bg-sky-50/40',
    },
    {
        role: 'Agent',
        roleKey: 'AGENT',
        email: 'agent@example.com',
        icon: Headphones,
        color: 'text-emerald-500',
        bg: 'bg-emerald-50/80 border-emerald-100',
        hoverColor: 'hover:border-emerald-400 hover:bg-emerald-50/40',
    },
]

const LoginPage = () => {
    const { login, branding, customers, users } = useAppStore()
    const navigate = useNavigate()

    const activeBranding = { ...DEFAULT_BRANDING, ...(branding || {}) }
    const brandPrimary = isValidHexColor(activeBranding.primaryColor)
        ? activeBranding.primaryColor
        : DEFAULT_BRANDING.primaryColor
    const brandAccent = isValidHexColor(activeBranding.accentColor)
        ? activeBranding.accentColor
        : DEFAULT_BRANDING.accentColor
    const isCustomPrimary = brandPrimary.toUpperCase() !== DEFAULT_BRANDING.primaryColor.toUpperCase()
    const isCustomAccent = brandAccent.toUpperCase() !== DEFAULT_BRANDING.accentColor.toUpperCase()
    const brandPrimaryFg = getContrastTextColor(brandPrimary)

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [fieldErrors, setFieldErrors] = useState({})
    const [feedback, setFeedback] = useState(null)

    const customerList = customers && customers.length > 0 ? customers : mockCustomerAccounts

    const resolveAccountForUser = (accountId, roleKey) => {
        if (roleKey === 'SUPER_ADMIN' || accountId === 'platform') {
            return PLATFORM_ACCOUNT
        }
        return (
            customerList.find((acc) => acc.id === accountId) ||
            customerList[0] ||
            PLATFORM_ACCOUNT
        )
    }

    const completeLoginSession = (roleKey, existingProfile, matchedCred, fallbackEmail, fallbackName) => {
        const assignedAccount = resolveAccountForUser(matchedCred?.accountId, roleKey)
        const sessionUser = {
            id: existingProfile?.id || matchedCred?.userId || `usr-${roleKey.toLowerCase()}`,
            name: existingProfile?.name || matchedCred?.name || fallbackName || 'Demo User',
            email: matchedCred?.email || existingProfile?.email || fallbackEmail,
            role: roleKey,
            status: 'Active',
            country: assignedAccount?.country || existingProfile?.country || 'Global',
            accountId: assignedAccount.id,
            companyName: assignedAccount.companyName,
        }

        const frontendRole = ROLE_MAP[roleKey] || roleKey
        const targetPath = `/${getRolePath(roleKey)}/dashboard`

        setFeedback({
            type: 'success',
            message: `Signed in as ${sessionUser.name} (${frontendRole}). Redirecting...`,
        })
        toast.success(`Welcome, ${sessionUser.name}`)

        login(roleKey, sessionUser, assignedAccount)
        navigate(targetPath, { replace: true })
    }

    const validateForm = () => {
        const errors = {}
        const trimmedEmail = email.trim()

        if (!trimmedEmail) {
            errors.email = 'Email address is required.'
        } else if (!EMAIL_REGEX.test(trimmedEmail)) {
            errors.email = 'Please enter a valid email address.'
        }

        if (!password) {
            errors.password = 'Password is required.'
        } else if (password.length < 6) {
            errors.password = 'Password must be at least 6 characters.'
        }

        setFieldErrors(errors)
        return Object.keys(errors).length === 0
    }

    const performApiLogin = async (loginEmail, loginPassword) => {
        const response = await api.post('/auth/login', {
            email: loginEmail,
            password: loginPassword,
        })
        const { accessToken, user: backendUser } = response?.data || {}
        if (!accessToken || !backendUser) {
            throw new Error('Invalid login response from server')
        }

        setAccessToken(accessToken)
        const roleKey = backendUser.role
        const assignedAccount =
            roleKey === 'SUPER_ADMIN' || !backendUser.customer
                ? PLATFORM_ACCOUNT
                : {
                      id: backendUser.customer.id,
                      companyName: backendUser.customer.companyName,
                      planTier: backendUser.customer.planTier,
                      status: backendUser.customer.status,
                      country: backendUser.country || 'Global',
                  }

        const sessionUser = {
            id: backendUser.id,
            name: backendUser.name,
            email: backendUser.email,
            role: roleKey,
            status: backendUser.status || 'Active',
            country: backendUser.country || assignedAccount.country || 'Global',
            accountId: assignedAccount.id,
            companyName: assignedAccount.companyName,
        }

        const frontendRole = ROLE_MAP[roleKey] || roleKey
        const targetPath = `/${getRolePath(roleKey)}/dashboard`

        setFeedback({
            type: 'success',
            message: `Signed in as ${sessionUser.name} (${frontendRole}). Redirecting...`,
        })
        toast.success(`Welcome, ${sessionUser.name}`)

        login(roleKey, sessionUser, assignedAccount)
        navigate(targetPath, { replace: true })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setFeedback(null)

        if (!validateForm()) {
            setFeedback({
                type: 'error',
                message: 'Please fix the highlighted fields before continuing.',
            })
            return
        }

        setIsLoading(true)
        try {
            const normalizedEmail = email.trim().toLowerCase()

            if (isApiAuthEnabled()) {
                await performApiLogin(normalizedEmail, password)
                return
            }

            // Simulated frontend authentication delay (fallback when VITE_USE_API_AUTH !== 'true')
            await new Promise((resolve) => setTimeout(resolve, 350))

            const matchedCred = mockDemoCredentials.find(
                (cred) => cred.email.toLowerCase() === normalizedEmail
            )

            if (!matchedCred || matchedCred.password !== password) {
                const msg = 'Invalid email or password. Please check your credentials.'
                setFeedback({ type: 'error', message: msg })
                toast.error(msg)
                return
            }

            const userPool = users && users.length > 0 ? users : mockUsers
            const existingProfile = userPool.find(
                (u) => u.email.toLowerCase() === normalizedEmail
            )

            if (existingProfile && existingProfile.status !== 'Active') {
                const msg = 'This demo account is currently inactive.'
                setFeedback({ type: 'error', message: msg })
                toast.error(msg)
                return
            }

            completeLoginSession(
                matchedCred.role,
                existingProfile,
                matchedCred,
                normalizedEmail,
                matchedCred.name
            )
        } catch (err) {
            const msg = err?.message || 'Login failed. Please check your credentials.'
            setFeedback({ type: 'error', message: msg })
            toast.error(msg)
        } finally {
            setIsLoading(false)
        }
    }

    const handleDemoLogin = async (demoAccount) => {
        setFieldErrors({})
        setFeedback(null)

        if (isApiAuthEnabled() && import.meta.env.DEV) {
            const apiDemoCredentials = {
                SUPER_ADMIN: { email: 'superadmin@whatsappcrm.local', password: 'ChangeMe@12345' },
                ADMIN: { email: 'admin@whatsappcrm.local', password: 'ChangeMe@12345' },
                AGENT: { email: 'agent@whatsappcrm.local', password: 'ChangeMe@12345' },
            }
            const targetCred = apiDemoCredentials[demoAccount.roleKey] || apiDemoCredentials.SUPER_ADMIN
            setEmail(targetCred.email)
            setPassword(targetCred.password)
            setIsLoading(true)
            try {
                await performApiLogin(targetCred.email, targetCred.password)
                return
            } catch (err) {
                const msg = err?.message || 'Login failed. Please check backend server.'
                setFeedback({ type: 'error', message: msg })
                toast.error(msg)
                return
            } finally {
                setIsLoading(false)
            }
        }

        const normalizedEmail = demoAccount.email.toLowerCase()
        const matchedCred = mockDemoCredentials.find(
            (cred) => cred.email.toLowerCase() === normalizedEmail
        )
        const existingProfile = mockUsers.find(
            (u) => u.email.toLowerCase() === normalizedEmail
        )

        setEmail(demoAccount.email)
        setPassword(matchedCred?.password || 'Demo@123')
        setIsLoading(true)

        try {
            await new Promise((resolve) => setTimeout(resolve, 250))
            const roleKey = matchedCred?.role || existingProfile?.role || demoAccount.roleKey
            completeLoginSession(
                roleKey,
                existingProfile,
                matchedCred,
                demoAccount.email,
                demoAccount.role
            )
        } catch {
            const msg = 'Demo login failed. Please try again.'
            setFeedback({ type: 'error', message: msg })
            toast.error(msg)
        } finally {
            setIsLoading(false)
        }
    }

    const subtitleText =
        activeBranding.companyName && activeBranding.companyName !== activeBranding.appName
            ? activeBranding.companyName
            : 'Business Automation Platform'

    return (
        <div className="glassmorphism-landing-root glassmorphism-page-bg login-page-root min-h-[100dvh] lg:h-screen flex flex-col lg:flex-row items-center justify-center p-4 sm:p-6 relative overflow-x-hidden overflow-y-auto lg:overflow-hidden text-[#182B36] font-sans selection:bg-[#0085F5]/20">
            <div className="w-full max-w-md lg:max-w-5xl mx-auto flex flex-col lg:block relative z-10">
                <Link
                    to="/"
                    aria-label="Back to landing page"
                    className="self-start mb-3 lg:mb-0 lg:fixed lg:top-6 lg:left-6 z-20 inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl bg-white/75 hover:bg-white border border-white/90 text-[#182B36] hover:text-[#0085F5] text-xs font-bold backdrop-blur-md shadow-sm transition-all"
                >
                    <ArrowLeft size={16} />
                    <span className="hidden sm:inline">Back to Home</span>
                </Link>
                <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr,400px] gap-0 lg:gap-16 items-center">
                    {/* Left Side: Branding */}
                    <div className="hidden lg:block space-y-8">
                        <div className="space-y-6">
                        <div className="flex items-center gap-3">
                            {activeBranding.logoDataUrl && (
                                <img
                                    src={activeBranding.logoDataUrl}
                                    alt={`${activeBranding.appName} logo`}
                                    className="h-11 w-11 rounded-xl object-contain bg-white/70 border border-white/90 p-1 shrink-0 shadow-sm"
                                />
                            )}
                            <div className="flex flex-col items-start gap-1">
                                <div className="flex flex-col">
                                    <span className="text-2xl lg:text-3xl font-black text-[#182B36] uppercase tracking-tight leading-none">
                                        {activeBranding.appName || 'WhatsApp CRM'}
                                    </span>
                                    <span
                                        className="text-xs lg:text-sm font-bold text-[#0085F5] uppercase tracking-widest mt-2"
                                        style={isCustomAccent ? { color: brandAccent } : undefined}
                                    >
                                        {subtitleText}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <h1 className="login-heading text-4xl lg:text-5xl font-black text-[#182B36] leading-tight uppercase tracking-tight">
                            Identity
                            <span className="login-gateway-badge">
                                Gateway
                            </span>
                        </h1>
                        <p className="text-[#486581] text-lg font-medium leading-relaxed max-w-md">
                            Access the global multi-channel communication cluster. Integrated intelligence for modern lead orchestration.
                        </p>
                    </div>
                </div>

                {/* Right Side: Login Form */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="glass-card rounded-[2rem] p-5 md:p-6 shadow-[0_10px_30px_rgba(35,115,185,0.08)] border border-white/80 flex flex-col gap-4 md:gap-5 relative z-10 w-full"
                >
                    <div className="text-center md:text-left flex flex-col gap-1.5 md:gap-1">
                        {/* Mobile Logo & Brand (visible only on mobile/tablet) */}
                        <div className="flex flex-col items-center gap-1 lg:hidden mb-3">
                            {activeBranding.logoDataUrl && (
                                <img
                                    src={activeBranding.logoDataUrl}
                                    alt={`${activeBranding.appName} logo`}
                                    className="h-10 w-10 rounded-xl object-contain bg-white/70 border border-white/90 p-1 mb-1 shadow-sm"
                                />
                            )}
                            <div className="text-center">
                                <h1 className="text-lg font-black text-[#182B36] uppercase tracking-tight leading-none">
                                    {activeBranding.appName || 'WhatsApp CRM'}
                                </h1>
                                <p
                                    className="text-[11px] font-bold text-[#0085F5] uppercase tracking-wider mt-1.5"
                                    style={isCustomAccent ? { color: brandAccent } : undefined}
                                >
                                    {subtitleText}
                                </p>
                            </div>
                        </div>

                        <h2 className="login-card-title text-lg md:text-xl font-black text-[#182B36] uppercase tracking-tight">
                            Establish Session
                        </h2>
                        <p className="login-card-subtitle text-[11px] md:text-[9px] font-bold md:font-black text-[#486581] md:text-[#627D98] uppercase tracking-wider md:tracking-widest">
                            Enter credentials to initialize access
                        </p>
                    </div>

                    <AnimatePresence mode="wait">
                        {feedback && (
                            <motion.div
                                key={feedback.type + feedback.message}
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                role="alert"
                                className={`p-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center border ${
                                    feedback.type === 'success'
                                        ? 'bg-[#EAF8F1] border-[#10B981]/40 text-[#059669]'
                                        : 'bg-[#FEF2F2] border-[#EF4444]/40 text-[#DC2626]'
                                }`}
                            >
                                {feedback.message}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 md:gap-5">
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="login-email"
                                    className="login-field-label text-[11px] md:text-[8px] font-black text-[#486581] md:text-[#627D98] uppercase tracking-[0.14em] md:tracking-[0.2em] px-1 md:px-2 text-left"
                                >
                                    Access Credentials
                                </label>
                                <div className="relative group">
                                    <Mail
                                        className="login-input-icon absolute left-3.5 md:left-4 top-1/2 -translate-y-1/2 text-[#0085F5] pointer-events-none transition-colors"
                                        size={16}
                                    />
                                    <input
                                        id="login-email"
                                        type="email"
                                        autoComplete="email"
                                        inputMode="email"
                                        value={email}
                                        disabled={isLoading}
                                        onChange={(e) => {
                                            setEmail(e.target.value)
                                            setFieldErrors((prev) => ({ ...prev, email: undefined }))
                                            if (feedback?.type === 'error') setFeedback(null)
                                        }}
                                        className={`glass-input login-input w-full min-h-[44px] bg-white/90 border border-slate-200/90 rounded-xl py-3 pl-11 md:pl-12 pr-4 text-xs font-black text-[#182B36] tracking-wider md:tracking-widest focus:ring-2 focus:ring-[#0085F5]/30 focus:border-[#0085F5] outline-none transition-all placeholder:text-[#486581] placeholder:font-bold placeholder:opacity-85 disabled:opacity-50 ${
                                            fieldErrors.email ? 'border-red-400 ring-2 ring-red-400/20' : ''
                                        }`}
                                        placeholder="IDENTITY ADDRESS"
                                        required
                                    />
                                </div>
                                {fieldErrors.email && (
                                    <p className="text-xs md:text-[11px] text-red-500 px-1 md:px-2 font-medium text-left">{fieldErrors.email}</p>
                                )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <div className="relative group">
                                    <Lock
                                        className="login-input-icon absolute left-3.5 md:left-4 top-1/2 -translate-y-1/2 text-[#0085F5] pointer-events-none transition-colors"
                                        size={16}
                                    />
                                    <input
                                        id="login-password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        value={password}
                                        disabled={isLoading}
                                        onChange={(e) => {
                                            setPassword(e.target.value)
                                            setFieldErrors((prev) => ({ ...prev, password: undefined }))
                                            if (feedback?.type === 'error') setFeedback(null)
                                        }}
                                        className={`glass-input login-input w-full min-h-[44px] bg-white/90 border border-slate-200/90 rounded-xl py-3 pl-11 md:pl-12 ${
                                            password ? 'pr-11' : 'pr-4'
                                        } text-xs font-black text-[#182B36] tracking-[0.35em] md:tracking-[0.5em] focus:ring-2 focus:ring-[#0085F5]/30 focus:border-[#0085F5] outline-none transition-all placeholder:text-[#486581] placeholder:font-bold placeholder:opacity-85 disabled:opacity-50 ${
                                            fieldErrors.password ? 'border-red-400 ring-2 ring-red-400/20' : ''
                                        }`}
                                        placeholder="••••••••"
                                        required
                                    />
                                    {password && (
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center text-[#486581] hover:text-[#0085F5] transition-colors"
                                        >
                                            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                        </button>
                                    )}
                                </div>
                                {fieldErrors.password && (
                                    <p className="text-xs md:text-[11px] text-red-500 px-1 md:px-2 font-medium text-left">{fieldErrors.password}</p>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            style={isCustomPrimary ? { backgroundColor: brandPrimary, color: brandPrimaryFg } : undefined}
                            className={`glass-button-primary w-full min-h-[44px] py-3 mt-1 md:mt-4 rounded-xl font-black text-xs md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] transition-all flex items-center justify-center gap-2 shadow-lg group disabled:opacity-50 disabled:cursor-not-allowed text-white active:scale-[0.98]`}
                        >
                            {isLoading ? (
                                <Loader2 className="animate-spin" size={16} />
                            ) : (
                                <>
                                    <span>Initialize Access</span>
                                    <ArrowRight
                                        className="group-hover:translate-x-1 transition-transform"
                                        size={16}
                                        strokeWidth={3}
                                    />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="flex flex-col gap-2.5 md:gap-2 pt-3 border-t border-white/70">
                        <h3 className="login-quick-demo-title text-[11px] md:text-[8px] font-black text-[#486581] md:text-[#627D98] uppercase tracking-[0.14em] md:tracking-[0.2em] text-center">
                            Quick Access Demo
                        </h3>
                        <div className="grid grid-cols-3 gap-2">
                            {demoAccounts.map((account) => (
                                <button
                                    key={account.roleKey}
                                    type="button"
                                    onClick={() => handleDemoLogin(account)}
                                    disabled={isLoading}
                                    className={`bg-white/65 hover:bg-white border border-white/90 hover:border-[#0085F5]/40 min-h-[64px] md:min-h-0 px-1.5 py-2.5 md:p-2 rounded-xl backdrop-blur-md flex flex-col items-center justify-center gap-1.5 md:gap-1 transition-all duration-300 group ${account.hoverColor} disabled:opacity-50 disabled:cursor-not-allowed shadow-sm`}
                                >
                                    <div
                                        className={`p-1.5 md:p-1 rounded-md ${account.bg} border border-white/80 group-hover:bg-white transition-colors ${account.color}`}
                                    >
                                        <account.icon size={15} className="md:w-[14px] md:h-[14px]" />
                                    </div>
                                    <span className="login-demo-role-label text-[10px] md:text-[7px] font-extrabold md:font-black text-[#182B36] uppercase tracking-wide md:tracking-widest text-center leading-tight">
                                        {account.role}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                </motion.div>
                </div>
            </div>
        </div>
    )
}

export default LoginPage
