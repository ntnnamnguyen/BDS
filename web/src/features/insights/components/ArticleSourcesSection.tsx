import type { PostMetadata } from "@/features/insights/schemas";

interface ArticleSourcesSectionProps {
  methodology: string;
  sources: PostMetadata["sources"];
}

export function ArticleSourcesSection({
  methodology,
  sources,
}: ArticleSourcesSectionProps) {
  return (
    <section
      className="mt-12 rounded-[10px] border border-tlc-border bg-tlc-surface p-6"
      aria-labelledby="methodology-sources-heading"
    >
      <h2
        id="methodology-sources-heading"
        className="font-heading text-xl font-semibold text-tlc-ink"
      >
        Phương pháp và nguồn kiểm chứng
      </h2>
      <p className="mt-2.5 text-sm leading-relaxed text-tlc-body">
        {methodology || "Phương pháp chưa được người biên tập xác minh."}
      </p>
      {sources.length > 0 ? (
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-tlc-body">
          {sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-tlc-pine underline underline-offset-4"
              >
                {source.title}
              </a>
              {source.publisher ? ` — ${source.publisher}` : ""}
              {source.accessedAt ? ` (truy cập ${source.accessedAt})` : ""}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm font-medium text-tlc-warn">
          Chưa có nguồn được kiểm duyệt để công bố.
        </p>
      )}
    </section>
  );
}
