import { Queue } from "bullmq";

import type { Env } from "../config/env.js";
import { createRedisConnectionOptions } from "../lib/redis-connection.js";
import { buildTakedownJobId } from "../lib/takedown-job-id.js";
import type { ViolationWebhookPayload } from "../schemas/violation-webhook.schema.js";

export const TAKEDOWN_QUEUE_NAME = "takedown" as const;

export function createTakedownQueue(env: Env): Queue {
  const connection = createRedisConnectionOptions(env);

  return new Queue(TAKEDOWN_QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: { count: 5000 },
      removeOnFail: { count: 5000 },
    },
  });
}

const ACTIVE_STATES = new Set([
  "waiting",
  "active",
  "delayed",
  "paused",
  "waiting-children",
  "prioritized",
]);

export async function enqueueTakedownJob(
  queue: Queue,
  payload: ViolationWebhookPayload,
): Promise<{ jobId: string }> {
  const jobId = buildTakedownJobId(payload.tenantId, payload.adId);

  const existing = await queue.getJob(jobId);
  if (existing) {
    const state = await existing.getState();
    if (ACTIVE_STATES.has(state)) {
      return { jobId };
    }

    await existing.remove().catch(() => undefined);
  }

  await queue.add(TAKEDOWN_QUEUE_NAME, payload, { jobId });
  return { jobId };
}
