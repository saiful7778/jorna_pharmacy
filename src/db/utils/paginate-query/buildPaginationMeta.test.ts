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
      pageCount: queryCount / limit,
      queryCount,
      totalCount,
    });
  });

  test("does not let a full page hijack the page count", () => {
    // 10 filtered rows with a page size of 10 is one page, even when the
    // unfiltered total is 100.
    const meta = buildPaginationMeta(100, 10, 1, 10);

    expect(meta.pageCount).toBe(1);
    expect(meta.isLastPage).toBe(true);
    expect(meta.nextPage).toBeNull();
  });
});
