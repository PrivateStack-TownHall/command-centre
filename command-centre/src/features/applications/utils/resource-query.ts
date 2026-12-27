import type { ResourceParams } from "../api/resource.api";
import type { ResourceConfig } from "../config/application.config";

export interface ResourceFilterState {
  search: string;
  categoryId: string;
  sort: string;
  order: string;
  page: number;
  limit: number;
}

/**
 * Builds the query string for one resource from the page's filter state,
 * sending only what that endpoint declares in `params` / `paginated`.
 * Empty values are dropped so the backend never receives `?categoryId=`.
 * Returns undefined when there is nothing to send.
 */
export function buildResourceParams(
  resource: Pick<ResourceConfig, "paginated" | "params"> | undefined,
  state: ResourceFilterState,
): ResourceParams | undefined {
  if (!resource) return undefined;

  const params: ResourceParams = {};
  const search = state.search.trim();

  if (resource.params?.search && search) {
    params.search = search;
  }

  if (resource.params?.category && state.categoryId) {
    params[resource.params.category.param] = state.categoryId;
  }

  if (resource.params?.sort) {
    if (state.sort) params.sort = state.sort;
    if (state.order) params.order = state.order;
  }

  if (resource.paginated) {
    params.page = state.page;
    params.limit = state.limit;
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

/**
 * Browser-side search for resources whose endpoint has no `?search=`.
 * Include nested names and descriptions displayed in related records.
 */
export function filterRowsBySearch<T>(rows: T[], search: string): T[] {
  const keyword = search.trim().toLowerCase();

  if (!keyword) return rows;

  function matches(value: unknown): boolean {
    if (typeof value === "string" || typeof value === "number") {
      return String(value).toLowerCase().includes(keyword);
    }
    if (!value || typeof value !== "object") return false;
    return Object.entries(value).some(([key, field]) =>
      !/password|token|secret/i.test(key) && matches(field),
    );
  }

  return rows.filter(matches);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Project child tables without changing the parent list in the query cache. */
export function getResourceRows(
  rows: unknown[],
  relation?: ResourceConfig["relation"],
): unknown[] {
  if (!relation) return rows;

  const result: Record<string, unknown>[] = [];
  for (const parent of rows) {
    if (!isRecord(parent)) continue;
    const children = relation === "bookAuthors" ? parent.authors
      : relation === "bookGenres" ? parent.genres : parent.items;
    if (!Array.isArray(children)) continue;

    for (const child of children) {
      if (!isRecord(child)) continue;
      if (relation === "bookAuthors" || relation === "bookGenres") {
        const key = relation === "bookAuthors" ? "author" : "genre";
        const linked = child[key];
        result.push({ book: parent.title, [key]: isRecord(linked) ? linked.name : linked });
        continue;
      }

      const ref = relation === "purchaseItems" ? "invoice"
        : relation === "transferItems" ? "code" : "orderNumber";
      const { product, productName, ...fields } = child;
      result.push({
        [ref]: parent[ref],
        product: productName ?? (isRecord(product) ? product.name : product),
        ...fields,
      });
    }
  }
  return result;
}
