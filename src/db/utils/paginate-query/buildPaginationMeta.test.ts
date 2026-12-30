import { describe, expect, test } from "vitest";

import { buildPaginationMeta } from "./buildPaginationMeta";

describe("buildPaginationMeta", () => {
  test("should build paginate meta", () => {
    const totalCount = 100;
    const queryCount = 50;
    const page = 1;
    const limit = 10;

    const meta = buildPaginationMeta(totalCount, queryCount, page, limit);

    expect(meta).toEqual({
      isFirstPage: true,
      isLastPage: false,
      currentPage: page,
      previousPage: null,
      nextPage: page + 1,
      pageCount: totalCount / limit,
      queryCount,
      totalCount,
    });
  });

  test("derives the page count from the filtered total", () => {
    const meta = buildPaginationMeta(100, 10, 1, 10);

    expect(meta.pageCount).toBe(10);
    expect(meta.isLastPage).toBe(false);
    expect(meta.nextPage).toBe(2);
  });

  test("treats a full filtered page as the last page when the total matches", () => {
    const meta = buildPaginationMeta(10, 10, 1, 10);

    expect(meta.pageCount).toBe(1);
    expect(meta.isLastPage).toBe(true);
    expect(meta.nextPage).toBeNull();
  });
});
