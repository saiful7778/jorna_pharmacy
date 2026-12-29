import type { FiltersType } from "#/types/data-table";

export function toBaseSearchFilters(filters: Omit<FiltersType, "search">) {
  return {
    page: filters.page,
    limit: filters.limit,
    order: filters.order ?? undefined,
    orderField: filters.orderField ?? undefined,
  };
}
