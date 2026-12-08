import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function Footer() {
  return (
    <footer className="site-footer bg-luxury-ink text-white pt-24 pb-12 border-t border-luxury-taupe/10">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-16 mb-20">

          {/* CỘT 1: DẤU ẤN CÁ NHÂN (BRANDING) */}
          <div className="md:col-span-5 space-y-8">
            <h2 className="font-serif text-3xl tracking-tighter">
              {siteConfig.name} <span className="text-[#C7AA88]">.</span>
            </h2>
            <p className="font-sans text-sm text-white/60 leading-relaxed max-w-sm">
              Kết hợp giữa tư duy phân tích dữ liệu của một lập trình viên và sự am hiểu thị trường bất động sản thủ đô. Tôi không bán nhà, tôi cung cấp giải pháp tích sản bền vững.
            </p>
            <Link
              href="/about"
              className="inline-block border-b border-luxury-bronze pb-1 font-sans text-[10px] uppercase tracking-widest transition-colors hover:text-luxury-bronze"
            >
              Về người xây dựng {siteConfig.name}
            </Link>
          </div>

          {/* CỘT 2: NAVIGATION NHANH */}
          <div className="md:col-span-3 space-y-6">
            <h2 className="font-sans text-xs uppercase tracking-[0.3em] text-[#C7AA88]">Danh mục</h2>
            <ul className="space-y-4 font-serif text-lg">
              <li><Link href="/projects" className="inline-block transition-transform duration-300 hover:translate-x-2">Quỹ căn tuyển lựa</Link></li>
              <li><Link href="/analysis" className="inline-block transition-transform duration-300 hover:translate-x-2">Công cụ dòng tiền</Link></li>
              <li><Link href="/expert-insights" className="inline-block transition-transform duration-300 hover:translate-x-2">Báo cáo thị trường</Link></li>
              <li><Link href="/methodology" className="inline-block transition-transform duration-300 hover:translate-x-2">Phương pháp thẩm định</Link></li>
            </ul>
          </div>

          {/* CỘT 3: CALL TO ACTION NHỎ */}
          <div className="md:col-span-4 space-y-6 bg-white/5 p-8 border border-white/10">
            <h2 className="font-sans text-xs uppercase tracking-[0.3em] text-[#C7AA88]">Liên kết riêng tư</h2>
            <p className="font-sans text-xs text-white/70 leading-relaxed">
              Gửi bối cảnh, dự án hoặc bài toán dòng tiền để xác định phạm vi phân tích phù hợp.
            </p>
            <div className="pt-2">
              <Link
                href="/contact"
                className="border-b border-luxury-bronze pb-1 text-[10px] uppercase tracking-widest transition-colors hover:text-luxury-bronze focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
              >
                Bắt đầu cuộc hội thoại
              </Link>
            </div>
          </div>
        </div>
       

        {/* PHẦN CUỐI: LEGAL & COPYRIGHT */}
        <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between gap-6">
          <p className="font-sans text-xs uppercase tracking-widest text-white/70">
            © 2026 Design &amp; Coded by Nguyễn Thế Nam - Bất động sản dòng tiền Hà Nội.
          </p>
          <div className="flex gap-8 font-sans text-xs uppercase tracking-widest text-white/70">
            <Link href="/privacy" className="hover:text-white transition-colors">Chính sách bảo mật</Link>
            <Link href="/disclaimer" className="hover:text-white transition-colors">Miễn trừ trách nhiệm</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
