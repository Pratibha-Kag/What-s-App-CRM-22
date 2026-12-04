import React from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import useAppStore, { normalizeRoleKey } from '../../store/useStore'
import { cn } from '../../lib/utils'
import { Outlet } from 'react-router-dom'
import '../../styles/glassmorphismLanding.css'
import '../../styles/glassmorphismAdmin.css'

const PageLayout = () => {
    const { sidebarCollapsed, mobileMenuOpen, role } = useAppStore()
    const normalizedRole = normalizeRoleKey(role)
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN'
    const isAdminView = ['ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT', 'MANAGER', 'COUNSELOR', 'TEAM_LEADER'].includes(normalizedRole)
    const isGlassView = isSuperAdmin || isAdminView

    return (
        <div className={cn(
            "flex h-[100dvh] w-full overflow-hidden pt-safe pb-safe relative transition-colors",
            isSuperAdmin
                ? "super-admin-glass-root glassmorphism-admin-root glassmorphism-admin-bg text-[#182B36] selection:bg-[#0085F5]/20"
                : "glassmorphism-admin-root glassmorphism-admin-bg text-[#182B36] selection:bg-[#0085F5]/20"
        )}>
            <Sidebar />

            <div
                className={cn(
                    "flex-1 flex flex-col min-w-0 w-full lg:w-auto transition-all duration-300",
                    sidebarCollapsed ? "lg:ml-20" : "lg:ml-60 xl:ml-64 2xl:ml-72"
                )}
            >
                <Topbar />

                <main
                    className={cn(
                        "flex-1 min-w-0 h-full overflow-x-hidden relative",
                        mobileMenuOpen ? "overflow-hidden lg:overflow-y-auto" : "overflow-y-auto"
                    )}
                >
                    <Outlet />
                </main>
            </div>
        </div>
    )
}

export default PageLayout
