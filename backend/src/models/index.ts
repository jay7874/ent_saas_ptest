import { sequelize } from '../config/database';
import User from './User';
import Organization from './Organization';
import OrganizationMember from './OrganizationMember';
import Invitation from './Invitation';
import RefreshToken from './RefreshToken';
import ActivityLog from './ActivityLog';
import UsageLog from './UsageLog';

// Model Associations
User.hasMany(OrganizationMember, { foreignKey: 'user_id' });
OrganizationMember.belongsTo(User, { foreignKey: 'user_id' });

Organization.hasMany(OrganizationMember, { foreignKey: 'organization_id' });
OrganizationMember.belongsTo(Organization, { foreignKey: 'organization_id' });

Invitation.belongsTo(Organization, { foreignKey: 'organization_id' });
Organization.hasMany(Invitation, { foreignKey: 'organization_id' });

Invitation.belongsTo(User, { foreignKey: 'invited_by', as: 'Inviter' });

RefreshToken.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(RefreshToken, { foreignKey: 'user_id' });

ActivityLog.belongsTo(Organization, { foreignKey: 'organization_id' });
Organization.hasMany(ActivityLog, { foreignKey: 'organization_id' });

ActivityLog.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(ActivityLog, { foreignKey: 'user_id' });

UsageLog.belongsTo(Organization, { foreignKey: 'organization_id' });
Organization.hasMany(UsageLog, { foreignKey: 'organization_id' });

export {
  sequelize,
  User,
  Organization,
  OrganizationMember,
  Invitation,
  RefreshToken,
  ActivityLog,
  UsageLog
};
