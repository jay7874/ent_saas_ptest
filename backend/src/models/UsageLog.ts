import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface UsageLogAttributes {
  id: string;
  organization_id: string;
  endpoint?: string;
  ip_address?: string;
  created_at?: Date;
}

interface UsageLogCreationAttributes extends Optional<UsageLogAttributes, 'id' | 'endpoint' | 'ip_address' | 'created_at'> {}

class UsageLog extends Model<UsageLogAttributes, UsageLogCreationAttributes> implements UsageLogAttributes {
  public id!: string;
  public organization_id!: string;
  public endpoint?: string;
  public ip_address?: string;
  public readonly created_at!: Date;
}

UsageLog.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  organization_id: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  endpoint: {
    type: DataTypes.STRING(255),
  },
  ip_address: {
    type: DataTypes.STRING,
  },
}, {
  sequelize,
  tableName: 'usage_logs',
  underscored: true,
  updatedAt: false,
});

export default UsageLog;
