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
    <div className="mb-16 space-y-4">
      {subtitle ? (
        <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-luxury-stone">
          {subtitle}
        </p>
      ) : null}
      <Heading className="font-serif text-4xl text-luxury-ink md:text-5xl">
        {title}
      </Heading>
      <div className="h-px w-12 bg-luxury-bronze" />
    </div>
  );
}
