export default function ProjectsLoading() {
  return (
    <main className="min-h-screen bg-tlc-canvas py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-10 w-80 max-w-full animate-pulse rounded-[4px] bg-tlc-surface" />
        <div className="mt-6 h-20 w-full animate-pulse rounded-[4px] bg-tlc-surface" />
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="space-y-4 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 dark:bg-tlc-surface"
            >
              <div className="aspect-[16/9] animate-pulse rounded-none bg-tlc-surface sm:aspect-[4/3]" />
              <div className="h-4 w-1/3 animate-pulse rounded-[4px] bg-tlc-surface" />
              <div className="h-5 w-3/4 animate-pulse rounded-[4px] bg-tlc-surface" />
              <div className="h-4 w-1/2 animate-pulse rounded-[4px] bg-tlc-surface" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
