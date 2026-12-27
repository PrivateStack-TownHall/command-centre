import { buildOrderDetailPath, buildReviewDetailPath } from "@/app/routes/paths";
import {
  BRAND_THEMES,
  CORE_GROUP_THEMES,
  filterBrandIds,
  getBrandTheme,
  ORDERED_BRAND_IDS,
} from "../brand-theme.config";

describe("brand-theme.config", () => {
  it("combines core and brand searches in the directory and map", () => {
    expect(filterBrandIds("ALL", "  kings-brew ")).toEqual(["kings-brew"]);
    expect(filterBrandIds("operations-core", "mployee")).toEqual(["m-ployee"]);
    expect(filterBrandIds("commerce-core", "nomad")).toEqual([]);
    expect(filterBrandIds("booking-core", "")).toEqual(["medieval-airbnb", "nomad"]);
    expect(filterBrandIds("ALL", "")).toEqual(ORDERED_BRAND_IDS);
  });

  it("defines all 12 ordered brands with valid hex colors and core groups", () => {
    expect(ORDERED_BRAND_IDS).toHaveLength(12);

    for (const id of ORDERED_BRAND_IDS) {
      const theme = BRAND_THEMES[id];
      expect(theme).toBeDefined();
      expect(theme.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(CORE_GROUP_THEMES[theme.coreGroup]).toBeDefined();
      expect(theme.brandPillars.length).toBeGreaterThan(0);
    }
  });

  it("distributes 5 commerce-core, 5 operations-core, and 2 booking-core apps", () => {
    const counts = {
      "commerce-core": 0,
      "operations-core": 0,
      "booking-core": 0,
    };
    for (const id of ORDERED_BRAND_IDS) {
      counts[getBrandTheme(id).coreGroup] += 1;
    }

    expect(counts).toEqual({
      "commerce-core": 5,
      "operations-core": 5,
      "booking-core": 2,
    });
  });

  it("falls back gracefully for unknown app IDs", () => {
    const fallback = getBrandTheme("custom-service");
    expect(fallback.id).toBe("custom-service");
    expect(fallback.color).toBe("#0F2D6B");
  });
});

describe("detail route builders", () => {
  it("encodes order and review detail URLs cleanly", () => {
    expect(buildOrderDetailPath("kings-brew", "KB-SEED-0001")).toBe(
      "/orders/kings-brew/KB-SEED-0001",
    );
    expect(buildReviewDetailPath("leather-shelf", 42)).toBe(
      "/reviews/leather-shelf/42",
    );
  });
});
