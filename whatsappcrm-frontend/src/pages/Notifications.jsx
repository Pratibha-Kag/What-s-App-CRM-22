import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Search, CheckCheck, Check, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useAppStore, { getRolePath, normalizeRoleKey } from '../store/useStore';
import { isApiAuthEnabled } from '../services/api';
import { resolveScopedCustomerId } from '../lib/crmUtils';
import { toast } from '../components/ui/Toast';

const Notifications = () => {
    const navigate = useNavigate();
    const {
        role,
        user,
        selectedAccount,
        notifications = [],
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
    } = useAppStore();

    useEffect(() => {
        if (isApiAuthEnabled()) {
            fetchNotifications().catch(() => {});
        }
    }, [fetchNotifications]);

    const normalizedRole = normalizeRoleKey(role);
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN';
    const isAgent = ['AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'].includes(normalizedRole);
    const rolePath = getRolePath(role);
    const scopedTenantId = resolveScopedCustomerId(role, selectedAccount, 'All', user);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');

    const visibleNotifications = useMemo(() => {
        if (!isSuperAdmin && scopedTenantId === '__unassigned__') return [];
        const q = searchTerm.trim().toLowerCase();
        return notifications.filter((n) => {
            if (!isSuperAdmin && n.customerId !== scopedTenantId && n.customerId !== 'platform' && n.customerId !== null) return false;
            if (isAgent && n.userId && n.userId !== user?.id) return false;
            if (!isSuperAdmin && n.targetRole === 'SUPER_ADMIN') return false;
            if (isAgent && n.targetRole === 'ADMIN') return false;
            if (statusFilter === 'Unread' && n.read) return false;
            if (statusFilter === 'Read' && !n.read) return false;
            if (q) {
                return (
                    (n.title || '').toLowerCase().includes(q) ||
                    (n.message || '').toLowerCase().includes(q) ||
                    (n.type || '').toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [notifications, isSuperAdmin, isAgent, scopedTenantId, user?.id, searchTerm, statusFilter]);

    const unreadCount = visibleNotifications.filter((n) => !n.read).length;

    const handleMarkAllRead = () => {
        markAllNotificationsRead(isSuperAdmin ? null : scopedTenantId);
        toast.success('All workspace notifications marked as read.');
    };

    return (
        <div className="flex-1 p-4 sm:p-6 md:p-8 min-h-full pb-20 text-[#182B36]">
            <div className="max-w-[1200px] mx-auto glass-card rounded-3xl overflow-hidden shadow-lg">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-5 border-b border-sky-100/80 bg-white/40">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-[#0085F5]/12 text-[#0085F5] border border-[#0085F5]/20 flex items-center justify-center shrink-0">
                            <Bell size={20} />
                        </div>
                        <div>
                            <h1 className="text-lg font-extrabold text-[#182B36]">Notifications</h1>
                            <p className="text-xs font-semibold text-[#486581]">
                                {unreadCount} unread {unreadCount === 1 ? 'alert' : 'alerts'} in your active scope
                            </p>
                        </div>
                    </div>
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="glass-btn-secondary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-[#182B36]"
                        >
                            <CheckCheck size={14} /> Mark All Read
                        </button>
                    )}
                </div>

                {/* Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-sky-100/60 bg-white/25">
                    <div className="relative w-full sm:max-w-[320px]">
                        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#627D98]" />
                        <input
                            type="text"
                            placeholder="Search notifications..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full glass-input rounded-xl pl-10 pr-4 py-2 text-xs font-semibold text-[#182B36]"
                        />
                    </div>
                    <select
                        aria-label="Filter notification status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="glass-input rounded-xl px-3.5 py-2 text-xs font-bold text-[#182B36] cursor-pointer"
                    >
                        <option value="All">All ({visibleNotifications.length})</option>
                        <option value="Unread">Unread ({unreadCount})</option>
                        <option value="Read">Read</option>
                    </select>
                </div>

                {/* List */}
                <div className="divide-y divide-sky-100/60">
                    {visibleNotifications.length === 0 ? (
                        <div className="p-12 text-center text-sm font-semibold text-[#627D98]">
                            No notifications found in this workspace.
                        </div>
                    ) : (
                        visibleNotifications.map((notif) => (
                            <div
                                key={notif.id}
                                className={`px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                                    notif.read ? 'bg-white/20' : 'bg-[#0085F5]/5'
                                }`}
                            >
                                <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${
                                            notif.type === 'Alert' || notif.type === 'Warning'
                                                ? 'bg-amber-500/12 text-amber-700 border-amber-500/25'
                                                : notif.type === 'Success'
                                                ? 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25'
                                                : 'bg-[#0085F5]/12 text-[#0085F5] border-[#0085F5]/25'
                                        }`}>
                                            {notif.type}
                                        </span>
                                        <span className="text-sm font-bold text-[#182B36]">{notif.title}</span>
                                        {!notif.read && (
                                            <span className="h-2 w-2 rounded-full bg-[#0085F5]" title="Unread" />
                                        )}
                                    </div>
                                    <p className="text-xs font-medium text-[#486581]">{notif.message}</p>
                                    <p className="text-[11px] font-semibold text-[#627D98]">{notif.time}</p>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    {!notif.read && (
                                        <button
                                            type="button"
                                            onClick={() => markNotificationRead(notif.id)}
                                            className="glass-pill px-3 py-1.5 rounded-lg text-xs font-bold text-[#182B36] hover:bg-white inline-flex items-center gap-1"
                                        >
                                            <Check size={13} /> Read
                                        </button>
                                    )}
                                    {notif.route && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                markNotificationRead(notif.id);
                                                navigate(`/${rolePath}${notif.route}`);
                                            }}
                                            className="glass-btn-secondary px-3 py-1.5 rounded-lg text-xs font-bold text-[#0085F5] inline-flex items-center gap-1"
                                        >
                                            <span>View</span>
                                            <ArrowRight size={13} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default Notifications;
