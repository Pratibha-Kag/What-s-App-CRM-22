import crypto from 'node:crypto';
import type { Prisma, PrismaClient } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../common/errors/AppError';
import { buildPaginationMeta } from '../../common/utils/pagination';
import { getPrismaClient } from '../../config/database';
import { getEnv, type AppEnv } from '../../config/env';
import type {
  ListWalletTxQuery,
  RechargeIntentDto,
  UpdateWalletAutomationDto,
  WalletWebhookDto,
} from './wallet.dto';

export interface WalletActorContext {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
}

export class WalletService {
  constructor(
    private readonly getPrisma: () => PrismaClient = getPrismaClient,
    private readonly env: AppEnv = getEnv()
  ) {}

  async getWalletSummary(customerId: string) {
    const prisma = this.getPrisma();
    const [customer, pricing] = await Promise.all([
      prisma.customer.findFirst({
        where: { id: customerId, deletedAt: null },
        select: {
          id: true,
          companyName: true,
          walletBalance: true,
          reservedBalance: true,
          monthlySpend: true,
          autoRechargeEnabled: true,
          autoRechargeThreshold: true,
          autoRechargeAmount: true,
          monthlySpendCap: true,
          autoPauseOnZero: true,
        },
      }),
      prisma.messagePricing.findMany({
        orderBy: { category: 'asc' },
      }),
    ]);

    if (!customer) {
      throw new NotFoundError('Customer workspace not found');
    }

    const walletBalance = Number(customer.walletBalance);
    const reservedBalance = Number(customer.reservedBalance);
    const availableBalance = Number((walletBalance - reservedBalance).toFixed(4));

    return {
      customerId: customer.id,
      companyName: customer.companyName,
      walletBalance,
      reservedBalance,
      availableBalance,
      monthlySpend: Number(customer.monthlySpend),
      autoRechargeEnabled: customer.autoRechargeEnabled,
      autoRechargeThreshold: Number(customer.autoRechargeThreshold),
      autoRechargeAmount: Number(customer.autoRechargeAmount),
      monthlySpendCap: Number(customer.monthlySpendCap),
      autoPauseOnZero: customer.autoPauseOnZero,
      pricing: pricing.map((p) => ({
        category: p.category,
        unitPrice: Number(p.unitPrice),
        description: p.description,
      })),
    };
  }

