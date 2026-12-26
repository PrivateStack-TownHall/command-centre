export interface CommandCentreApplication {
  id: string;
  name: string;
  emoji: string;
  rawStats?: Record<string, unknown> | null;

  health: {
    status: string;
    application: string;
    database: string;
    version: string;
    timestamp: string;
    uptime: number;
  };

  stats: {
    application: {
      name: string;
      type: string;
    };

    products: {
      total: number;
      active: number;
      inactive: number;
    };

    categories: {
      total: number;
    };

    images: {
      total: number;
    };

    reviews: {
      total: number;
      averageRating: number;
    };

    orders: {
      total: number;
      pending: number;
      completed: number;
      cancelled: number;
    };

    payments: {
      total: number;
      success: number;
      failed: number;
    };

    favorites: {
      total: number;
    };

    latest: {
      product: string;
      review: string;
      order: string;
    };
  };

  monitoring: {
    application: string;

    node: {
      version: string;
      uptime: number;
      platform: string;
      environment: string;
    };

    memory: {
      rss: number;
      heapTotal: number;
      heapUsed: number;
      external: number;
    };

    database: {
      status: string;
      latency: number;
    };

    response: {
      generatedAt: string;
    };
  };

  activities: {
    id: string;
    type: string;
    entity: string;
    title: string;
    description: string;
    createdAt: string;
    application: string;
  }[];

  orders: CommandCentreOrderSummary[];

  reviews: CommandCentreReviewSummary[];

  favorites: unknown[];

  cart: unknown[];

  payments: unknown[];

  orderStatusHistory: unknown[];
}

export interface CommandCentreOrderSummary {
  id: number | string | null;
  orderNumber: string | null;
  status: string | null;
  totalAmount: number | null;
  customerName: string | null;
  itemCount: number;
  createdAt: string | null;
  user?: { fullName: string };
  items?: unknown[];
}

export interface CommandCentreReviewSummary {
  id: number | string | null;
  productId: number | string | null;
  productName: string | null;
  rating: number | null;
  comment: string | null;
  customerName: string | null;
  createdAt: string | null;
  user?: { fullName: string };
  product?: { name: string };
}
