import { Request, Response, NextFunction } from 'express';
import * as orgService from '../services/orgService';
import * as inviteService from '../services/inviteService';
import { successResponse } from '../utils/response';

export const getOrg = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const org = await orgService.getOrganization(req.orgId!, req.user!.userId);
    return successResponse(res, { org, role: req.membership!.role });
  } catch (err) { return next(err); }
};

export const getMembers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const members = await orgService.getMembers(req.orgId!);
    return successResponse(res, members);
  } catch (err) { return next(err); }
};

export const updateMemberRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    const updated = await orgService.updateMemberRole(req.orgId!, userId as string, role, req.user!.userId);
    return successResponse(res, updated, 'Role updated');
  } catch (err) { return next(err); }
};

export const removeMember = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    await orgService.removeMember(req.orgId!, userId as string, req.user!.userId);
    return successResponse(res, null, 'Member removed');
  } catch (err) { return next(err); }
};

export const regenerateApiKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const apiKey = await orgService.regenerateApiKey(req.orgId!, req.user!.userId);
    return successResponse(res, { apiKey }, 'API key regenerated');
  } catch (err) { return next(err); }
};

export const getActivityLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string || '50');
    const offset = parseInt(req.query.offset as string || '0');
    const logs = await orgService.getActivityLogs(req.orgId!, limit, offset);
    return successResponse(res, logs);
  } catch (err) { return next(err); }
};

export const getUsageStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await orgService.getUsageStats(req.orgId!);
    return successResponse(res, stats);
  } catch (err) { return next(err); }
};

// Invites
export const inviteMember = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    const invite = await inviteService.createInvite(req.orgId!, req.user!.userId, email);
    return successResponse(res, invite, 'Invitation sent', 201);
  } catch (err) { return next(err); }
};

export const listInvites = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const invites = await inviteService.listInvites(req.orgId!);
    return successResponse(res, invites);
  } catch (err) { return next(err); }
};

export const cancelInvite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const invite = await inviteService.cancelInvite(req.orgId!, req.params.inviteId as string, req.user!.userId);
    return successResponse(res, invite, 'Invite cancelled');
  } catch (err) { return next(err); }
};

export const acceptInvite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.body;
    const orgId = await inviteService.acceptInvite(token, req.user!.userId);
    return successResponse(res, { organizationId: orgId }, 'Invite accepted');
  } catch (err) { return next(err); }
};
