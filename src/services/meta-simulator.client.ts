import type { Env } from "../config/env.js";

export type MetaSimulatorResult =
  | { ok: true; httpStatus: number }
  | { ok: false; reason: string };

/**
 * Simula chamada à Meta: sucesso em 2xx; falha em status não-2xx ou timeout/rede.
 */
export async function callMetaSimulator(
  env: Env,
): Promise<MetaSimulatorResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.HTTP_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(env.META_SIMULATOR_URL, {
      method: "GET",
      signal: controller.signal,
      headers: { accept: "application/json" },
    });

    if (response.ok) {
      return { ok: true, httpStatus: response.status };
    }

    return {
      ok: false,
      reason: `HTTP ${response.status} ${response.statusText}`.trim(),
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro desconhecido na requisição";
    return { ok: false, reason: message };
  } finally {
    clearTimeout(timeout);
  }
}
