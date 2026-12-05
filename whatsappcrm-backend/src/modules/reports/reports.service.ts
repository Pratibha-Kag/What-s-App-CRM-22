import type { PrismaClient } from '@prisma/client';
import { buildCsv } from '../../common/utils/csv';
import { getPrismaClient } from '../../config/database';

export class ReportsService {
  constructor(private readonly getPrisma: () => PrismaClient = getPrismaClient) {}

  async getDailySummary(customerId: string | null) {
    const prisma = this.getPrisma();
    const tenantWhere = customerId ? { customerId } : {};

    const [totalLeads, convertedLeads, totalMessages, activeConversations] = await Promise.all([
      prisma.lead.count({ where: { ...tenantWhere, deletedAt: null } }),
      prisma.lead.count({ where: { ...tenantWhere, stage: 'Converted', deletedAt: null } }),
      prisma.message.count({ where: tenantWhere }),
      prisma.conversation.count({ where: tenantWhere }),
    ]);

    return {
      totalLeads,
      convertedLeads,
      conversionRate: totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(2)) : 0,
      totalMessages,
      activeConversations,
    };
  }

  async getAgentReports(customerId: string | null) {
    const prisma = this.getPrisma();
    const agents = await prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(customerId ? { customerId } : {}),
        role: { code: { in: ['AGENT', 'CUSTOMER_SUPPORT', 'SUPPORT'] } },
      },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        _count: {
          select: {
            assignedLeads: true,
            assignedConversations: true,
            sentMessages: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return agents.map((a) => ({
      agentId: a.id,
      name: a.name,
      email: a.email,
      status: a.status,
      assignedLeads: a._count.assignedLeads,
      assignedConversations: a._count.assignedConversations,
      messagesSent: a._count.sentMessages,
    }));
  }

  async exportAgentReportsCsv(customerId: string | null): Promise<string> {
    const rows = await this.getAgentReports(customerId);
    return buildCsv(
      ['AgentID', 'Name', 'Email', 'Status', 'AssignedLeads', 'AssignedConversations', 'MessagesSent'],
      rows.map((r) => [
        r.agentId,
        r.name,
        r.email,
        r.status,
        r.assignedLeads,
        r.assignedConversations,
        r.messagesSent,
      ])
    );
  }
}
