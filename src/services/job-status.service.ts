import type { Queue } from "bullmq";

export type JobStatusDto = {
  jobId: string;
  status: string;
  attempts: number;
  result: unknown;
  error: string | null;
};

function normalizeJobId(jobId: string | undefined | null, fallback: string): string {
  return jobId ?? fallback;
}

export async function getJobStatusDto(
  queue: Queue,
  id: string,
): Promise<JobStatusDto | null> {
  const job = await queue.getJob(id);
  if (!job) {
    return null;
  }

  const state = await job.getState();

  return {
    jobId: normalizeJobId(job.id, id),
    status: state,
    attempts: job.attemptsMade,
    result: typeof job.returnvalue === "undefined" ? null : job.returnvalue,
    error: job.failedReason ? job.failedReason : null,
  };
}
