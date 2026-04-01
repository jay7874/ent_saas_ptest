import 'dotenv/config';
import { Sequelize } from 'sequelize';
import logger from '../utils/logger';

export const sequelize = new Sequelize(
  process.env.DB_NAME || 'ent_saas_ptest',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || '1234',
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    dialect: 'postgres',
    logging: (msg: string) => logger.debug(msg),
    pool: {
      max: 20,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      underscored: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  }
);

// To check connection
sequelize.authenticate()
  .then(() => logger.info('Sequelize connected to PostgreSQL'))
  .catch((err: Error) => logger.error('Sequelize connection error:', err));
