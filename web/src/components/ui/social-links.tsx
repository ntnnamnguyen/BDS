import { ArrowUpRight, MessageCircle } from "lucide-react";

import { getConfiguredSocialLinks, type SocialLinkItem } from "@/config/site";
import { cn } from "@/lib/utils";

interface SocialLinksProps {
  variant?: "compact" | "buttons";
  links?: readonly SocialLinkItem[];
  className?: string;
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-3.5 w-3.5 shrink-0"
      aria-hidden="true"
    >
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8v3h2.5V21h3Z" />
    </svg>
  );
}

function renderSocialIcon(id: SocialLinkItem["id"]) {
  if (id === "facebook") {
    return <FacebookIcon />;
  }
  return <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

/** Hiển thị các kênh mạng xã hội công khai đã cấu hình trong Admin hoặc env. */
export function SocialLinks({
  variant = "compact",
  links: providedLinks,
  className,
}: SocialLinksProps) {
  const links = providedLinks ?? getConfiguredSocialLinks();
  if (links.length === 0) return null;

  return (
    <div
      className={cn("flex flex-wrap items-center gap-2", className)}
      aria-label="Kênh mạng xã hội chính thức"
    >
      {links.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.ariaLabel}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-canvas font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine",
            variant === "compact" ? "h-9 px-3" : "h-10 px-3.5 sm:h-11 sm:px-4",
          )}
        >
          {renderSocialIcon(item.id)}
          <span>{item.label}</span>
          <ArrowUpRight
            className="h-3 w-3 shrink-0 text-tlc-muted"
            aria-hidden="true"
          />
        </a>
      ))}
    </div>
  );
}
