import { filterReviews } from "../filter-reviews";

const reviews = ["kings-brew", "byte-burger"].map((appId) => ({
  appId,
  appName: appId.replace("-", " "),
  appEmoji: "",
  id: 12,
  userId: 1,
  productId: 2,
  rating: 4,
  user: { id: 1, fullName: "Ana", email: "ana@example.test" },
}));

it("keeps searches scoped to the chosen brand even with duplicate review IDs", () => {
  expect(filterReviews(reviews, "byte-burger", "#12")).toEqual([reviews[1]]);
  expect(filterReviews(reviews, "kings-brew", " EXAMPLE.test ")).toEqual([reviews[0]]);
  expect(filterReviews(reviews, "ALL", "item #2")).toEqual(reviews);
  expect(filterReviews(reviews, "ALL", "")).toEqual(reviews);
});
