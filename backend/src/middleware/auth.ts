import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { OrganizationMember, Organization } from '../models';
import { errorResponse } from '../utils/response';
import { cacheGet, cacheSet, CACHE_TTL } from '../config/redis';
import type { UserPayload, OrgMembership } from '../types';

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
      membership?: OrgMembership;
      orgId?: string;
    }
  }
}

// Verify JWT and attach user + orgMembership to req
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'No token provided', 401);
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token) as UserPayload;
    req.user = decoded;
    next();
  } catch (err) {
    return errorResponse(res, 'Invalid or expired token', 401);
  }
};

// Attach org membership (and enforce IDOR protection)
export const requireOrgMember = (requiredRole: string | null = null) => async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orgId = req.params.orgId || req.body.organizationId;
    if (!orgId) return errorResponse(res, 'Organization ID required', 400);

    const cacheKey = `membership:${req.user?.userId}:${orgId}`;
    let membership = await cacheGet(cacheKey) as OrgMembership | null;

    if (!membership) {
      const member = await OrganizationMember.findOne({
        where: { user_id: req.user?.userId, organization_id: orgId },
        include: [{ model: Organization }]
      });

      if (!member) {
        return errorResponse(res, 'Access denied', 403);
      }

      const memberJson = member.toJSON() as OrgMembership;
      if (memberJson.Organization) {
        memberJson.org_name = memberJson.Organization.name;
        memberJson.monthly_quota = memberJson.Organization.monthly_quota;
        memberJson.current_usage = memberJson.Organization.current_usage;
        memberJson.api_key = memberJson.Organization.api_key;
        memberJson.quota_reset_at = memberJson.Organization.quota_reset_at;
      }
      membership = memberJson;

      await cacheSet(cacheKey, membership, CACHE_TTL.SHORT);
    }

    if (requiredRole && membership.role !== requiredRole) {
      return errorResponse(res, 'Insufficient permissions', 403);
    }

    req.membership = membership;
    req.orgId = orgId;
    next();
  } catch (err) {
    next(err);
  }
};
