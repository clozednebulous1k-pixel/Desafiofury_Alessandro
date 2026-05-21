import "dotenv/config";

import { Worker } from "bullmq";

import { loadEnv } from "./config/env.js";
import { createRedisConnectionOptions } from "./lib/redis-connection.js";
import { processTakedownJob } from "./processors/takedown.processor.js";
import { TAKEDOWN_QUEUE_NAME } from "./queues/takedown.queue.js";

async function main() {
  const env = loadEnv();
  const connection = createRedisConnectionOptions(env);

  const worker = new Worker(
    TAKEDOWN_QUEUE_NAME,
    async (job) => processTakedownJob(job, env),
    { connection },
  );

  worker.on("failed", (job, err) => {
    console.error(`Job ${job?.id} falhou:`, err);
  });

  worker.on("completed", (job) => {
    console.log(`Job ${job.id} concluído`, job.returnvalue);
  });

  console.log(`Worker BullMQ iniciado na fila "${TAKEDOWN_QUEUE_NAME}"`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
