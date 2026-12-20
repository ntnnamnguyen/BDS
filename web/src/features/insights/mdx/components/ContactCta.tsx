import { Button } from "@/components/ui/button";
import { CtaPanel } from "@/components/ui/layout-compositions";
import Link from "next/link";

export const ContactCta = ({ title, description }: { title: string; description: string }) => (
  <CtaPanel
    headingAs="h3"
    align="center"
    tone="pine-tint"
    className="my-12"
    title={title}
    description={description}
    actions={
      <Button asChild className="h-11 rounded-[4px] bg-tlc-pine px-6 text-xs font-medium text-tlc-pine-on hover:bg-tlc-pine-hover">
        <Link href="/contact">Trao đổi 1-1 &amp; Nhận tài liệu</Link>
      </Button>
    }
  />
);
