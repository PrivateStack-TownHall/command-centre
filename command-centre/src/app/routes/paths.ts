export const PATHS = {
  COMMANDCENTRE: "/",
  APPLICATIONS: "/applications",
  REVIEWS: "/reviews",
  REVIEW_DETAIL: "/reviews/:appId/:reviewId",
  ORDERS: "/orders",
  ORDER_DETAIL: "/orders/:appId/:orderId",
  MONITORING: "/monitoring",
  ECOSYSTEM_MAP: "/ecosystem-map",
} as const;

export const buildOrderDetailPath = (
  appId: string,
  orderId: string | number,
) => `/orders/${encodeURIComponent(appId)}/${encodeURIComponent(String(orderId))}`;

export const buildReviewDetailPath = (
  appId: string,
  reviewId: string | number,
) => `/reviews/${encodeURIComponent(appId)}/${encodeURIComponent(String(reviewId))}`;

export const APPLICATION_PATHS = {
  KINGS_BREW: "kings-brew",
  CASTLE_KITCHEN: "castle-kitchen",
  TRADE_HUB: "trade-hub",
  BYTE_BURGER: "byte-burger",
  QUANTUM_MART: "quantum-mart",
  PINEAPPLE_STACK: "pineapple-stack",
  M_PLOYEE: "m-ployee",
  CODIGRAM: "codigram",
  MEDIEVAL_AIRBNB: "medieval-airbnb",
  LEATHER_SHELF: "leather-shelf",
} as const;
