import { siteConfig } from "@/config/site";

export const PrintFooter = () => (
  <div className="mt-20 hidden border-t border-tlc-border pt-8 text-center text-[10px] italic text-tlc-muted print:block">
    Tài liệu thuộc bản quyền của {siteConfig.name} ·{" "}
    {siteConfig.metadataBase.hostname} · {siteConfig.author} ·{" "}
    {siteConfig.contact.phoneDisplay}. Mọi hình thức sao chép không trích nguồn
    đều vi phạm quy định.
  </div>
);
