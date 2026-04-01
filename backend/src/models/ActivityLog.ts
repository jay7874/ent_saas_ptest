import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface ActivityLogAttributes {
  id: string;
  organization_id: string;
  user_id: string | null;
  action: string;
  description?: string;
  metadata: any;
  created_at?: Date;
}

interface ActivityLogCreationAttributes extends Optional<ActivityLogAttributes, 'id' | 'description' | 'metadata' | 'created_at'> {}

class ActivityLog extends Model<ActivityLogAttributes, ActivityLogCreationAttributes> implements ActivityLogAttributes {
  public id!: string;
  public organization_id!: string;
  public user_id!: string | null;
  public action!: string;
  public description?: string;
  public metadata!: any;
  public readonly created_at!: Date;
}

ActivityLog.init({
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
    allowNull: true,
  },
  action: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
  },
  metadata: {
    type: DataTypes.JSONB,
    defaultValue: {},
  },
}, {
  sequelize,
  tableName: 'activity_logs',
  underscored: true,
  updatedAt: false,
});

export default ActivityLog;
