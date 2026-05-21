import type { Env } from "../config/env.js";

export function createRedisConnectionOptions(env: Env) {
  return {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    ...(env.REDIS_PASSWORD ? { password: env.REDIS_PASSWORD } : {}),
    maxRetriesPerRequest: null,
  } as const;
}
