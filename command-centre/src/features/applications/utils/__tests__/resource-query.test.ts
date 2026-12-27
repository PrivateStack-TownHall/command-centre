import {
  buildResourceParams,
  filterRowsBySearch,
  getResourceRows,
  type ResourceFilterState,
} from "../resource-query";

const state: ResourceFilterState = {
  search: "espresso",
  categoryId: "3",
  sort: "price",
  order: "asc",
  page: 2,
  limit: 10,
};

describe("buildResourceParams", () => {
  it("sends every param for a commerce-style paginated resource", () => {
    expect(
      buildResourceParams(
        {
          paginated: true,
          params: {
            search: true,
            category: { param: "categoryId", optionsFrom: "categories" },
            sort: true,
          },
        },
        state,
      ),
    ).toEqual({
      search: "espresso",
      categoryId: "3",
      sort: "price",
      order: "asc",
      page: 2,
      limit: 10,
    });
  });

  it("uses the resource's own category param name", () => {
    expect(
      buildResourceParams(
        {
          params: {
            search: true,
            category: { param: "genreId", optionsFrom: "genres" },
          },
        },
        state,
      ),
    ).toEqual({ search: "espresso", genreId: "3" });
  });

  it("sends nothing for a resource that declares no params", () => {
    expect(buildResourceParams({}, state)).toBeUndefined();
    expect(buildResourceParams(undefined, state)).toBeUndefined();
  });

  it("drops empty search and category values", () => {
    expect(
      buildResourceParams(
        {
          params: {
            search: true,
            category: { param: "categoryId", optionsFrom: "categories" },
          },
        },
        { ...state, search: "   ", categoryId: "" },
      ),
    ).toBeUndefined();
  });
});

describe("filterRowsBySearch", () => {
  const rows = [
    { id: 1, name: "Electronics", description: "Gadgets" },
    { id: 2, name: "Books", description: "Paper" },
    { id: 12, name: "Toys", description: null },
  ];

  it("returns all rows for an empty keyword", () => {
    expect(filterRowsBySearch(rows, "  ")).toBe(rows);
  });

  it("matches string fields case-insensitively", () => {
    expect(filterRowsBySearch(rows, "GADG")).toEqual([rows[0]]);
  });

  it("matches number fields", () => {
    expect(filterRowsBySearch(rows, "12")).toEqual([rows[2]]);
  });

  it("matches names shown in nested review, image and book rows", () => {
    const related = [
      { user: { fullName: "Ana Jones" } },
      { product: { name: "Latte" } },
      { authors: [{ author: { name: "Maya" } }] },
    ];
    expect(filterRowsBySearch(related, "  JONES ")).toEqual([related[0]]);
    expect(filterRowsBySearch(related, "latte")).toEqual([related[1]]);
    expect(filterRowsBySearch(related, "maya")).toEqual([related[2]]);
  });
});

describe("getResourceRows", () => {
  it("keeps the parent list intact and includes every matching book link", () => {
    const books = [{ title: "River", authors: [{ author: { name: "Lin" } }, { author: { name: "Joe" } }], genres: [{ genre: { name: "Travel" } }] }];
    expect(getResourceRows(books, "bookAuthors")).toEqual([
      { book: "River", author: "Lin" }, { book: "River", author: "Joe" },
    ]);
    expect(getResourceRows(books, "bookGenres")).toEqual([{ book: "River", genre: "Travel" }]);
    expect(getResourceRows(books)).toBe(books);
    expect(books[0].authors).toHaveLength(2);
  });

  it("keeps the original order item name and allows searching by parent number", () => {
    const rows = getResourceRows([
      { orderNumber: "AB1", items: [{ productName: "Latte", product: { name: "New" }, quantity: 2 }] },
      { orderNumber: "AB2", items: [] }, null, {},
    ], "orderItems");
    expect(filterRowsBySearch(rows, "ab1")).toEqual([{ orderNumber: "AB1", product: "Latte", quantity: 2 }]);
  });

  it("keeps warehouse item counts separate from purchases and transfers", () => {
    const items = [{ product: { name: "Box" }, quantity: 3 }, { product: { name: "Tape" }, quantity: 1 }];
    expect(getResourceRows([{ invoice: "P1", items }], "purchaseItems")).toHaveLength(2);
    expect(getResourceRows([{ code: "T1", items }], "transferItems")[1]).toEqual({ code: "T1", product: "Tape", quantity: 1 });
  });
});
