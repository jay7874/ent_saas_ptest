import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface OrganizationMemberAttributes {
  id: string;
  organization_id: string;
  user_id: string;
  role: 'ADMIN' | 'MEMBER';
  joined_at: Date;
}

interface OrganizationMemberCreationAttributes extends Optional<OrganizationMemberAttributes, 'id' | 'role' | 'joined_at'> {}

class OrganizationMember extends Model<OrganizationMemberAttributes, OrganizationMemberCreationAttributes> implements OrganizationMemberAttributes {
  public id!: string;
  public organization_id!: string;
  public user_id!: string;
  public role!: 'ADMIN' | 'MEMBER';
  public joined_at!: Date;
}

OrganizationMember.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  organization_id: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('ADMIN', 'MEMBER'),
    allowNull: false,
    defaultValue: 'MEMBER',
  },
  joined_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
}, {
  sequelize,
  tableName: 'organization_members',
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['organization_id', 'user_id'],
    }
  ]
});

export default OrganizationMember;
