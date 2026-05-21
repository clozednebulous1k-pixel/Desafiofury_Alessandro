import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  REDIS_HOST: z.string().min(1).default("127.0.0.1"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  HTTP_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
  META_SIMULATOR_URL: z
    .string()
    .url()
    .default("https://jsonplaceholder.typicode.com/posts/1"),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    throw new Error(
      `Variáveis de ambiente inválidas: ${JSON.stringify(flat.fieldErrors)}`,
    );
  }
  return parsed.data;
}
