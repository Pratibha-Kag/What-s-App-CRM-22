import React, { useEffect, useRef } from 'react'
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import useAppStore, { getRolePath, normalizeRoleKey } from '../../store/useStore'
import { canAccessRoute } from '../../lib/crmUtils'
import { toast } from '../ui/Toast'

const ALLOWED_ACTIVE_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT']);

const hasStoredDemoUser = () => {
    try {
        const raw = localStorage.getItem('user')
        if (!raw) return false
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || !parsed.role) return false
        return ALLOWED_ACTIVE_ROLES.has(normalizeRoleKey(parsed.role))
    } catch {
        return false
    }
}

/**
 * Frontend-only RBAC route guard.
 * Enforces active 3-role session, prevents URL role switching, and enforces per-module permissions.
 */
const RoleRouteGuard = () => {
    const { isAuthenticated, role } = useAppStore()
    const { rolePath } = useParams()
    const location = useLocation()
    const lastBlockedPathRef = useRef('')

    const sessionActive = isAuthenticated && hasStoredDemoUser()
    const expectedRolePath = getRolePath(role)
    const isUnsupportedRole = !ALLOWED_ACTIVE_ROLES.has(normalizeRoleKey(role))
    const isRoleMismatch = sessionActive && rolePath && rolePath !== expectedRolePath
    const isModuleForbidden = sessionActive && !isRoleMismatch && !canAccessRoute(role, location.pathname)

    useEffect(() => {
        if ((isRoleMismatch || isModuleForbidden) && lastBlockedPathRef.current !== location.pathname) {
            lastBlockedPathRef.current = location.pathname
            toast.warning(
                isModuleForbidden
                    ? `Permission denied: "${role}" cannot access "${location.pathname}".`
                    : `Access restricted for "/${rolePath}". Redirected to your active workspace.`
            )
        }
    }, [isRoleMismatch, isModuleForbidden, location.pathname, rolePath, role])

    if (!sessionActive || isUnsupportedRole) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />
    }

    if (isRoleMismatch || isModuleForbidden) {
        return <Navigate to={`/${expectedRolePath}/dashboard`} replace />
    }

    return <Outlet />
}

export default RoleRouteGuard
