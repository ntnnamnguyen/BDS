export const ADMIN_ROLES = ["ADMIN", "EDITOR"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export type AdminPermission =
  | "dashboard:read"
  | "projects:read"
  | "projects:write"
  | "projects:publish"
  | "projects:delete_draft"
  | "content:read"
  | "content:write"
  | "content:publish"
  | "media:read"
  | "media:write"
  | "media:delete"
  | "media:force_delete"
  | "leads:read"
  | "leads:write"
  | "leads:anonymize"
  | "audit:read"
  | "users:manage"
  | "site_contact:manage"
  | "pois:import";

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  ADMIN: "Quản trị viên (ADMIN)",
  EDITOR: "Biên tập viên (EDITOR)",
};

export const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  ADMIN: [
    "dashboard:read",
    "projects:read",
    "projects:write",
    "projects:publish",
    "projects:delete_draft",
    "content:read",
    "content:write",
    "content:publish",
    "media:read",
    "media:write",
    "media:delete",
    "media:force_delete",
    "leads:read",
    "leads:write",
    "leads:anonymize",
    "audit:read",
    "users:manage",
    "site_contact:manage",
    "pois:import",
  ],
  EDITOR: [
    "dashboard:read",
    "projects:read",
    "projects:write",
    "content:read",
    "content:write",
    "media:read",
    "media:write",
    "media:delete",
    "leads:read",
    "leads:write",
  ],
};

export interface AdminActorProfile {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  sessionId?: string;
}

export function hasAdminPermission(
  role: AdminRole,
  permission: AdminPermission,
): boolean {
  return (ROLE_PERMISSIONS[role] ?? []).includes(permission);
}
