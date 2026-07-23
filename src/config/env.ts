import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  PORT: z.coerce.number().default(3000),
  LOG_LEVEL: z.string().default("info"),
  NODE_ENV: z.string().default("development"),

  // "true"/"false" as a plain string check — z.coerce.boolean() would treat
  // the string "false" as truthy, since Boolean("false") is true.
  USE_MOCK_AI: z
    .string()
    .optional()
    .default("true")
    .transform((value) => value === "true"),
  OPENAI_API_KEY: z.string().optional(),

  MOT_DUE_WINDOW_DAYS: z.coerce.number().default(30),
  MAINTENANCE_CRON: z.string().default("* * * * *"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid environment configuration:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
