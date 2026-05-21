/**
 * Id estável por tenant + anúncio para idempotência na fila BullMQ.
 */
export function buildTakedownJobId(tenantId: string, adId: string): string {
  return `takedown:${tenantId}:${adId}`;
}
