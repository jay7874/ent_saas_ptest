import { sequelize, User, OrganizationMember, Invitation, ActivityLog } from '../models';
import { Op } from 'sequelize';
import { cacheDel } from '../config/redis';
import { logActivity } from './orgService';
import logger from '../utils/logger';

export const createInvite = async (orgId: string, invitedByUserId: string, email: string) => {
  const role = 'MEMBER';
  
  // 1. Check if the user is ALREADY in ANY organization
  const userWithOrg = await User.findOne({
    where: { email: email.toLowerCase() },
    include: [{
      model: OrganizationMember,
      required: true
    }]
  });

  if (userWithOrg) {
    throw Object.assign(new Error('This user is already a member of an organization'), { statusCode: 409, expose: true });
  }

  // Cancel any existing pending invite for this email in THIS org
  await Invitation.update(
    { status: 'CANCELLED' },
    { where: { organization_id: orgId, email: email.toLowerCase(), status: 'PENDING' } }
  );

  const expires_at = new Date();
  expires_at.setDate(expires_at.getDate() + 7);

  const invite = await Invitation.create({
    organization_id: orgId,
    invited_by: invitedByUserId,
    email: email.toLowerCase(),
    role: role,
    expires_at: expires_at,
    token: crypto.randomUUID(),
    status: 'PENDING'
  });

  // Simulate email by logging
  logger.info(`[EMAIL SIMULATION] Invite sent to ${email}`, {
    inviteToken: invite.token,
    inviteUrl: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/accept-invite?token=${invite.token}&email=${encodeURIComponent(email)}`,
  });

  await logActivity(orgId, invitedByUserId, 'MEMBER_INVITED', `Invited ${email} as ${role}`, { email });

  return invite.toJSON();
};

export const acceptInvite = async (token: string, userId: string) => {
  const t = await sequelize.transaction();

  try {
    const invite = await Invitation.findOne({
      where: {
        token: token,
        status: 'PENDING',
        expires_at: { [Op.gt]: new Date() }
      },
      transaction: t
    });

    if (!invite) {
      throw Object.assign(new Error('Invite not found or expired'), { statusCode: 404, expose: true });
    }

    // Verify the accepting user matches the invite email
    const user = await User.findByPk(userId, { transaction: t });
    if (!user || user.email !== invite.email) {
      throw Object.assign(new Error('This invite was sent to a different email'), { statusCode: 403, expose: true });
    }

    // Add to org
    await OrganizationMember.findOrCreate({
      where: { organization_id: invite.organization_id, user_id: userId },
      defaults: {
        id: crypto.randomUUID(),
        organization_id: invite.organization_id,
        user_id: userId,
        role: invite.role,
        joined_at: new Date()
      },
      transaction: t
    });

    // Mark invite accepted
    await invite.update({ status: 'ACCEPTED' }, { transaction: t });

    await ActivityLog.create({
      organization_id: invite.organization_id,
      user_id: userId,
      action: 'MEMBER_JOINED',
      description: `User accepted invite and joined the organization`,
      metadata: {}
    }, { transaction: t });

    await t.commit();
    await cacheDel(`org:${invite.organization_id}:members`);

    return invite.organization_id;
  } catch (err) {
    await t.rollback();
    throw err;
  }
};

export const listInvites = async (orgId: string) => {
  const invites = await Invitation.findAll({
    where: { organization_id: orgId },
    include: [{ model: User, as: 'Inviter', attributes: ['email'] }],
    order: [['created_at', 'DESC']]
  });

  return invites.map(i => {
    const json = i.toJSON() as any;
    json.invited_by_email = json.Inviter?.email;
    delete json.Inviter;
    return json;
  });
};

export const cancelInvite = async (orgId: string, inviteId: string, userId: string) => {
  const invite = await Invitation.findOne({
    where: { id: inviteId, organization_id: orgId, status: 'PENDING' }
  });

  if (!invite) throw Object.assign(new Error('Invite not found'), { statusCode: 404, expose: true });

  await invite.update({ status: 'CANCELLED' });

  await logActivity(orgId, userId, 'INVITE_CANCELLED', `Invite to ${invite.email} was cancelled`);
  return invite.toJSON();
};
