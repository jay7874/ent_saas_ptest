import { Request, Response, NextFunction } from 'express';
import { trackUsage } from '../services/usageService';
import { successResponse, errorResponse } from '../utils/response';

export const track = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const apiKey = (req.headers['x-api-key'] as string) || req.body.apiKey;
    if (!apiKey) return errorResponse(res, 'API key required', 401);

    const result = await trackUsage(apiKey, req.path, req.ip || 'unknown');

    if (!result.allowed) {
      return res.status(429).json({
        success: false,
        message: 'Monthly quota exceeded',
        data: { currentUsage: result.currentUsage, quota: result.quota },
      });
    }

    return successResponse(res, {
      tracked: true,
      currentUsage: result.currentUsage,
      quota: result.quota,
    }, 'Usage tracked');
  } catch (err: any) {
    if (err.statusCode === 401) return errorResponse(res, err.message, 401);
    return next(err);
  }
};
