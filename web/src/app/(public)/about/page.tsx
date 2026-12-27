import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";

import { ActionBar, MetaList } from "@/components/ui/layout-primitives";
import { SectionHeading } from "@/components/ui/section-heading";
import { SocialLinks } from "@/components/ui/social-links";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getPublicSiteContact } from "@/server/site/contact-settings.service";

export const revalidate = 3600;

export const metadata = createPageMetadata({
  title: "Người xây dựng Hồ Sơ Chung Cư",
  description:
    "Tìm hiểu người xây dựng Hồ Sơ Chung Cư và cách tư duy dữ liệu, tính minh bạch và phạm vi trách nhiệm được áp dụng vào phân tích chung cư Hà Nội.",
  path: "/about",
});

export default async function AboutPage() {
  const siteContact = await getPublicSiteContact();

  return (
    <main className="min-h-screen bg-tlc-canvas py-12 text-tlc-ink sm:py-16">
      <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          as="h1"
          subtitle="Người xây dựng Hồ Sơ Chung Cư"
          title="Nguyễn Thế Nam"
          description="Kết hợp tư duy phân tích dữ liệu với đối chiếu pháp lý và hạ tầng khu vực chung cư Hà Nội — cung cấp hồ sơ minh bạch, công cụ dòng tiền và không làm phiền."
          className="mb-8 sm:mb-10"
        />

        <div className="grid gap-6 border-t border-tlc-border pt-10 md:grid-cols-2">
          <section
            aria-labelledby="responsibility-heading"
            className="rounded-[4px] border border-tlc-border bg-tlc-surface p-6"
          >
            <h2
              id="responsibility-heading"
              className="font-heading text-xl font-medium text-tlc-ink"
            >
              Phạm vi trách nhiệm
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-tlc-body">
              Nội dung trên website là phân tích tham khảo dựa trên dữ liệu và
              giả định được công bố tại từng thời điểm. Nội dung không thay thế
              thẩm định pháp lý, tài chính hoặc quyết định độc lập của người mua.
            </p>
          </section>
          <section
            aria-labelledby="principles-heading"
            className="rounded-[4px] border border-tlc-border bg-tlc-surface p-6"
          >
            <h2
              id="principles-heading"
              className="font-heading text-xl font-medium text-tlc-ink"
            >
              Nguyên tắc công bố
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-tlc-body">
              Ưu tiên nguồn văn bản gốc có thể kiểm tra, tách dữ kiện khỏi nhận
              định, công khai danh sách đối tượng không phù hợp và sửa dữ liệu
              ngay khi thị trường thay đổi.
            </p>
          </section>
        </div>

        <div className="mt-10">
          <ActionBar mobileLayout="stack">
            <Link
              href="/methodology"
              className="inline-flex h-11 items-center gap-2 rounded-[4px] bg-tlc-pine px-5 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
            >
              <span>Xem phương pháp 5 tiêu chí</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center rounded-[4px] border border-tlc-border bg-tlc-surface px-5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
            >
              Trao đổi 1-1
            </Link>
          </ActionBar>
          <div className="mt-4">
            <SocialLinks variant="buttons" links={siteContact.socialLinks} />
          </div>
          <MetaList
            showDotFrom="sm"
            className="mt-4 text-xs text-tlc-body"
            items={[
              siteContact.mailtoHref && siteContact.email ? (
                <a
                  key="email"
                  href={siteContact.mailtoHref}
                  className="inline-flex items-center gap-1.5 font-medium text-tlc-ink transition-colors hover:text-tlc-pine hover:underline"
                >
                  <Mail className="h-3.5 w-3.5 text-tlc-muted" aria-hidden="true" />
                  <span>{siteContact.email}</span>
                </a>
              ) : null,
              <Link
                key="work-feedback"
                href="/contact?tab=work"
                className="font-medium text-tlc-pine hover:underline"
              >
                Góp ý &amp; Liên hệ công việc
              </Link>,
            ]}
          />
        </div>
      </article>
    </main>
  );
}
