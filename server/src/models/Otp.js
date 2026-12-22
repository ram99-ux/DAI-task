import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export const OTP_PURPOSE = Object.freeze({
  REGISTER: 'register',
  LOGIN: 'login',
});

export class Otp extends Model {
  get isExpired() {
    return this.expiresAt <= new Date();
  }

  get isConsumed() {
    return this.consumedAt !== null;
  }

  isUsable(maxAttempts) {
    return !this.isConsumed && !this.isExpired && this.attempts < maxAttempts;
  }
}

Otp.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'user_id',
    },
    purpose: {
      type: DataTypes.ENUM(OTP_PURPOSE.REGISTER, OTP_PURPOSE.LOGIN),
      allowNull: false,
    },
    codeHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'code_hash',
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: 'expires_at',
    },
    attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    consumedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'consumed_at',
    },
  },
  {
    sequelize,
    modelName: 'Otp',
    tableName: 'otps',
    underscored: true,
  },
);
