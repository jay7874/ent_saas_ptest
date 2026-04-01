import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Op } from 'sequelize';
import { sequelize, User, Organization, OrganizationMember, RefreshToken, ActivityLog, Invitation } from '../models';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import type { UserPayload } from '../types';

const slugify = (str: string) =>
  str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

interface RegisterParams {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  orgName?: string;
  inviteToken?: string | null;
}

export const registerUser = async ({ email, password, firstName, lastName, orgName, inviteToken }: RegisterParams) => {
  const passwordHash = await bcrypt.hash(password, 12);
  const t = await sequelize.transaction();

  try {
    const user = await User.create({
      email: email.toLowerCase(),
      password_hash: passwordHash,
      first_name: firstName,
      last_name: lastName
    }, { transaction: t });

    let orgId: string;
    let org: any;
    let role: 'ADMIN' | 'MEMBER' = 'MEMBER';

    if (inviteToken) {
      const invite = await Invitation.findOne({
        where: {
          token: inviteToken,
          status: 'PENDING',
          expires_at: { [Op.gt]: new Date() }
        },
        transaction: t
      });

      if (!invite) {
        throw Object.assign(new Error('Invite not found or expired'), { statusCode: 404, expose: true });
      }

      if (invite.email.toLowerCase() !== email.toLowerCase()) {
        throw Object.assign(new Error('This invite was sent to a different email'), { statusCode: 403, expose: true });
      }

      orgId = invite.organization_id;
      role = invite.role;
      org = await Organization.findByPk(orgId, { transaction: t });

      await invite.update({ status: 'ACCEPTED' }, { transaction: t });

      await ActivityLog.create({
        organization_id: orgId,
        user_id: user.id,
        action: 'MEMBER_JOINED',
        description: `User joined the organization via invitation`,
        metadata: {}
      }, { transaction: t });

    } else {
      if (!orgName) {
        throw Object.assign(new Error('Organization name is required'), { statusCode: 400, expose: true });
      }

      const slug = slugify(orgName) + '-' + Math.random().toString(36).slice(2, 6);
      const newOrg = await Organization.create({
        name: orgName,
        slug: slug
      }, { transaction: t });

      orgId = newOrg.id;
      org = newOrg;
      role = 'ADMIN';

      await ActivityLog.create({
        organization_id: orgId,
        user_id: user.id,
        action: 'ORG_CREATED',
        description: `Organization "${orgName}" created by ${email}`,
        metadata: {}
      }, { transaction: t });
    }

    await OrganizationMember.create({
      organization_id: orgId,
      user_id: user.id,
      role: role
    }, { transaction: t });

    await t.commit();

    const tokens = await generateTokenPair(user.id, orgId);
    return {
      user: { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name },
      org,
      role,
      ...tokens
    };
  } catch (err) {
    await t.rollback();
    throw err;
  }
};

interface LoginParams {
  email: string;
  password: string;
}

export const loginUser = async ({ email, password }: LoginParams) => {
  const user = await User.findOne({
    where: { email: email.toLowerCase() },
  });

  if (!user) throw Object.assign(new Error('Invalid credentials'), { statusCode: 401, expose: true });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw Object.assign(new Error('Invalid credentials'), { statusCode: 401, expose: true });

  const member = await OrganizationMember.findOne({ where: { user_id: user.id } });
  if (!member) throw Object.assign(new Error('User does not belong to an organization'), { statusCode: 401, expose: true });

  const tokens = await generateTokenPair(user.id, member.organization_id);
  return {
    user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name },
    organizationId: member.organization_id,
    role: member.role,
    ...tokens,
  };
};

export const generateTokenPair = async (userId: string, organizationId: string) => {
  const payload = { userId, organizationId };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await RefreshToken.create({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt
  });

  return { accessToken, refreshToken };
};

export const refreshTokens = async (token: string) => {
  const decoded = verifyRefreshToken(token) as UserPayload & { organizationId: string };
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const rt = await RefreshToken.findOne({
    where: {
      user_id: decoded.userId,
      token_hash: tokenHash,
      expires_at: { [Op.gt]: new Date() }
    }
  });

  if (!rt) throw Object.assign(new Error('Invalid refresh token'), { statusCode: 401, expose: true });

  // Rotate token
  await RefreshToken.destroy({ where: { token_hash: tokenHash } });

  return generateTokenPair(decoded.userId, decoded.organizationId);
};

export const logoutUser = async (token: string) => {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  await RefreshToken.destroy({ where: { token_hash: tokenHash } });
};
