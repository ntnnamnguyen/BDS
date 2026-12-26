"use client";

import { useState } from "react";
import { ExternalLink, Mail, Phone, Save } from "lucide-react";

import {
  adminInputClass,
  adminLabelClass,
  adminPrimaryButtonClass,
} from "@/components/admin/form-styles";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { buildResolvedSiteContact } from "@/config/site";
import { updateSiteContactSettingsAction } from "@/features/site-contact/actions";
import type { AdminSiteContactSettings } from "@/features/site-contact/schemas";
import { formatDateTimeVi } from "@/lib/format";

export function ContactSettingsClient({
  initialSettings,
}: {
  initialSettings: AdminSiteContactSettings;
}) {
  const { isPending, runAction } = useAdminAction();
  const [phoneDisplay, setPhoneDisplay] = useState(
    initialSettings.phoneDisplay,
  );
  const [email, setEmail] = useState(initialSettings.email ?? "");
  const [zaloUrl, setZaloUrl] = useState(initialSettings.zaloUrl ?? "");
  const [facebookUrl, setFacebookUrl] = useState(
    initialSettings.facebookUrl ?? "",
  );
  const [lastUpdated, setLastUpdated] = useState<{
    by: string | null;
    at: string | null;
  }>({
    by: initialSettings.updatedByName,
    at: initialSettings.updatedAt,
  });

  const preview = buildResolvedSiteContact({
    phoneDisplay,
    email: email.trim() || null,
    zaloUrl: zaloUrl.trim() || null,
    facebookUrl: facebookUrl.trim() || null,
  });

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    runAction(
      () =>
        updateSiteContactSettingsAction({
          phoneDisplay,
          email: email.trim() || null,
          zaloUrl: zaloUrl.trim() || null,
          facebookUrl: facebookUrl.trim() || null,
        }),
      {
        successMessage: "Đã lưu thông tin liên hệ công khai.",
        onSuccess: (result) => {
          const saved = result.settings;
          setPhoneDisplay(saved.phoneDisplay);
          setEmail(saved.email ?? "");
          setZaloUrl(saved.zaloUrl ?? "");
          setFacebookUrl(saved.facebookUrl ?? "");
          setLastUpdated({
            by: saved.updatedByName,
            at: saved.updatedAt,
          });
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="site-contact-phone" className={adminLabelClass}>
              Số điện thoại / Hotline *
            </label>
            <input
              id="site-contact-phone"
              type="text"
              required
              value={phoneDisplay}
              onChange={(event) => setPhoneDisplay(event.target.value)}
              placeholder="0817 130 369"
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="site-contact-email" className={adminLabelClass}>
              Email công khai
            </label>
            <input
              id="site-contact-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="contact@hosochungcu.com"
              className={adminInputClass}
            />
            <p className="mt-1 text-xs text-slate-500">
              Để trống nếu muốn tạm ẩn link Email trên trang công khai.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="site-contact-zalo"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Liên kết Zalo
              </label>
              <button
                type="button"
                onClick={() => {
                  const digits = phoneDisplay.replace(/[^\d]/g, "");
                  if (digits.length >= 8) {
                    setZaloUrl(`https://zalo.me/${digits}`);
                  }
                }}
                className="text-[11px] font-semibold text-[#1F3A32] hover:underline cursor-pointer"
              >
                Tạo từ SĐT
              </button>
            </div>
            <input
              id="site-contact-zalo"
              type="url"
              value={zaloUrl}
              onChange={(event) => setZaloUrl(event.target.value)}
              placeholder="https://zalo.me/0817130369"
              className={adminInputClass}
            />
          </div>

          <div>
            <label htmlFor="site-contact-facebook" className={adminLabelClass}>
              Liên kết Facebook
            </label>
            <input
              id="site-contact-facebook"
              type="url"
              value={facebookUrl}
              onChange={(event) => setFacebookUrl(event.target.value)}
              placeholder="https://facebook.com/..."
              className={adminInputClass}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="text-xs text-slate-500">
            {lastUpdated.at ? (
              <span>
                Cập nhật gần nhất: {formatDateTimeVi(lastUpdated.at)}
                {lastUpdated.by ? ` bởi ${lastUpdated.by}` : ""}
              </span>
            ) : (
              <span>Đang dùng cấu hình mặc định của hệ thống.</span>
            )}
          </div>
          <button
            type="submit"
            disabled={isPending}
            className={adminPrimaryButtonClass}
          >
            <Save size={15} aria-hidden="true" />
            {isPending ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Xem trước hiển thị công khai
        </h2>
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Phone size={14} className="text-[#1F3A32]" aria-hidden="true" />
            {preview.phoneDisplay}
          </span>
          {preview.email && (
            <span className="inline-flex items-center gap-1.5">
              <Mail size={14} className="text-[#1F3A32]" aria-hidden="true" />
              {preview.email}
            </span>
          )}
          {preview.socialLinks.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1 text-slate-600"
            >
              {item.label}
              <ExternalLink size={12} aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
