import { sequelize } from '../config/database.js';
import { User } from './User.js';
import { Otp } from './Otp.js';
import { RefreshToken } from './RefreshToken.js';
import { Task } from './Task.js';
import { Notification } from './Notification.js';

// --- Associations (section 4.3: ObjectId refs equivalent = foreign keys) ---

User.hasMany(Otp, { foreignKey: 'userId', as: 'otps', onDelete: 'CASCADE' });
Otp.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(RefreshToken, {
  foreignKey: 'userId',
  as: 'refreshTokens',
  onDelete: 'CASCADE',
});
RefreshToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(Task, { foreignKey: 'assigneeId', as: 'assignedTasks' });
User.hasMany(Task, { foreignKey: 'createdById', as: 'createdTasks' });
Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });
Task.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });

User.hasMany(Notification, {
  foreignKey: 'userId',
  as: 'notifications',
  onDelete: 'CASCADE',
});
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Task.hasMany(Notification, { foreignKey: 'taskId', as: 'notifications', onDelete: 'CASCADE' });
Notification.belongsTo(Task, { foreignKey: 'taskId', as: 'task' });

export { sequelize, User, Otp, RefreshToken, Task, Notification };
export { OTP_PURPOSE } from './Otp.js';
export { TASK_STATUS, TASK_PRIORITY } from './Task.js';
