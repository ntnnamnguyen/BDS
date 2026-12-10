import { z } from "zod";
import { isoDateTimeSchema } from "@/lib/api/schemas";
import { ADMIN_ROLES } from "@/lib/rbac";

export const adminUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  role: z.enum(ADMIN_ROLES),
  isActive: z.boolean(),
  lastLoginAt: isoDateTimeSchema.nullable().optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema.optional(),
});

export type AdminUserItem = z.output<typeof adminUserSchema>;

export const adminUserListSchema = z.array(adminUserSchema);

export const createAdminUserInputSchema = z.object({
  email: z.string().trim().email().max(254),
  name: z.string().trim().min(2).max(120),
  role: z.enum(ADMIN_ROLES),
  password: z.string().min(12).max(200),
});

export const updateAdminUserInputSchema = z.object({
  role: z.enum(ADMIN_ROLES).optional(),
  isActive: z.boolean().optional(),
  name: z.string().trim().min(2).max(120).optional(),
});
