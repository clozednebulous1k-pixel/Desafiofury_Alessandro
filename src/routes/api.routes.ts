import type { Request, RequestHandler, Response } from "express";
import { Router } from "express";

import type { Queue } from "bullmq";

import { violationWebhookSchema } from "../schemas/violation-webhook.schema.js";
import { enqueueTakedownJob } from "../queues/takedown.queue.js";
import { getJobStatusDto } from "../services/job-status.service.js";

function formatZodIssues(error: import("zod").ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "(root)",
    message: issue.message,
    code: issue.code,
  }));
}

export function createWebhookRouter(queue: Queue): Router {
  const router = Router();

  const postViolation: RequestHandler = async (
    req: Request,
    res: Response,
  ) => {
    const parsed = violationWebhookSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: "Payload inválido",
        issues: formatZodIssues(parsed.error),
      });
      return;
    }

    const { jobId } = await enqueueTakedownJob(queue, parsed.data);
    res.status(202).json({ jobId });
  };

  const getViolationHint: RequestHandler = (_req, res) => {
    res
      .status(405)
      .set("Allow", "POST")
      .json({
        message:
          "Este endpoint só aceita POST com JSON (application/json). Abrir no navegador envia GET e não funciona.",
        hint: 'Use curl, Postman, Thunder Client ou: Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/webhook/violation" ...',
      });
  };

  router.get("/webhook/violation", getViolationHint);
  router.post("/webhook/violation", postViolation);
  return router;
}

export function createJobsRouter(queue: Queue): Router {
  const router = Router();

  const getJob: RequestHandler = async (req: Request, res: Response) => {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ message: "id é obrigatório" });
      return;
    }

    const dto = await getJobStatusDto(queue, id);
    if (!dto) {
      res.status(404).json({ message: "Job não encontrado" });
      return;
    }

    res.status(200).json(dto);
  };

  router.get("/jobs/:id", getJob);
  return router;
}
