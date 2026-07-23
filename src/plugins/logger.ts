import pino from "pino";
import { env } from "../config/env";

const transport =
  env.NODE_ENV === "production"
    ? undefined
    : {
        target: "pino-pretty",
        options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname" },
      };

/**
 * Standalone logger for use outside of the Fastify request lifecycle
 * (cron jobs, the event bus, integrations). Fastify gets its own pino
 * instance built from `fastifyLoggerOptions` so request logs stay
 * correctly scoped, but both share the same level/format.
 */
export const logger = pino({ level: env.LOG_LEVEL, transport });

export const fastifyLoggerOptions = { level: env.LOG_LEVEL, transport };
