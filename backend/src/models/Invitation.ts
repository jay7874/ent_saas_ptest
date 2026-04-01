import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface InvitationAttributes {
  id: string;
  organization_id: string;
  invited_by: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  token: string;
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'CANCELLED';
  expires_at: Date;
  created_at?: Date;
}

interface InvitationCreationAttributes extends Optional<InvitationAttributes, 'id' | 'role' | 'token' | 'status' | 'created_at'> {}

class Invitation extends Model<InvitationAttributes, InvitationCreationAttributes> implements InvitationAttributes {
  public id!: string;
  public organization_id!: string;
  public invited_by!: string;
  public email!: string;
  public role!: 'ADMIN' | 'MEMBER';
  public token!: string;
  public status!: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'CANCELLED';
  public expires_at!: Date;
  public readonly created_at!: Date;
}

Invitation.init({
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  organization_id: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  invited_by: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('ADMIN', 'MEMBER'),
    allowNull: false,
    defaultValue: 'MEMBER',
  },
  token: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    unique: true,
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED'),
    allowNull: false,
    defaultValue: 'PENDING',
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: false,
  },
}, {
  sequelize,
  tableName: 'invitations',
  underscored: true,
  updatedAt: false,
});

export default Invitation;
