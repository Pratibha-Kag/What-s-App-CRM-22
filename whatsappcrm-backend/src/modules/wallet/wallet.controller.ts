import type { Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../common/errors/AppError';
import { sendSuccess } from '../../common/responses/apiResponse';
import {
  listWalletTxQuerySchema,
  rechargeIntentDtoSchema,
  updateWalletAutomationDtoSchema,
  walletWebhookDtoSchema,
} from './wallet.dto';
import type { WalletService } from './wallet.service';

function requireTenantId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  if (!req.tenantCustomerId) {
    throw new ForbiddenError('Tenant workspace context is required');
  }
  return req.tenantCustomerId;
}

export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  getWallet = async (req: Request, res: Response): Promise<void> => {
    const customerId = requireTenantId(req);
    const summary = await this.walletService.getWalletSummary(customerId);
    sendSuccess(res, summary);
  };

  listTransactions = async (req: Request, res: Response): Promise<void> => {
    const customerId = requireTenantId(req);
    const query = listWalletTxQuerySchema.parse(req.query);
    const result = await this.walletService.listTransactions(customerId, query);
    sendSuccess(res, result.items, 200, result.meta);
  };

  updateAutomationSettings = async (req: Request, res: Response): Promise<void> => {
    const customerId = requireTenantId(req);
    const dto = updateWalletAutomationDtoSchema.parse(req.body);
    const summary = await this.walletService.updateAutomationSettings(customerId, dto, {
      userId: req.user!.userId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent') ?? undefined,
    });
    sendSuccess(res, summary);
  };

  createRechargeIntent = async (req: Request, res: Response): Promise<void> => {
    const customerId = requireTenantId(req);
    const dto = rechargeIntentDtoSchema.parse(req.body);
    const intent = await this.walletService.createRechargeIntent(customerId, dto);
    sendSuccess(res, intent, 201);
  };

  handleWebhook = async (req: Request, res: Response): Promise<void> => {
    const rawBody = JSON.stringify(req.body ?? {});
    const signature = req.get('x-webhook-signature');
    this.walletService.verifyWebhookSignature(rawBody, signature);

    const dto = walletWebhookDtoSchema.parse(req.body);
    const result = await this.walletService.processWebhook(dto);
    sendSuccess(res, result);
  };
}
