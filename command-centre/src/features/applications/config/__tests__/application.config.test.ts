import { APPLICATION_CONFIG } from "../application.config";

// The real registry reads deployment URLs from Vite at startup.
jest.mock("@/lib/constants", () => ({ APPLICATIONS: [] }));

describe("application workspace tables", () => {
  it.each(Object.entries(APPLICATION_CONFIG))(
    "%s has unique tabs, valid filter sources and no duplicate standalone menus",
    (_, config) => {
      const keys = config.resources.map((resource) => resource.key);
      expect(new Set(keys).size).toBe(keys.length);
      expect(keys).not.toContain("orders");
      expect(keys).not.toContain("reviews");

      for (const resource of config.resources) {
        const category = resource.params?.category;
        if (category) expect(keys).toContain(category.optionsFrom);
        if (resource.endpoint === "/audit-logs") expect(resource.requiresAuth).toBe(true);
      }
      if (config.publicEndpoints?.orders) {
        expect(keys).toEqual(expect.arrayContaining([
          "cart", "favorites", "payments", "orderItems", "statusHistory",
        ]));
      }
    },
  );
});
