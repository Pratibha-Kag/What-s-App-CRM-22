import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Download, Calendar as CalendarIcon, TrendingUp, Users, MessageSquare, Target, Loader2, AlertCircle } from 'lucide-react';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import useWhatsAppStore from '../store/useWhatsAppStore';
import { resolveScopedCustomerId, exportRowsToCsv } from '../lib/crmUtils';
import { apiRequest, isApiAuthEnabled } from '../services/api';

const Reports = () => {
    const { role, user, selectedAccount, leads = [], users = [] } = useAppStore();
    const { conversations = [], messagesStore = {} } = useWhatsAppStore();
    const todayStr = new Date().toISOString().split('T')[0];
    const [selectedDate, setSelectedDate] = useState('');
    const [apiAgentRows, setApiAgentRows] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isError, setIsError] = useState(false);

    const normalizedRole = normalizeRoleKey(role);
    const isSuperAdmin = normalizedRole === 'SUPER_ADMIN';
    const isAgent = ['AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'].includes(normalizedRole);
    const canView = ['SUPER_ADMIN', 'ADMIN', 'CUSTOMER_ADMIN', 'AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'].includes(normalizedRole);
    const scopedTenantId = resolveScopedCustomerId(role, selectedAccount, 'All', user);

    useEffect(() => {
        if (!isApiAuthEnabled() || !canView || isAgent) return;
        let cancelled = false;
        setIsLoading(true);
        setIsError(false);
        const query = scopedTenantId && scopedTenantId !== 'All' && scopedTenantId !== '__unassigned__'
            ? `?customerId=${encodeURIComponent(scopedTenantId)}`
            : '';
        apiRequest(`/reports/agents${query}`)
            .then((res) => {
                if (!cancelled) {
                    setApiAgentRows(Array.isArray(res?.data) ? res.data : []);
                    setIsLoading(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setIsError(true);
                    setIsLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [canView, isAgent, scopedTenantId]);

    // Live calculation from backend agent reports (or agent's own scoped records)
    const reportData = useMemo(() => {
        if (!canView || scopedTenantId === '__unassigned__') return [];

        if (isApiAuthEnabled() && !isAgent && Array.isArray(apiAgentRows)) {
            return apiAgentRows.map((row) => ({
                agentId: row.agentId,
                agentName: row.name || row.email,
                role: 'AGENT',
                assignedLeads: row.assignedLeads ?? 0,
                replyCount: row.messagesSent ?? 0,
                followupsCompleted: row.assignedConversations ?? 0,
                conversions: leads.filter((l) => l.assigned_to === row.agentId && l.stage === 'Converted').length,
            }));
        }

        const visibleAgents = (users || []).filter((u) => {
            if (normalizeRoleKey(u.role) !== 'AGENT') return false;
            if (!isSuperAdmin && scopedTenantId !== 'All' && u.customerId !== scopedTenantId) return false;
            if (isAgent && u.id !== user?.id) return false;
            return true;
        });

        return visibleAgents.map((agent) => {
            const agentLeads = leads.filter((l) => {
                if (scopedTenantId !== 'All' && l.customerId !== scopedTenantId) return false;
                if (l.assigned_to !== agent.id) return false;
                if (selectedDate && l.created_at && !l.created_at.startsWith(selectedDate)) return false;
                return true;
            });
            const agentConvs = conversations.filter((c) => {
                if (scopedTenantId !== 'All' && c.customerId !== scopedTenantId) return false;
                return c.assigned_to === agent.id;
            });
            let replyCount = 0;
            agentConvs.forEach((conv) => {
                const msgs = messagesStore[conv.id] || [];
                replyCount += msgs.filter((m) => {
                    if (m.sender_type !== 'Agent') return false;
                    if (selectedDate && m.created_at && !m.created_at.startsWith(selectedDate)) return false;
                    return true;
                }).length;
            });

            return {
                agentId: agent.id,
                agentName: agent.name,
                role: agent.role || 'AGENT',
                assignedLeads: agentLeads.length,
                replyCount,
                followupsCompleted: agentLeads.filter((l) => l.stage === 'Follow-up' || l.stage === 'Qualified' || Boolean(l.next_followup_date)).length,
                conversions: agentLeads.filter((l) => l.stage === 'Converted').length,
            };
        });
    }, [canView, scopedTenantId, users, leads, conversations, messagesStore, selectedDate, isSuperAdmin, isAgent, user?.id, apiAgentRows]);

    const exportToCSV = () => {
        if (isAgent || !reportData || reportData.length === 0) return;
        exportRowsToCsv(
            ['Agent Name', 'Role', 'Assigned Leads', 'Messages Sent', 'Follow-ups Completed', 'Conversions'],
            reportData.map((r) => [r.agentName, r.role, r.assignedLeads, r.replyCount, r.followupsCompleted, r.conversions]),
            `Daily_Activity_Report_${selectedDate || todayStr}.csv`
        );
    };

    // Calculate Totals
    const totals = useMemo(() => {
        if (!reportData) return { leads: 0, messages: 0, followups: 0, conversions: 0 };
        return reportData.reduce((acc, curr) => ({
            leads: acc.leads + curr.assignedLeads,
            messages: acc.messages + curr.replyCount,
            followups: acc.followups + curr.followupsCompleted,
            conversions: acc.conversions + curr.conversions
        }), { leads: 0, messages: 0, followups: 0, conversions: 0 });
    }, [reportData]);

    if (!canView) {
        return (
            <div className="flex-1 p-8 flex items-center justify-center bg-transparent min-h-screen">
                <div className="text-center p-8 glass-card rounded-3xl max-w-md w-full">
                    <div className="w-16 h-16 bg-rose-500/12 border border-rose-500/25 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                        <AlertCircle size={32} />
                    </div>
                    <h2 className="text-xl font-black text-[#182B36] tracking-tight mb-2">Access Denied</h2>
                    <p className="text-sm font-medium text-[#486581] mb-6">You do not have the required permissions to view system reports.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 w-full min-w-0 overflow-x-hidden p-3 sm:p-6 md:p-8 bg-transparent min-h-screen">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-3 sm:gap-4 mb-5 sm:mb-8">
                <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-black text-[#182B36] tracking-tight mb-1">Performance Reports</h1>
                    <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider sm:tracking-widest text-[#486581] leading-relaxed">
                        {isAgent
                            ? `My Personal Performance • ${selectedAccount?.companyName || 'Workspace'}`
                            : isSuperAdmin
                                ? 'Platform Agent Activity & Live Metrics'
                                : `${selectedAccount?.companyName || 'Workspace'} • Live Agent Activity`}
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto min-w-0">
                    <div className="relative w-full sm:w-48 min-w-0">
                        <CalendarIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#486581] pointer-events-none" />
                        <input
                            type="date"
                            aria-label="Filter report by date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            max={todayStr}
                            className="block w-full max-w-full min-w-0 min-h-[44px] sm:min-h-[40px] pl-10 pr-3 py-2 glass-input rounded-xl text-sm font-bold text-[#182B36] focus:outline-none transition-all cursor-pointer"
                        />
                    </div>
                    {selectedDate && (
                        <button
                            type="button"
                            onClick={() => setSelectedDate('')}
                            className="w-full sm:w-auto min-h-[40px] px-3 py-2 glass-btn-secondary rounded-xl text-xs font-bold text-[#182B36] shrink-0"
                        >
                            All Dates
                        </button>
                    )}
                    {!isAgent && (
                        <button
                            type="button"
                            onClick={exportToCSV}
                            disabled={!reportData || reportData.length === 0}
                            className="w-full sm:w-auto min-h-[40px] justify-center px-5 py-2 glass-btn-primary text-white rounded-xl text-xs sm:text-sm font-black uppercase tracking-widest transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                        >
                            <Download size={16} /> Export CSV
                        </button>
                    )}
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-5 sm:mb-8">
                {[
                    { label: "Assigned Leads", value: totals.leads, icon: <Users size={18} className="sm:w-5 sm:h-5" />, color: "text-[#0085F5]", bg: "bg-[#0085F5]/12", border: "border-[#0085F5]/25" },
                    { label: "Messages Sent", value: totals.messages, icon: <MessageSquare size={18} className="sm:w-5 sm:h-5" />, color: "text-indigo-600", bg: "bg-indigo-500/12", border: "border-indigo-500/25" },
                    { label: "Follow-ups Done", value: totals.followups, icon: <TrendingUp size={18} className="sm:w-5 sm:h-5" />, color: "text-emerald-600", bg: "bg-emerald-500/12", border: "border-emerald-500/25" },
                    { label: "Conversions", value: totals.conversions, icon: <Target size={18} className="sm:w-5 sm:h-5" />, color: "text-purple-600", bg: "bg-purple-500/12", border: "border-purple-500/25" }
                ].map((stat, i) => (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                        key={i}
                        className="glass-card p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl relative overflow-hidden group min-w-0"
                    >
                        <div className="flex justify-between items-center gap-2 mb-2 sm:mb-3 relative z-10">
                            <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl ${stat.bg} ${stat.color} border ${stat.border} flex items-center justify-center shadow-sm shrink-0`}>
                                {stat.icon}
                            </div>
                            <h3 className="text-2xl sm:text-3xl font-black text-[#182B36] tracking-tighter leading-none">{isLoading ? '-' : stat.value}</h3>
                        </div>
                        <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider sm:tracking-widest text-[#486581] relative z-10 leading-snug">{stat.label}</p>

                        {/* Decorative Background Glow */}
                        <div className={`absolute -right-8 -bottom-8 w-32 h-32 ${stat.bg} rounded-full blur-3xl opacity-50 group-hover:opacity-100 transition-opacity duration-500`} />
                    </motion.div>
                ))}
            </div>

            {/* Main Report Table */}
            <motion.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                className="glass-card rounded-2xl sm:rounded-3xl overflow-hidden"
            >
                <div className="p-4 sm:p-6 border-b border-white/60 flex justify-between items-center bg-white/25 backdrop-blur-md">
                    <h2 className="text-sm font-black uppercase tracking-widest text-[#182B36]">Agent Performance Board</h2>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse whitespace-nowrap min-w-[600px]">
                        <thead>
                            <tr className="bg-white/30 backdrop-blur-md border-b border-white/60">
                                <th className="p-4 text-[10px] font-black uppercase tracking-widest text-[#486581]">Agent Details</th>
                                <th className="p-4 text-[10px] font-black uppercase tracking-widest text-[#486581] text-center">Assigned Leads</th>
                                <th className="p-4 text-[10px] font-black uppercase tracking-widest text-[#486581] text-center">Messages Sent</th>
                                <th className="p-4 text-[10px] font-black uppercase tracking-widest text-[#486581] text-center">Follow-ups</th>
                                <th className="p-4 text-[10px] font-black uppercase tracking-widest text-[#486581] text-center">Conversions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-200/40">
                            {isLoading ? (
                                <tr>
                                    <td colSpan="5" className="p-12 text-center">
                                        <Loader2 className="animate-spin text-[#0085F5] mx-auto mb-4" size={32} />
                                        <p className="text-[10px] font-black uppercase tracking-widest text-[#486581]">Compiling Report Data...</p>
                                    </td>
                                </tr>
                            ) : isError ? (
                                <tr>
                                    <td colSpan="5" className="p-12 text-center text-rose-500">
                                        <AlertCircle className="mx-auto mb-4" size={32} />
                                        <p className="text-[10px] font-black uppercase tracking-widest">Failed to load reports.</p>
                                    </td>
                                </tr>
                            ) : reportData?.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-12 text-center text-[#486581]">
                                        <CalendarIcon className="mx-auto mb-4 opacity-50" size={32} />
                                        <p className="text-[10px] font-black uppercase tracking-widest">No activity recorded for this date.</p>
                                    </td>
                                </tr>
                            ) : (
                                reportData.map((agent) => (
                                    <tr key={agent.agentId} className="hover:bg-white/35 transition-colors group">
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-indigo-500/12 border border-indigo-500/20 text-indigo-600 flex items-center justify-center font-black text-sm">
                                                    {(agent.agentName || 'U').charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-[#182B36] group-hover:text-[#0085F5] transition-colors">{agent.agentName}</p>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-[#486581] mt-0.5">{agent.role.replace('_', ' ')}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0085F5]/12 text-[#0085F5] border border-[#0085F5]/20 font-bold text-xs">
                                                {agent.assignedLeads}
                                            </span>
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-500/12 text-indigo-600 border border-indigo-500/20 font-bold text-xs">
                                                {agent.replyCount}
                                            </span>
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-600 border border-emerald-500/20 font-bold text-xs">
                                                {agent.followupsCompleted}
                                            </span>
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-purple-500/12 text-purple-600 border border-purple-500/20 font-bold text-xs">
                                                {agent.conversions}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        </div>
    );
};

export default Reports;
