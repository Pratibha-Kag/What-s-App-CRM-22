import React from 'react';
import useAppStore, { normalizeRoleKey } from '../store/useStore';
import SuperAdminDashboard from './SuperAdminDashboard';
import CustomerAdminDashboard from './CustomerAdminDashboard';
import AgentDashboard from './AgentDashboard';

const SimpleDashboard = () => {
    const { role } = useAppStore();
    const roleKey = normalizeRoleKey(role);

    if (roleKey === 'SUPER_ADMIN') {
        return <SuperAdminDashboard />;
    }

    if (roleKey === 'ADMIN' || roleKey === 'CUSTOMER_ADMIN') {
        return <CustomerAdminDashboard />;
    }

    // Role is AGENT (consolidated from Customer Support and Counselor)
    return <AgentDashboard />;
};

export default SimpleDashboard;
