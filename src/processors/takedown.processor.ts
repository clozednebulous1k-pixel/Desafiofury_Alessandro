import type { Job } from "bullmq";

import type { Env } from "../config/env.js";
import type { ViolationWebhookPayload } from "../schemas/violation-webhook.schema.js";
import { callMetaSimulator } from "../services/meta-simulator.client.js";

export type TakedownJobData = ViolationWebhookPayload;

export type TakedownJobResult = {
  httpStatus: number;
};

/**
 * Lança erro em falha para BullMQ aplicar retry + backoff exponencial.
 */
export async function processTakedownJob(
  _job: Job<TakedownJobData, TakedownJobResult>,
  env: Env,
): Promise<TakedownJobResult> {
  const outcome = await callMetaSimulator(env);

  if (outcome.ok) {
    return { httpStatus: outcome.httpStatus };
  }

  throw new Error(outcome.reason);
}