  async listTransactions(customerId: string, query: ListWalletTxQuery) {
    const prisma = this.getPrisma();
    const where: Prisma.WalletTransactionWhereInput = {
      customerId,
      ...(query.type ? { type: query.type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            OR: [
              { gatewayReference: { contains: query.search, mode: 'insensitive' } },
              { invoiceNumber: { contains: query.search, mode: 'insensitive' } },
              { note: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      prisma.walletTransaction.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.walletTransaction.count({ where }),
    ]);

    return {
      items: items.map((tx) => ({
        ...tx,
        unitPrice: tx.unitPrice !== null ? Number(tx.unitPrice) : null,
        amount: Number(tx.amount),
        balanceAfter: Number(tx.balanceAfter),
      })),
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  async updateAutomationSettings(
    customerId: string,
    dto: UpdateWalletAutomationDto,
    actor: WalletActorContext
  ) {
    const prisma = this.getPrisma();
    const existing = await prisma.customer.findFirst({
      where: { id: customerId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundError('Customer workspace not found');
    }

    await prisma.$transaction(async (tx) => {
      await tx.customer.update({
        where: { id: customerId },
        data: {
          ...(dto.autoRechargeEnabled !== undefined
            ? { autoRechargeEnabled: dto.autoRechargeEnabled }
            : {}),
          ...(dto.autoRechargeThreshold !== undefined
            ? { autoRechargeThreshold: dto.autoRechargeThreshold.toFixed(4) }
            : {}),
          ...(dto.autoRechargeAmount !== undefined
            ? { autoRechargeAmount: dto.autoRechargeAmount.toFixed(4) }
            : {}),
          ...(dto.monthlySpendCap !== undefined
            ? { monthlySpendCap: dto.monthlySpendCap.toFixed(4) }
            : {}),
          ...(dto.autoPauseOnZero !== undefined ? { autoPauseOnZero: dto.autoPauseOnZero } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          customerId,
          actorUserId: actor.userId,
          action: 'WALLET_AUTOMATION_UPDATE',
          resourceType: 'Customer',
          resourceId: customerId,
          ipAddress: actor.ipAddress?.slice(0, 64),
          userAgent: actor.userAgent?.slice(0, 255),
          afterState: dto as Prisma.InputJsonValue,
        },
      });
    });

    return this.getWalletSummary(customerId);
  }

  async createRechargeIntent(customerId: string, dto: RechargeIntentDto) {
    const prisma = this.getPrisma();
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, deletedAt: null },
      select: { id: true, status: true },
    });
    if (!customer) {
      throw new NotFoundError('Customer workspace not found');
    }
    if (customer.status !== 'Active') {
      throw new ForbiddenError('Workspace is not active for wallet recharge');
    }

    return {
      gatewayReference: `rcg_${crypto.randomUUID()}`,
      customerId,
      amount: Number(dto.amount.toFixed(4)),
      currency: 'USD',
      paymentMethod: dto.paymentMethod,
      status: 'Pending',
    };
  }

  verifyWebhookSignature(rawPayload: string, signatureHeader: string | undefined): void {
    const secret = this.env.WALLET_WEBHOOK_SECRET;
    if (!secret) {
      if (this.env.NODE_ENV === 'production') {
        throw new ForbiddenError('WALLET_WEBHOOK_SECRET is not configured');
      }
      return;
    }

    if (!signatureHeader) {
      throw new UnauthorizedError('Missing webhook signature');
    }

    const expectedHex = crypto
      .createHmac('sha256', secret)
      .update(rawPayload)
      .digest('hex');

    const providedHex = signatureHeader.replace(/^sha256=/i, '').trim();
    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const providedBuf = Buffer.from(providedHex, 'utf8');

    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      throw new UnauthorizedError('Invalid webhook signature');
    }
  }

  async processWebhook(dto: WalletWebhookDto) {
    const prisma = this.getPrisma();
    const existingTx = await prisma.walletTransaction.findUnique({
      where: { gatewayReference: dto.gatewayReference },
    });

    if (existingTx) {
      return {
        idempotent: true,
        transaction: {
          ...existingTx,
          amount: Number(existingTx.amount),
          balanceAfter: Number(existingTx.balanceAfter),
        },
      };
    }

    if (dto.status === 'Failed') {
      const customer = await prisma.customer.findFirst({
        where: { id: dto.customerId, deletedAt: null },
        select: { id: true, walletBalance: true },
      });
      if (!customer) {
        throw new NotFoundError('Customer workspace not found');
      }

      const failedTx = await prisma.walletTransaction.create({
        data: {
          customerId: dto.customerId,
          type: 'Recharge',
          amount: dto.amount.toFixed(4),
          balanceAfter: customer.walletBalance,
          status: 'Failed',
          paymentMethod: dto.paymentMethod,
          gatewayReference: dto.gatewayReference,
          invoiceNumber: dto.invoiceNumber ?? null,
          note: dto.note ?? 'Payment gateway reported failure',
        },
      });
      return {
        idempotent: false,
        transaction: {
          ...failedTx,
          amount: Number(failedTx.amount),
          balanceAfter: Number(failedTx.balanceAfter),
        },
      };
    }

    const createdTx = await prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<Array<{ id: string; walletBalance: string }>>`
        SELECT "id", "walletBalance"
        FROM "Customer"
        WHERE "id" = ${dto.customerId}::uuid AND "deletedAt" IS NULL
        FOR UPDATE
      `;

      const locked = lockedRows[0];
      if (!locked) {
        throw new NotFoundError('Customer workspace not found');
      }

      const currentBalance = Number(locked.walletBalance);
      const nextBalance = Number((currentBalance + dto.amount).toFixed(4));
      if (!Number.isFinite(nextBalance) || nextBalance < 0) {
        throw new BadRequestError('Invalid wallet balance calculation');
      }

      await tx.customer.update({
        where: { id: dto.customerId },
        data: { walletBalance: nextBalance.toFixed(4) },
      });

      return tx.walletTransaction.create({
        data: {
          customerId: dto.customerId,
          type: 'Recharge',
          amount: dto.amount.toFixed(4),
          balanceAfter: nextBalance.toFixed(4),
          status: 'Success',
          paymentMethod: dto.paymentMethod,
          gatewayReference: dto.gatewayReference,
          invoiceNumber: dto.invoiceNumber ?? `INV-${Date.now().toString().slice(-6)}`,
          note: dto.note ?? `Wallet recharge via ${dto.paymentMethod}`,
        },
      });
    });

    return {
      idempotent: false,
      transaction: {
        ...createdTx,
        amount: Number(createdTx.amount),
        balanceAfter: Number(createdTx.balanceAfter),
      },
    };
  }
}
