import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../common/errors/AppError';
import { sendSuccess } from '../../common/responses/apiResponse';
import {
  campaignIdParamsSchema,
  createCampaignDtoSchema,
  importAudienceCsvDtoSchema,
  listCampaignsQuerySchema,
} from './campaigns.dto';
import type { CampaignActorContext, CampaignsService } from './campaigns.service';

function getCampaignActor(req: Request): CampaignActorContext {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return {
    userId: req.user.userId,
    role: req.user.role,
    tenantCustomerId: req.tenantCustomerId ?? null,
  };
}

export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const query = listCampaignsQuerySchema.parse(req.query);
    const result = await this.campaignsService.list(query, actor);
    sendSuccess(res, result.items, 200, result.meta);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const dto = createCampaignDtoSchema.parse(req.body);
    const created = await this.campaignsService.create(dto, actor);
    sendSuccess(res, created, 201);
  };

  send = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const { id } = campaignIdParamsSchema.parse(req.params);
    const updated = await this.campaignsService.transition(id, 'send', actor);
    sendSuccess(res, updated);
  };

  pause = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const { id } = campaignIdParamsSchema.parse(req.params);
    const updated = await this.campaignsService.transition(id, 'pause', actor);
    sendSuccess(res, updated);
  };

  resume = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const { id } = campaignIdParamsSchema.parse(req.params);
    const updated = await this.campaignsService.transition(id, 'resume', actor);
    sendSuccess(res, updated);
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const { id } = campaignIdParamsSchema.parse(req.params);
    const updated = await this.campaignsService.transition(id, 'cancel', actor);
    sendSuccess(res, updated);
  };

  listAudiences = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const groups = await this.campaignsService.listAudiences(actor);
    sendSuccess(res, groups);
  };

  importAudienceCsv = async (req: Request, res: Response): Promise<void> => {
    const actor = getCampaignActor(req);
    const dto = importAudienceCsvDtoSchema.parse(req.body);
    const result = await this.campaignsService.importAudienceCsv(dto, actor);
    sendSuccess(res, result, 201);
  };
}
