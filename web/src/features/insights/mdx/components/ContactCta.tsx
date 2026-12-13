import { Button } from "@/components/ui/button";
import Link from "next/link";

export const ContactCta = ({ title, description }: { title: string, description: string }) => (
  <div className="my-12 rounded-[10px] border border-tlc-pine-border bg-tlc-pine-tint p-8 text-center">
    <h3 className="font-heading text-xl font-semibold text-tlc-ink mb-2">{title}</h3>
    <p className="text-sm text-tlc-body mb-6 max-w-md mx-auto">{description}</p>
    <Button asChild className="h-11 rounded-[6px] bg-tlc-pine px-6 text-xs font-semibold text-tlc-pine-on hover:bg-tlc-pine-hover">
      <Link href="/contact">Trao đổi 1-1 &amp; Nhận tài liệu</Link>
    </Button>
  </div>
);
