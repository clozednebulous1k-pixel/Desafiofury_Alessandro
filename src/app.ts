import express from "express";
import type { Queue } from "bullmq";

import { createJobsRouter, createWebhookRouter } from "./routes/api.routes.js";

export function createApp(queue: Queue) {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use(createWebhookRouter(queue));
  app.use(createJobsRouter(queue));

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      const message = err instanceof Error ? err.message : "Erro interno";
      res.status(500).json({ message });
    },
  );

  return app;
}
