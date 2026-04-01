import { sequelize, Organization, UsageLog } from '../models';
import { cacheGet, cacheSet, cacheDel } from '../config/redis';

export const trackUsage = async (apiKey: string, endpoint: string, ipAddress: string) => {
  // Lookup org by API key (cached in Redis/In-memory)
  const cacheKey = `apikey:${apiKey}`;
  let orgId = await cacheGet(cacheKey) as string | null;

  if (!orgId) {
    const org = await Organization.findOne({
      where: { api_key: apiKey },
      attributes: ['id']
    });

    if (!org) {
      const err = new Error('Invalid API key') as any;
      err.statusCode = 401;
      err.expose = true;
      throw err;
    }
    orgId = org.id;
    await cacheSet(cacheKey, orgId, 3600); // Cache for 1 hour
  }

  // Use DB transaction to atomically check quota and increment
  const t = await sequelize.transaction();
  try {
    // Lock the row
    const org = await Organization.findByPk(orgId!, {
      attributes: ['id', 'current_usage', 'monthly_quota', 'quota_reset_at'],
      transaction: t,
      lock: true
    });

    if (!org) {
      const err = new Error('Organization not found') as any;
      err.statusCode = 404;
      err.expose = true;
      throw err;
    }

    // Check if quota reset is needed
    const now = new Date();
    if (now >= new Date(org.quota_reset_at)) {
      await org.update({
        current_usage: 1,
        quota_reset_at: sequelize.literal("date_trunc('month', NOW()) + INTERVAL '1 month'") as any
      }, { transaction: t });

      await UsageLog.create({
        organization_id: orgId!,
        endpoint: endpoint,
        ip_address: ipAddress
      }, { transaction: t });

      await t.commit();
      await cacheDel(`org:${orgId}`);
      await cacheDel(`org:${orgId}:usage_stats`);
      return { allowed: true, currentUsage: 1, quota: org.monthly_quota };
    }

    if (org.current_usage >= org.monthly_quota) {
      await t.rollback();
      return { allowed: false, currentUsage: org.current_usage, quota: org.monthly_quota };
    }

    await org.update({
      current_usage: org.current_usage + 1
    }, { transaction: t });

    await UsageLog.create({
      organization_id: orgId!,
      endpoint: endpoint,
      ip_address: ipAddress
    }, { transaction: t });

    await t.commit();

    // Invalidate caches
    await cacheDel(`org:${orgId}`);
    await cacheDel(`org:${orgId}:usage_stats`);

    return { allowed: true, currentUsage: org.current_usage + 1, quota: org.monthly_quota };
  } catch (err) {
    await t.rollback();
    throw err;
  }
};
