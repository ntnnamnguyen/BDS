import { z } from "zod";

const PHONE_DIGITS_REGEX = /^\+?\d{8,15}$/;

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const siteContactSettingsInputSchema = z.object({
  phoneDisplay: z
    .string()
    .trim()
    .min(8, "Số điện thoại phải có ít nhất 8 chữ số.")
    .max(24, "Số điện thoại tối đa 24 ký tự.")
    .refine((value) => {
      const digits = value.replace(/[^\d+]/g, "");
      return PHONE_DIGITS_REGEX.test(digits);
    }, "Số điện thoại không đúng định dạng."),
  email: z
    .string()
    .trim()
    .max(254, "Email tối đa 254 ký tự.")
    .refine(
      (value) => value === "" || z.string().email().safeParse(value).success,
      "Địa chỉ email chưa đúng định dạng.",
    )
    .optional()
    .nullable()
    .transform((value) => (value && value.trim() ? value.trim().toLowerCase() : null)),
  zaloUrl: z
    .string()
    .trim()
    .max(500, "Đường dẫn Zalo tối đa 500 ký tự.")
    .refine(
      (value) => value === "" || isHttpUrl(value),
      "Đường dẫn Zalo phải bắt đầu bằng http:// hoặc https://.",
    )
    .optional()
    .nullable()
    .transform((value) => (value && value.trim() ? value.trim() : null)),
  facebookUrl: z
    .string()
    .trim()
    .max(500, "Đường dẫn Facebook tối đa 500 ký tự.")
    .refine(
      (value) => value === "" || isHttpUrl(value),
      "Đường dẫn Facebook phải bắt đầu bằng http:// hoặc https://.",
    )
    .optional()
    .nullable()
    .transform((value) => (value && value.trim() ? value.trim() : null)),
});

export type SiteContactSettingsInput = z.input<
  typeof siteContactSettingsInputSchema
>;
export type ParsedSiteContactSettingsInput = z.output<
  typeof siteContactSettingsInputSchema
>;

export interface AdminSiteContactSettings {
  phoneDisplay: string;
  email: string | null;
  zaloUrl: string | null;
  facebookUrl: string | null;
  updatedByName: string | null;
  updatedAt: string | null;
}
