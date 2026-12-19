export const ExpertInsight = ({
  children,
  name = "Thế Nam Advisory Expert",
}: {
  children: React.ReactNode;
  name?: string;
}) => (
  <blockquote className="my-8 rounded-none border-l-2 border-tlc-brand-gold py-1 pl-5">
    <div className="font-heading text-base italic leading-relaxed text-tlc-ink sm:text-lg">
      {children}
    </div>
    <footer className="mt-3 flex items-center gap-2.5">
      <span className="h-px w-6 bg-tlc-brand-gold" aria-hidden="true" />
      <cite className="font-sans text-xs font-medium not-italic text-tlc-muted">
        {name}
      </cite>
    </footer>
  </blockquote>
);
