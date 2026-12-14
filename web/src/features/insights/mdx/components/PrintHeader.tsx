import { siteConfig } from "@/config/site";

export const PrintHeader = () => {
  const hostLabel = siteConfig.url.replace(/^https?:\/\//, "");
  return (
    <div className="hidden print:flex justify-between items-center border-b border-luxury-bronze pb-4 mb-8">
      <div>
        <p className="text-xl font-serif font-bold text-slate-900">
          {siteConfig.name}
        </p>
        <p className="text-[10px] text-slate-500 uppercase tracking-widest">
          Báo cáo phân tích chuyên sâu
        </p>
      </div>
      <div className="text-right">
        <p className="text-[10px] text-slate-500">
          Thẩm định độc lập BĐS Tây Hồ &amp; Hà Nội
        </p>
        <p className="text-[10px] text-slate-400">{hostLabel}</p>
      </div>
    </div>
  );
};
