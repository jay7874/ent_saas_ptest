import { sequelize, User, Organization, OrganizationMember, ActivityLog, UsageLog } from '../models';
import { Op } from 'sequelize';
import { cacheGet, cacheSet, cacheDel, cacheDelPattern, CACHE_TTL } from '../config/redis';
import logger from '../utils/logger';
import crypto from 'crypto';

export const logActivity = async (orgId: string, userId: string | null, action: string, description: string, metadata: Record<string, unknown> = {}) => {
  try {
    await ActivityLog.create({
      organization_id: orgId,
      user_id: userId,
      action: action,
      description: description,
      metadata: metadata
    });
  } catch (err) {
    logger.warn('Failed to log activity', err);
  }
};

export const getOrganization = async (orgId: string, _userId: string) => {
  const cacheKey = `org:${orgId}`;
  let org = await cacheGet(cacheKey);

  if (!org) {
    const orgModel = await Organization.findByPk(orgId, {
      attributes: ['id', 'name', 'slug', 'api_key', 'monthly_quota', 'current_usage', 'quota_reset_at', 'created_at']
    });
    if (!orgModel) throw Object.assign(new Error('Organization not found'), { statusCode: 404, expose: true });
    org = orgModel.toJSON();
    await cacheSet(cacheKey, org, CACHE_TTL.SHORT);
  }

  return org;
};

export const getMembers = async (orgId: string) => {
  const cacheKey = `org:${orgId}:members`;
  let members = await cacheGet(cacheKey);

  if (!members) {
    const mems = await OrganizationMember.findAll({
      where: { organization_id: orgId },
      include: [{
        model: User,
        attributes: ['id', 'email', 'first_name', 'last_name']
      }],
      order: [['joined_at', 'ASC']]
    });

    members = mems.map(m => {
      const json = m.toJSON() as any;
      return {
        id: json.User.id,
        email: json.User.email,
        first_name: json.User.first_name,
        last_name: json.User.last_name,
        role: json.role,
        joined_at: json.joined_at
      };
    });
    await cacheSet(cacheKey, members, CACHE_TTL.SHORT);
  }

  return members;
};

export const updateMemberRole = async (orgId: string, targetUserId: string, role: 'ADMIN' | 'MEMBER', actorUserId: string) => {
  // Prevent self-demotion
  if (targetUserId === actorUserId) {
    throw Object.assign(new Error('Cannot change your own role'), { statusCode: 400, expose: true });
  }

  const [, updatedRows] = await OrganizationMember.update(
    { role: role },
    { 
      where: { organization_id: orgId, user_id: targetUserId },
      returning: true
    }
  );

  const updatedMember = updatedRows[0];

  if (!updatedMember) throw Object.assign(new Error('Member not found'), { statusCode: 404, expose: true });

  await cacheDelPattern(`membership:${targetUserId}:*`);
  await cacheDel(`org:${orgId}:members`);

  await logActivity(orgId, actorUserId, 'ROLE_CHANGED', `User role changed to ${role}`, { targetUserId, role });

  return updatedMember.toJSON();
};

export const removeMember = async (orgId: string, targetUserId: string, actorUserId: string) => {
  if (targetUserId === actorUserId) {
    throw Object.assign(new Error('Cannot remove yourself'), { statusCode: 400, expose: true });
  }

  const deletedCount = await OrganizationMember.destroy({
    where: { organization_id: orgId, user_id: targetUserId }
  });

  if (deletedCount === 0) throw Object.assign(new Error('Member not found'), { statusCode: 404, expose: true });

  await cacheDelPattern(`membership:${targetUserId}:*`);
  await cacheDel(`org:${orgId}:members`);

  await logActivity(orgId, actorUserId, 'MEMBER_REMOVED', `Member removed from organization`, { targetUserId });
};

export const regenerateApiKey = async (orgId: string, userId: string) => {
  const newKey = crypto.randomUUID();
  await Organization.update(
    { api_key: newKey },
    { where: { id: orgId } }
  );

  await cacheDel(`org:${orgId}`);
  await logActivity(orgId, userId, 'API_KEY_REGENERATED', 'API key was regenerated');
  return newKey;
};

export const getActivityLogs = async (orgId: string, limit = 50, offset = 0) => {
  const logs = await ActivityLog.findAll({
    where: { organization_id: orgId },
    include: [{
      model: User,
      attributes: ['email', 'first_name', 'last_name']
    }],
    order: [['created_at', 'DESC']],
    limit,
    offset
  });

  return logs.map(l => {
    const json = l.toJSON() as any;
    if (json.User) {
      json.user_email = json.User.email;
      json.first_name = json.User.first_name;
      json.last_name = json.User.last_name;
      delete json.User;
    }
    return json;
  });
};

export const getUsageStats = async (orgId: string) => {
  const cacheKey = `org:${orgId}:usage_stats`;
  let stats = await cacheGet(cacheKey);

  if (!stats) {
    const [orgRes, dailyRes] = await Promise.all([
      Organization.findByPk(orgId, { attributes: ['current_usage', 'monthly_quota', 'quota_reset_at'] }),
      UsageLog.findAll({
        attributes: [
          [sequelize.fn('DATE', sequelize.col('created_at')), 'date'],
          [sequelize.fn('COUNT', '*'), 'count']
        ],
        where: {
          organization_id: orgId,
          created_at: {
            [Op.gte]: sequelize.literal(`NOW() - INTERVAL '30 days'`)
          }
        },
        group: [sequelize.fn('DATE', sequelize.col('created_at'))],
        order: [[sequelize.fn('DATE', sequelize.col('created_at')), 'ASC']],
        raw: true
      })
    ]);

    stats = {
      currentUsage: orgRes?.current_usage || 0,
      monthlyQuota: orgRes?.monthly_quota || 1000,
      quotaResetAt: orgRes?.quota_reset_at,
      dailyUsage: dailyRes,
    };
    await cacheSet(cacheKey, stats, CACHE_TTL.SHORT);
  }

  return stats;
};
