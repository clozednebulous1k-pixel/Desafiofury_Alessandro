import "dotenv/config";

import { loadEnv } from "./config/env.js";
import { createApp } from "./app.js";
import { createTakedownQueue } from "./queues/takedown.queue.js";

async function main() {
  const env = loadEnv();
  const queue = createTakedownQueue(env);
  const app = createApp(queue);

  app.listen(env.PORT, () => {
    console.log(`API ouvindo em http://127.0.0.1:${env.PORT}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
