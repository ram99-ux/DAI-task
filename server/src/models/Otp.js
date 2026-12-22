import { DataTypes, Model } from 'sequelize'
import { sequelize } from '../config/database.js'

export const OTP_PURPOSE = {
  REGISTER: 'register',
  LOGIN: 'login',
  RESET: 'reset'
}

export class Otp extends Model {
  isExpired() {
    return this.expiresAt <= new Date()
  }
}

Otp.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'user_id'
    },
    purpose: {
      type: DataTypes.ENUM('register', 'login', 'reset'),
      allowNull: false
    },
    challengeId: {
      type: DataTypes.STRING(64),
      allowNull: false,
      field: 'challenge_id'
    },
    codeHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'code_hash'
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'expires_at'
    },
    attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    consumedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'consumed_at'
    }
  },
  {
    sequelize,
    modelName: 'Otp',
    tableName: 'otps',
    underscored: true
  }
)
