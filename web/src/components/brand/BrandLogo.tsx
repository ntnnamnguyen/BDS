import { cn } from "@/lib/utils";

interface BrandMark3BProps {
  size?: number;
  variant?: "standard" | "micro";
  className?: string;
}

/**
 * Biểu tượng kiến trúc phương án 3B (Khối chung cư tháp đôi + 1 ô đồng điểm nhấn).
 * Tự động chuyển sang bản quang học Micro (nét 9.5u) khi kích thước <= 24px.
 */
export function BrandMark3B({
  size = 30,
  variant,
  className,
}: BrandMark3BProps) {
  const isMicro = variant ? variant === "micro" : size <= 24;
  const height = Math.round(size * 0.96);

  if (isMicro) {
    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 100 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn("shrink-0 text-tlc-pine dark:text-tlc-ink", className)}
      >
        <g fill="currentColor">
          <rect x="0" y="86" width="100" height="10" />
          <rect x="7" y="4" width="9.5" height="86" />
          <rect x="7" y="4" width="56" height="9.5" />
          <rect x="53.5" y="4" width="9.5" height="86" />
          <rect x="16.5" y="28" width="37" height="7" />
          <rect x="16.5" y="58" width="37" height="7" />
          <rect x="63" y="28" width="30" height="9.5" />
          <rect x="83.5" y="28" width="9.5" height="62" />
          <rect x="63" y="58" width="20.5" height="7" />
        </g>
        <rect
          x="21"
          y="39.5"
          width="28"
          height="14"
          className="fill-tlc-brand-gold"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 100 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0 text-tlc-pine dark:text-tlc-ink", className)}
    >
      <g fill="currentColor">
        <rect x="2" y="89.5" width="96" height="6.5" />
        <rect x="9" y="4" width="6.5" height="86" />
        <rect x="9" y="4" width="52.5" height="6.5" />
        <rect x="55" y="4" width="6.5" height="86" />
        <rect x="15.5" y="27.5" width="39.5" height="4.5" />
        <rect x="15.5" y="48.5" width="39.5" height="4.5" />
        <rect x="15.5" y="69.5" width="39.5" height="4.5" />
        <rect x="32.5" y="74" width="5.5" height="15.5" />
        <rect x="61.5" y="27.5" width="29.5" height="6.5" />
        <rect x="84.5" y="27.5" width="6.5" height="62.5" />
        <rect x="61.5" y="48.5" width="23" height="4.5" />
        <rect x="61.5" y="69.5" width="23" height="4.5" />
      </g>
      <rect
        x="20"
        y="36"
        width="30.5"
        height="8.5"
        className="fill-tlc-brand-gold"
      />
    </svg>
  );
}

interface BrandLogoProps {
  showSubtitleOnDesktop?: boolean;
  className?: string;
}

/**
 * Khóa logo đáp ứng đa màn hình (Editorial v4 — Phương án 3B):
 * - <= 360px: Xếp 2 dòng gọn ("Hồ Sơ" / "Chung Cư") chừa chỗ cho CTA & Menu.
 * - 361px–1023px: 1 dòng gọn không phụ đề.
 * - >= 1024px (lg): Khóa ngang đầy đủ kèm dòng phụ.
 */
export function BrandLogo({
  showSubtitleOnDesktop = true,
  className,
}: BrandLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 select-none sm:gap-2.5",
        className,
      )}
    >
      <BrandMark3B size={28} className="h-6 w-[25px] sm:h-7 sm:w-[29px] lg:h-8 lg:w-[33px]" />
      <span
        aria-hidden="true"
        className="h-5 w-px shrink-0 bg-tlc-brand-gold/60 sm:h-6 lg:h-7"
      />
      <span className="flex flex-col justify-center leading-none">
        <span className="font-heading text-[14px] font-medium leading-[1.08] tracking-[-0.015em] text-tlc-pine dark:text-tlc-ink min-[390px]:text-[17px] sm:text-[19px] lg:text-[18px] xl:text-[21px]">
          <span className="max-[361px]:block">Hồ Sơ </span>
          <span>Chung Cư</span>
        </span>
        {showSubtitleOnDesktop ? (
          <span className="mt-1 hidden font-sans text-[9.5px] font-semibold uppercase tracking-[0.13em] text-tlc-bronze lg:block">
            Thực địa &amp; Dòng tiền · Hà Nội
          </span>
        ) : null}
      </span>
    </span>
  );
}
