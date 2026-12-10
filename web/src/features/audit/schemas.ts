import { z } from "zod";
import {
  createListEnvelopeSchema,
  isoDateTimeSchema,
  jsonValueSchema,
  type ListEnvelope,
} from "@/lib/api/schemas";

export const auditLogItemSchema = z.object({
  id: z.string().uuid(),
  actorId: z.string().nullable().optional(),
  actorEmail: z.string().nullable().optional(),
  actorName: z.string().nullable().optional(),
  actorRole: z.string().nullable().optional(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().nullable().optional(),
  requestId: z.string().nullable().optional(),
  success: z.boolean(),
  reason: z.string().nullable().optional(),
  beforeState: jsonValueSchema.optional(),
  afterState: jsonValueSchema.optional(),
  createdAt: isoDateTimeSchema,
});

export type AuditLogItem = z.output<typeof auditLogItemSchema>;
export const auditLogListSchema = createListEnvelopeSchema(auditLogItemSchema);
export type AuditLogListResponse = ListEnvelope<AuditLogItem>;
