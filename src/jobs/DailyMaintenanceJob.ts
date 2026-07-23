import cron from "node-cron";
import { MaintenanceScheduler } from "../services/MaintenanceScheduler";
import { logger } from "../plugins/logger";
import { env } from "../config/env";

/**
 * Named "daily" to reflect the real-world cadence this models; the cron
 * expression is set to run every minute (MAINTENANCE_CRON) purely so the
 * demo is observable without waiting a day.
 */
export function scheduleDailyMaintenanceJob(
  maintenanceScheduler: MaintenanceScheduler,
): cron.ScheduledTask {
  const task = cron.schedule(env.MAINTENANCE_CRON, async () => {
    logger.info("running scheduled MOT check");
    try {
      const summary = await maintenanceScheduler.checkUpcomingMOTs();
      logger.info(summary, "scheduled MOT check complete");
    } catch (err) {
      logger.error({ err }, "scheduled MOT check failed");
    }
  });

  logger.info({ cron: env.MAINTENANCE_CRON }, "daily maintenance job scheduled");
  return task;
}
