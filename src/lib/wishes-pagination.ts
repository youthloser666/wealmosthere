export const WISHES_PER_PAGE = 5;
export const HUB_WISHES_DESKTOP_ROWS = 3;

export function resolveHubWishesPerPage(viewportWidth: number): number {
  if (viewportWidth >= 1024) return 3 * HUB_WISHES_DESKTOP_ROWS;
  if (viewportWidth >= 768) return 2 * HUB_WISHES_DESKTOP_ROWS;
  return WISHES_PER_PAGE;
}

export interface WishPageSlice<T> {
  page: number;
  totalPages: number;
  items: T[];
}

export function getTotalWishPages(
  totalItems: number,
  pageSize: number = WISHES_PER_PAGE
): number {
  const safeSize = Math.max(1, pageSize);
  return Math.max(1, Math.ceil(Math.max(0, totalItems) / safeSize));
}

export function getWishPageSlice<T>(
  items: readonly T[],
  page: number,
  pageSize: number = WISHES_PER_PAGE
): WishPageSlice<T> {
  const safeSize = Math.max(1, pageSize);
  const totalPages = getTotalWishPages(items.length, safeSize);
  const clampedPage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (clampedPage - 1) * safeSize;
  return {
    page: clampedPage,
    totalPages,
    items: items.slice(start, start + safeSize),
  };
}

export function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  const safeTotal = Math.max(1, Math.floor(totalPages) || 1);
  if (safeTotal <= 5) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const safeCurrent = Math.min(Math.max(1, Math.floor(currentPage) || 1), safeTotal);
  const pages = new Set<number>([1, safeTotal, safeCurrent]);
  if (safeCurrent - 1 >= 2) pages.add(safeCurrent - 1);
  if (safeCurrent + 1 <= safeTotal - 1) pages.add(safeCurrent + 1);

  const sorted = Array.from(pages).sort((a, b) => a - b);
  const result: Array<number | "ellipsis"> = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const value = sorted[i];
    if (i > 0 && value - sorted[i - 1] > 1) {
      result.push("ellipsis");
    }
    result.push(value);
  }
  return result;
}
