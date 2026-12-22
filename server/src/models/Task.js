import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export const TASK_STATUS = Object.freeze(['todo', 'in_progress', 'done']);
export const TASK_PRIORITY = Object.freeze(['low', 'medium', 'high']);

export class Task extends Model {}

Task.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: { len: [3, 100] },
    },
    description: {
      type: DataTypes.STRING(1000),
      allowNull: true,
      validate: { len: [0, 1000] },
    },
    status: {
      type: DataTypes.ENUM(...TASK_STATUS),
      allowNull: false,
      defaultValue: 'todo',
    },
    priority: {
      type: DataTypes.ENUM(...TASK_PRIORITY),
      allowNull: false,
      defaultValue: 'medium',
    },
    dueDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: 'due_date',
    },
    assigneeId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'assignee_id',
    },
    createdById: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: 'created_by_id',
    },
  },
  {
    sequelize,
    modelName: 'Task',
    tableName: 'tasks',
    underscored: true,
  },
);
