import React from "react";

import { cn } from "@/lib/utils";

export const Typography = {
  h2: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className={cn(
        "mt-12 scroll-mt-24 border-b border-tlc-border pb-3 font-heading text-2xl font-semibold tracking-tight text-tlc-ink first:mt-0 sm:text-3xl",
        className,
      )}
      {...props}
    />
  ),

  h3: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className={cn(
        "mt-8 scroll-mt-24 font-heading text-lg font-semibold tracking-tight text-tlc-ink sm:text-xl",
        className,
      )}
      {...props}
    />
  ),

  p: ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p
      className={cn(
        "text-[15px] leading-7 text-tlc-body antialiased not-first:mt-5 sm:text-base",
        className,
      )}
      {...props}
    />
  ),

  blockquote: ({
    className,
    ...props
  }: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className={cn(
        "mt-8 rounded-[8px] border border-tlc-border border-l-4 border-l-tlc-pine bg-tlc-surface px-6 py-5 text-base text-tlc-ink",
        className,
      )}
      {...props}
    />
  ),

  ul: ({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul
      className={cn(
        "my-5 ml-6 list-disc text-[15px] text-tlc-body [&>li]:mt-2.5",
        className,
      )}
      {...props}
    />
  ),

  ol: ({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol
      className={cn(
        "my-5 ml-6 list-decimal text-[15px] text-tlc-body [&>li]:mt-2.5",
        className,
      )}
      {...props}
    />
  ),

  strong: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <strong className={cn("font-semibold text-tlc-ink", className)} {...props} />
  ),

  hr: ({ ...props }) => <hr className="my-10 border-tlc-border" {...props} />,
};