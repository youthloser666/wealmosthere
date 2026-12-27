import { describe, expect, it } from "vitest";
import {
  HUB_WISHES_DESKTOP_ROWS,
  WISHES_PER_PAGE,
  getTotalWishPages,
  getVisiblePageNumbers,
  getWishPageSlice,
  resolveHubWishesPerPage,
} from "@/lib/wishes-pagination";

describe("wishes pagination helpers", () => {
  it("defaults to 5 wishes per page and slices pages accurately", () => {
    expect(WISHES_PER_PAGE).toBe(5);

    const five = Array.from({ length: 5 }, (_, i) => i + 1);
    expect(getTotalWishPages(five.length)).toBe(1);
    expect(getWishPageSlice(five, 1)).toEqual({
      page: 1,
      totalPages: 1,
      items: [1, 2, 3, 4, 5],
    });

    const six = Array.from({ length: 6 }, (_, i) => i + 1);
    expect(getWishPageSlice(six, 1)).toEqual({
      page: 1,
      totalPages: 2,
      items: [1, 2, 3, 4, 5],
    });
    expect(getWishPageSlice(six, 2)).toEqual({
      page: 2,
      totalPages: 2,
      items: [6],
    });

    const twelve = Array.from({ length: 12 }, (_, i) => i + 1);
    expect(getWishPageSlice(twelve, 3)).toEqual({
      page: 3,
      totalPages: 3,
      items: [11, 12],
    });
  });

  it("clamps out-of-range page numbers safely", () => {
    const items = Array.from({ length: 8 }, (_, i) => i + 1);
    expect(getWishPageSlice(items, 0).page).toBe(1);
    expect(getWishPageSlice(items, -3).page).toBe(1);
    expect(getWishPageSlice(items, 99)).toEqual({
      page: 2,
      totalPages: 2,
      items: [6, 7, 8],
    });
  });

  it("builds full sequence for <= 5 pages and compact ellipsis for longer lists", () => {
    expect(getVisiblePageNumbers(1, 1)).toEqual([1]);
    expect(getVisiblePageNumbers(2, 3)).toEqual([1, 2, 3]);
    expect(getVisiblePageNumbers(3, 5)).toEqual([1, 2, 3, 4, 5]);

    expect(getVisiblePageNumbers(1, 8)).toEqual([1, 2, "ellipsis", 8]);
    expect(getVisiblePageNumbers(4, 8)).toEqual([1, "ellipsis", 3, 4, 5, "ellipsis", 8]);
    expect(getVisiblePageNumbers(8, 8)).toEqual([1, "ellipsis", 7, 8]);
  });

  it("resolves responsive Hub wishes per page (5 mobile / 6 tablet / 9 desktop = 3 rows)", () => {
    expect(HUB_WISHES_DESKTOP_ROWS).toBe(3);
    expect(resolveHubWishesPerPage(375)).toBe(5);
    expect(resolveHubWishesPerPage(767)).toBe(5);
    expect(resolveHubWishesPerPage(768)).toBe(6);
    expect(resolveHubWishesPerPage(1023)).toBe(6);
    expect(resolveHubWishesPerPage(1024)).toBe(9);
    expect(resolveHubWishesPerPage(1440)).toBe(9);
  });
});
