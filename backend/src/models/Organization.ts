import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface OrganizationAttributes {
  id: string;
  name: string;
  slug: string;
  api_key: string;
  monthly_quota: number;
  current_usage: number;
  quota_reset_at: Date;
  created_at?: Date;
  updated_at?: Date;
}

interface OrganizationCreationAttributes extends Optional<OrganizationAttributes, 'id' | 'api_key' | 'monthly_quota' | 'current_usage' | 'quota_reset_at' | 'created_at' | 'updated_at'> {}

class Organization extends Model<OrganizationAttributes, OrganizationCreationAttributes> implements OrganizationAttributes {
  public id!: string;
  public name!: string;
  public slug!: string;
  public api_key!: string;
  public monthly_quota!: number;
  public current_usage!: number;
  public quota_reset_at!: Date;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Organization.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  slug: {
    type: DataTypes.STRING(255),
    unique: true,
    allowNull: false,
  },
  api_key: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    unique: true,
  },
  monthly_quota: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1000,
  },
  current_usage: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  quota_reset_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
}, {
  sequelize,
  tableName: 'organizations',
  underscored: true,
  hooks: {
    beforeCreate: (organization: Organization) => {
      const now = new Date();
      organization.quota_reset_at = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    },
  },
});

export default Organization;
