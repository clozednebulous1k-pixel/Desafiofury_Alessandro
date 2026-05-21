import { z } from "zod";

export const violationTypeSchema = z.enum([
  "PROHIBITED_TERM",
  "BRAND_VIOLATION",
  "COMPLIANCE_FAIL",
]);

export const severitySchema = z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

export const violationWebhookSchema = z.object({
  adId: z.string().min(1, "adId é obrigatório"),
  tenantId: z.string().min(1, "tenantId é obrigatório"),
  violationType: violationTypeSchema,
  severity: severitySchema,
  detectedAt: z.string().datetime({
    offset: true,
    message: "detectedAt deve ser ISO 8601 válido",
  }),
});

export type ViolationWebhookPayload = z.infer<typeof violationWebhookSchema>;
