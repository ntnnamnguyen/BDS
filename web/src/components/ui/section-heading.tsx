interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  as?: "h1" | "h2";
}

export function SectionHeading({
  title,
  subtitle,
  as: Heading = "h2",
}: SectionHeadingProps) {
  return (
    <div className="mb-8 space-y-2.5 sm:mb-10">
      {subtitle ? (
        <p className="font-sans text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
          {subtitle}
        </p>
      ) : null}
      <Heading className="font-heading text-2xl font-semibold tracking-tight text-tlc-ink sm:text-[26px]">
        {title}
      </Heading>
      <div className="h-0.5 w-10 rounded-full bg-tlc-pine" />
    </div>
  );
}
