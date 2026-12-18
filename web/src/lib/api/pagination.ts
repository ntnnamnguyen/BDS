export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginatedResult<T> = {
  data: T[];
  meta: PaginationMeta;
};

/**
 * Builds consistent pagination metadata with at least one total page.
 */
export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  const safeLimit = Math.max(1, limit);
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

/**
 * Slices an in-memory item array for the requested page and attaches pagination metadata.
 */
export function paginateItems<T>(
  items: readonly T[],
  page: number,
  limit: number,
): PaginatedResult<T> {
  const start = Math.max(0, page - 1) * limit;
  return {
    data: items.slice(start, start + limit),
    meta: buildPaginationMeta(page, limit, items.length),
  };
}
