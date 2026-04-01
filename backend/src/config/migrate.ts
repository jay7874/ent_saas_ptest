import 'dotenv/config';
import { sequelize } from './database';
import '../models';
import logger from '../utils/logger';

const migrate = async () => {
  try {
    // Drop triggers that depend on columns before altering, so Sequelize sync doesn't fail
    await sequelize.query(`DROP TRIGGER IF EXISTS trigger_reset_monthly_quota ON organizations`).catch(() => {});
    await sequelize.query(`DROP TRIGGER IF EXISTS update_organizations_updated_at ON organizations`).catch(() => {});
    await sequelize.query(`DROP TRIGGER IF EXISTS update_users_updated_at ON users`).catch(() => {});

    // Sync models 
    await sequelize.sync({ alter: true });
    logger.info('Sequelize models synced successfully.');

    await sequelize.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await sequelize.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    // Add triggers using raw queries since Sequelize doesn't natively define triggers nicely
    await sequelize.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ language 'plpgsql'
    `);

    await sequelize.query(`
      DROP TRIGGER IF EXISTS update_organizations_updated_at ON organizations;
      CREATE TRIGGER update_organizations_updated_at
        BEFORE UPDATE ON organizations
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()
    `);

    await sequelize.query(`
      DROP TRIGGER IF EXISTS update_users_updated_at ON users;
      CREATE TRIGGER update_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()
    `);

    // Monthly quota reset function + trigger
    await sequelize.query(`
      CREATE OR REPLACE FUNCTION reset_monthly_quota()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NOW() >= OLD.quota_reset_at THEN
          NEW.current_usage := 0;
          NEW.quota_reset_at := date_trunc('month', NOW()) + INTERVAL '1 month';
        END IF;
        RETURN NEW;
      END;
      $$ language 'plpgsql'
    `);

    await sequelize.query(`
      DROP TRIGGER IF EXISTS trigger_reset_monthly_quota ON organizations;
      CREATE TRIGGER trigger_reset_monthly_quota
        BEFORE UPDATE OF current_usage ON organizations
        FOR EACH ROW EXECUTE FUNCTION reset_monthly_quota()
    `);

    logger.info('Database migration completed successfully');
  } catch (err) {
    logger.error('Migration failed', err);
    throw err;
  }
};

migrate()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
