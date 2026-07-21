import type { Request, Response } from 'express';
import { presenceService } from '@services/presence.service';
import { ApiResponse } from '@utils/ApiResponse';

export async function getPresence(req: Request, res: Response): Promise<void> {
  const { userIds } = req.validated?.query as { userIds: string[] };
  const presence = presenceService.getPresence(userIds);
  ApiResponse.ok(res, presence);
}
