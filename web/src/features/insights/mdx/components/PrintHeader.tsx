import { siteConfig } from "@/config/site";

export const PrintHeader = () => {
  const hostLabel = siteConfig.url.replace(/^https?:\/\//, "");
  return (
    <div className="mb-8 hidden items-center justify-between border-b border-tlc-brand-gold pb-4 print:flex">
      <div>
        <p className="font-heading text-xl font-medium text-tlc-ink">
          {siteConfig.name}
        </p>
        <p className="font-sans text-xs text-tlc-muted">
          Báo cáo phân tích chuyên sâu
        </p>
      </div>
      <div className="text-right">
        <p className="text-[10px] text-tlc-muted">
          Hồ sơ pháp lý &amp; dữ liệu chung cư Hà Nội
        </p>
        <p className="text-[10px] text-tlc-muted">{hostLabel}</p>
      </div>
    </div>
  );
};
