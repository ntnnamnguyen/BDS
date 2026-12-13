import React from "react";
import { cn } from "@/lib/utils";

export const Typography = {
  // Tiêu đề chương/phần lớn (H2) - Điểm nhấn Serif và vạch kẻ đồng
  h2: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className={cn(
        "mt-12 scroll-mt-24 border-b border-tlc-border pb-3 font-heading text-2xl font-semibold tracking-tight text-tlc-ink first:mt-0 sm:text-3xl",
        className
      )}
      {...props}
    />
  ),

  // Tiêu đề phụ (H3) - Mạnh mẽ và sang trọng
  h3: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className={cn(
        "mt-8 scroll-mt-24 text-lg font-heading font-semibold tracking-tight text-tlc-ink sm:text-xl",
        className
      )}
      {...props}
    />
  ),

  // Đoạn văn bản (P) - Ưu tiên sự thông thoáng (Readability)
  p: ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p
      className={cn(
        "leading-7 not-first:mt-5 text-tlc-body text-[15px] sm:text-base antialiased",
        className
      )}
      {...props}
    />
  ),

  // Trích dẫn (Blockquote) - Biến thành hộp Expert Insight
  blockquote: ({ className, ...props }: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className={cn(
        "mt-8 rounded-[8px] border border-tlc-border border-l-4 border-l-tlc-pine bg-tlc-surface py-5 px-6 text-base text-tlc-ink",
        className
      )}
      {...props}
    />
  ),

  // Danh sách không thứ tự (UL)
  ul: ({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className={cn("my-5 ml-6 list-disc [&>li]:mt-2.5 text-tlc-body text-[15px]", className)} {...props} />
  ),

  // Danh sách có thứ tự (OL)
  ol: ({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className={cn("my-5 ml-6 list-decimal [&>li]:mt-2.5 text-tlc-body text-[15px]", className)} {...props} />
  ),

  // Nhấn mạnh (Strong) - Dùng màu thương hiệu
  strong: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <strong className={cn("font-semibold text-tlc-ink", className)} {...props} />
  ),

  // Đường kẻ ngang (HR)
  hr: ({ ...props }) => <hr className="my-10 border-tlc-border" {...props} />,
};