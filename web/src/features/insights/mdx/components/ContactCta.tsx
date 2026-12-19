import { Button } from "@/components/ui/button";
import Link from "next/link";

export const ContactCta = ({ title, description }: { title: string, description: string }) => (
  <div className="my-12 rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint p-8 text-center">
    <h3 className="mb-2 font-heading text-xl font-medium text-tlc-ink">{title}</h3>
    <p className="mx-auto mb-6 max-w-md text-sm text-tlc-body">{description}</p>
    <Button asChild className="h-11 rounded-[4px] bg-tlc-pine px-6 text-xs font-medium text-tlc-pine-on hover:bg-tlc-pine-hover">
      <Link href="/contact">Trao đổi 1-1 &amp; Nhận tài liệu</Link>
    </Button>
  </div>
);
