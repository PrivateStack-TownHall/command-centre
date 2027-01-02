import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowLeftRight,
  Bell,
  BookOpen,
  Boxes,
  Briefcase,
  Building,
  Building2,
  Coffee,
  Compass,
  CreditCard,
  FolderKanban,
  Globe,
  Heart,
  History,
  Home,
  ImageIcon,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Newspaper,
  Package,
  PenLine,
  Receipt,
  Sandwich,
  ScrollText,
  Settings,
  ShoppingCart,
  Star,
  Store,
  Tag,
  Tags,
  ThumbsUp,
  Truck,
  UserCheck,
  Users,
  UtensilsCrossed,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

import { APPLICATIONS } from "@/lib/constants";
import type { BadgeColor } from "@/lib/badge-variants";

import { createEntityColumns } from "../columns/createEntityColumns";
import { categoryColumns } from "../columns/category.columns";
import { imageColumns } from "../columns/image.columns";

const getApp = (id: string) => APPLICATIONS.find((app) => app.id === id)!;

/**
 * Query params a list endpoint actually accepts, taken from its swagger.
 * Anything not declared here is never sent to the backend.
 */
export interface ResourceParamsConfig {
  /** Server-side `?search=`. Without it the search box filters the
   *  already-loaded rows in the browser instead. */
  search?: boolean;
  /** Category-style filter, e.g. `?categoryId=` or Leather Shelf's
   *  `?genreId=`. Dropdown options come from another resource of the
   *  same app (`optionsFrom` is that resource's key). */
  category?: { param: string; optionsFrom: string };
  /** Server-side `?sort=` & `?order=`. */
  sort?: boolean;
}

export interface ResourceConfig {
  key: string;
  label: string;
  /** Shown on the resource's stat card. */
  icon: LucideIcon;
  endpoint: string;
  /** A child table returned as part of the parent list. */
  relation?: "bookAuthors" | "bookGenres" | "orderItems" | "purchaseItems" | "transferItems";
  /** Server-side `?page=` & `?limit=` with a `meta` block in the response. */
  paginated?: boolean;
  /** The list endpoint needs an admin bearer token, which Command Centre
   *  doesn't have. The resource stays visible (its count can still come
   *  from /stats) but can't be opened or fetched. */
  requiresAuth?: boolean;
  params?: ResourceParamsConfig;
  /** Dot-path into the app's /stats response, e.g. "products.total".
   *  Used to show a badge count without having to fetch the full tab. */
  statsKey?: string;
  // Heterogeneous entity column definitions across apps (Coffee, Burger, Category, Image)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns?: ColumnDef<any>[];
}

export interface DetailConfig {
  /** Tab label used inside the slide-over panel, e.g. "Reviews", "Comments". */
  label: string;
  /** Builds the nested endpoint for one parent row, e.g.
   *  bookId => `/books/${bookId}/reviews`. */
  endpoint: (parentId: string | number) => string;
  /** Which resource's rows are clickable to open this panel. */
  parentResourceKey: string;
}

/**
 * Path of a public (no token) cross-app endpoint.
 *  - a string → available at that path
 *  - `null`   → planned but not available yet (shown as "Coming soon")
 *  - omitted  → not applicable to this application (not listed at all)
 */
export type PublicEndpoint = string | null;

export interface PublicEndpointsConfig {
  /** Flat list of every review, e.g. GET /reviews. */
  reviews?: PublicEndpoint;
  /** Unscoped list of every order, e.g. GET /public/orders. */
  orders?: PublicEndpoint;
}

export interface ApplicationConfig {
  app: (typeof APPLICATIONS)[number];
  emoji: string;
  color: BadgeColor;
  entityName: string;
  entityPluralName: string;
  resources: ResourceConfig[];
  /** Present only for apps confirmed (via swagger) to have GET /stats. */
  statsEndpoint?: string;
  /** Liveness check. "/health" where it exists; the commerce apps without
   *  it answer GET "/" with `{ success: true }`, which is enough for UP/DOWN. */
  healthEndpoint?: string;
  docsEndpoint?: string;
  /** Public endpoints used by the cross-app pages (Reviews, Orders). */
  publicEndpoints?: PublicEndpointsConfig;
  /** Contextual "click a row to see related items" panel — used where
   *  the real API nests a sub-resource under its parent instead of
   *  exposing a flat list endpoint (confirmed per-app from swagger). */
  detail?: DetailConfig;
}

/** Main-entity list params shared by every commerce-core backend
 *  (GET /coffees, /menu, /burgers, /inventory, /catalog). */
const COMMERCE_ENTITY_PARAMS: ResourceParamsConfig = {
  search: true,
  category: { param: "categoryId", optionsFrom: "categories" },
  sort: true,
};

const defineResources = (resources: ResourceConfig[]): ResourceConfig[] => resources;

const commerceEntityColumns = (
  icon: Parameters<typeof createEntityColumns>[0]["icon"],
  color: BadgeColor,
  unitLabel: string,
) => createEntityColumns({ icon, color, unitLabel });

const publicAuditLogs: ResourceConfig = {
  key: "auditLogs", label: "Audit Logs", icon: ScrollText, endpoint: "/public/audit-logs",
};

const commerceResources: ResourceConfig[] = [
  { key: "favorites", label: "Favorites", icon: Heart, endpoint: "/public/favorites", statsKey: "favorites.total" },
  { key: "cart", label: "Cart Items", icon: ShoppingCart, endpoint: "/public/cart" },
  { key: "orderItems", label: "Order Items", icon: Receipt, endpoint: "/public/orders", relation: "orderItems" },
  { key: "payments", label: "Payments", icon: CreditCard, endpoint: "/public/payments", statsKey: "payments.total" },
  { key: "statusHistory", label: "Status History", icon: History, endpoint: "/public/order-status-history" },
  { ...publicAuditLogs, endpoint: "/audit-logs", requiresAuth: true },
];

export const APPLICATION_CONFIG = {
  "kings-brew": {
    app: getApp("kings-brew"),
    emoji: "☕",
    color: "coffee",
    entityName: "Coffee",
    entityPluralName: "Coffees",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: "/reviews", orders: "/public/orders" },

    resources: defineResources([
      {
        key: "entities",
        label: "Coffees",
        icon: Coffee,
        endpoint: "/coffees",
        paginated: true,
        params: COMMERCE_ENTITY_PARAMS,
        statsKey: "products.total",
        columns: commerceEntityColumns(Coffee, "coffee", "per cup"),
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/coffee-categories", statsKey: "categories.total", columns: categoryColumns },
      { key: "images", label: "Images", icon: ImageIcon, endpoint: "/coffee-images", statsKey: "images.total", columns: imageColumns },
      ...commerceResources,
    ]),
  } as ApplicationConfig,

  "castle-kitchen": {
    app: getApp("castle-kitchen"),
    emoji: "🥩",
    color: "restaurant",
    entityName: "Menu",
    entityPluralName: "Menu",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: "/reviews", orders: "/public/orders" },

    resources: defineResources([
      {
        key: "entities",
        label: "Menu",
        icon: UtensilsCrossed,
        endpoint: "/menu",
        paginated: true,
        params: COMMERCE_ENTITY_PARAMS,
        statsKey: "products.total",
        columns: commerceEntityColumns(UtensilsCrossed, "restaurant", "per plate"),
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/menu-categories", statsKey: "categories.total", columns: categoryColumns },
      { key: "images", label: "Images", icon: ImageIcon, endpoint: "/menu-images", statsKey: "images.total", columns: imageColumns },
      ...commerceResources,
    ]),
  } as ApplicationConfig,

  "byte-burger": {
    app: getApp("byte-burger"),
    emoji: "🍔",
    color: "burger",
    entityName: "Burger",
    entityPluralName: "Burgers",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: "/reviews", orders: "/public/orders" },

    resources: defineResources([
      {
        key: "entities",
        label: "Burgers",
        icon: Sandwich,
        endpoint: "/burgers",
        paginated: true,
        params: COMMERCE_ENTITY_PARAMS,
        statsKey: "products.total",
        columns: commerceEntityColumns(Sandwich, "burger", "per burger"),
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/burger-categories", statsKey: "categories.total", columns: categoryColumns },
      { key: "images", label: "Images", icon: ImageIcon, endpoint: "/burger-images", statsKey: "images.total", columns: imageColumns },
      ...commerceResources,
    ]),
  } as ApplicationConfig,

  "quantum-mart": {
    app: getApp("quantum-mart"),
    emoji: "🛒",
    color: "mart",
    entityName: "Inventory",
    entityPluralName: "Inventory",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: "/reviews", orders: "/public/orders" },

    resources: defineResources([
      {
        key: "entities",
        label: "Inventory",
        icon: ShoppingCart,
        endpoint: "/inventory",
        paginated: true,
        params: COMMERCE_ENTITY_PARAMS,
        statsKey: "products.total",
        columns: commerceEntityColumns(ShoppingCart, "mart", "per item"),
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/inventory-categories", statsKey: "categories.total", columns: categoryColumns },
      { key: "images", label: "Images", icon: ImageIcon, endpoint: "/inventory-images", statsKey: "images.total", columns: imageColumns },
      ...commerceResources,
    ]),
  } as ApplicationConfig,

  "trade-hub": {
    app: getApp("trade-hub"),
    emoji: "🏪",
    color: "ecommerce",
    entityName: "Catalog",
    entityPluralName: "Catalog",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: "/reviews", orders: "/public/orders" },

    resources: defineResources([
      {
        key: "entities",
        label: "Catalog",
        icon: Store,
        endpoint: "/catalog",
        paginated: true,
        params: COMMERCE_ENTITY_PARAMS,
        statsKey: "products.total",
        columns: commerceEntityColumns(Store, "ecommerce", "per item"),
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/catalog-categories", statsKey: "categories.total", columns: categoryColumns },
      { key: "images", label: "Images", icon: ImageIcon, endpoint: "/catalog-images", statsKey: "images.total", columns: imageColumns },
      ...commerceResources,
    ]),
  } as ApplicationConfig,

  codigram: {
    app: getApp("codigram"),
    emoji: "📸",
    color: "pink",
    entityName: "Post",
    entityPluralName: "Posts",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",

    resources: defineResources([
      {
        key: "posts",
        label: "Posts",
        icon: Newspaper,
        endpoint: "/posts",
        statsKey: "posts.total",
        params: { category: { param: "categoryId", optionsFrom: "categories" } },
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/post-categories", statsKey: "categories.total" },
      { key: "comments", label: "Comments", icon: MessageCircle, endpoint: "/public/post-comments", statsKey: "comments.total" },
      { key: "likes", label: "Likes", icon: ThumbsUp, endpoint: "/public/post-likes", statsKey: "likes.total" },
      { key: "notifications", label: "Notifications", icon: Bell, endpoint: "/public/notifications", statsKey: "notifications.total" },
      publicAuditLogs,
    ]),

    detail: {
      label: "Comments",
      endpoint: (postId) => `/posts/${postId}/comments`,
      parentResourceKey: "posts",
    },
  } as ApplicationConfig,

  "pineapple-stack": {
    app: getApp("pineapple-stack"),
    emoji: "🍍",
    color: "pineapple",
    entityName: "Thread",
    entityPluralName: "Threads",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",

    resources: defineResources([
      {
        key: "threads",
        label: "Threads",
        icon: MessagesSquare,
        endpoint: "/threads",
        statsKey: "threads.total",
        // `?category=` also exists, but takes a free-text name and there is
        // no categories endpoint to build a dropdown from — search only.
        params: { search: true },
      },
      { key: "comments", label: "Comments", icon: MessageCircle, endpoint: "/public/thread-comments", statsKey: "comments.total" },
      { key: "likes", label: "Likes", icon: ThumbsUp, endpoint: "/public/thread-likes", statsKey: "likes.total" },
      { key: "stars", label: "Stars", icon: Star, endpoint: "/public/thread-stars", statsKey: "stars.total" },
      { key: "notifications", label: "Notifications", icon: Bell, endpoint: "/public/notifications", statsKey: "notifications.total" },
      publicAuditLogs,
    ]),

    detail: {
      label: "Comments",
      endpoint: (threadId) => `/threads/${threadId}/comments`,
      parentResourceKey: "threads",
    },
  } as ApplicationConfig,

  "leather-shelf": {
    app: getApp("leather-shelf"),
    emoji: "📚",
    color: "leather",
    entityName: "Book",
    entityPluralName: "Books",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: "/public/reviews" },

    resources: defineResources([
      {
        key: "books",
        label: "Books",
        icon: BookOpen,
        endpoint: "/books",
        statsKey: "books.total",
        params: { search: true, category: { param: "genreId", optionsFrom: "genres" } },
      },
      { key: "genres", label: "Genres", icon: Tags, endpoint: "/genres", statsKey: "genres.total" },
      { key: "authors", label: "Authors", icon: PenLine, endpoint: "/authors", statsKey: "authors.total" },
      { key: "publishers", label: "Publishers", icon: Building2, endpoint: "/publishers", statsKey: "publishers.total" },
      { key: "bookAuthors", label: "Book Authors", icon: PenLine, endpoint: "/books", relation: "bookAuthors" },
      { key: "bookGenres", label: "Book Genres", icon: Tags, endpoint: "/books", relation: "bookGenres" },
      publicAuditLogs,
    ]),

    // A selected book can still show its own reviews in the detail panel.
    detail: {
      label: "Reviews",
      endpoint: (bookId) => `/books/${bookId}/reviews`,
      parentResourceKey: "books",
    },
  } as ApplicationConfig,

  "m-ployee": {
    app: getApp("m-ployee"),
    emoji: "👨‍💼",
    color: "employee",
    entityName: "Employee",
    entityPluralName: "Employees",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",

    resources: defineResources([
      {
        key: "employees",
        label: "Employees",
        icon: Users,
        endpoint: "/public/employee-profiles",
        statsKey: "employees.total",
      },
      { key: "dependents", label: "Dependents", icon: UserCheck, endpoint: "/public/dependents", statsKey: "dependents.total" },
      { key: "departments", label: "Departments", icon: Building, endpoint: "/departments", statsKey: "departments.total" },
      { key: "jobs", label: "Jobs", icon: Briefcase, endpoint: "/jobs", statsKey: "jobs.total" },
      { key: "regions", label: "Regions", icon: Globe, endpoint: "/regions", statsKey: "regions.total" },
      { key: "countries", label: "Countries", icon: Globe, endpoint: "/countries", statsKey: "countries.total", params: { category: { param: "regionId", optionsFrom: "regions" } } },
      { key: "locations", label: "Locations", icon: MapPin, endpoint: "/locations", statsKey: "locations.total", params: { category: { param: "countryId", optionsFrom: "countries" } } },
      publicAuditLogs,
    ]),

  } as ApplicationConfig,

  waretrack: {
    app: getApp("waretrack"),
    emoji: "📦",
    color: "waretrack",
    entityName: "Product",
    entityPluralName: "Products",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",

    resources: defineResources([
      {
        key: "products",
        label: "Products",
        icon: Package,
        endpoint: "/products",
        statsKey: "products.total",
        params: { search: true, category: { param: "categoryId", optionsFrom: "categories" } },
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/product-categories", statsKey: "categories.total" },
      { key: "warehouses", label: "Warehouses", icon: Warehouse, endpoint: "/warehouses", statsKey: "warehouses.total" },
      { key: "stocks", label: "Stocks", icon: Boxes, endpoint: "/public/stocks", statsKey: "stocks.total" },
      { key: "locations", label: "Warehouse Locations", icon: MapPin, endpoint: "/warehouse-locations", params: { category: { param: "warehouseId", optionsFrom: "warehouses" } } },
      { key: "movements", label: "Movements", icon: History, endpoint: "/public/movements", statsKey: "movements.total" },
      { key: "purchases", label: "Purchases", icon: Receipt, endpoint: "/public/purchases", statsKey: "purchases.total" },
      { key: "purchaseItems", label: "Purchase Items", icon: Receipt, endpoint: "/public/purchases", relation: "purchaseItems" },
      { key: "transfers", label: "Transfers", icon: ArrowLeftRight, endpoint: "/public/transfers", statsKey: "transfers.total" },
      { key: "transferItems", label: "Transfer Items", icon: ArrowLeftRight, endpoint: "/public/transfers", relation: "transferItems" },
      { key: "suppliers", label: "Suppliers", icon: Truck, endpoint: "/suppliers", statsKey: "suppliers.total" },
      { key: "brands", label: "Brands", icon: Tag, endpoint: "/brands", statsKey: "brands.total" },
      { key: "settings", label: "Settings", icon: Settings, endpoint: "/public/settings" },
      publicAuditLogs,
    ]),
  } as ApplicationConfig,

  // ───────────────────────────────────────────────────────────────────
  // Booking Core — public catalogs with nested pagination metadata.
  // ───────────────────────────────────────────────────────────────────
  "medieval-airbnb": {
    app: getApp("medieval-airbnb"),
    emoji: "🏡",
    color: "medieval",
    entityName: "Property",
    entityPluralName: "Properties",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: null, orders: null },

    resources: defineResources([
      {
        key: "entities",
        label: "Properties",
        icon: Home,
        endpoint: "/public/properties",
        paginated: true,
        statsKey: "properties.total",
        columns: [
          { accessorKey: "name", header: "Property" },
          { accessorKey: "place", header: "Location" },
          { accessorKey: "type", header: "Type" },
          { accessorKey: "capacity", header: "Guests" },
          { accessorKey: "price", header: "Price per night" },
          { accessorKey: "rating", header: "Rating" },
        ],
      },
      { key: "bookings", label: "Bookings", icon: Receipt, endpoint: "/public/bookings", paginated: true, statsKey: "bookings.total" },
      { key: "invitations", label: "Invitations", icon: UserCheck, endpoint: "/public/invitations", paginated: true, statsKey: "invitations.total" },
      { key: "favorites", label: "Favorites", icon: Heart, endpoint: "/public/favorites", paginated: true },
      { key: "settings", label: "Settings", icon: Settings, endpoint: "/public/settings" },
    ]),
  } as ApplicationConfig,

  nomad: {
    app: getApp("nomad"),
    emoji: "🧭",
    color: "nomad",
    entityName: "Product",
    entityPluralName: "Products",
    statsEndpoint: "/stats",
    healthEndpoint: "/health",
    publicEndpoints: { reviews: "/public/reviews", orders: null },

    resources: defineResources([
      {
        key: "entities",
        label: "Products",
        icon: Compass,
        endpoint: "/public/products",
        paginated: true,
        statsKey: "products.total",
        columns: [
          { accessorKey: "name", header: "Product" },
          { accessorKey: "brand", header: "Brand" },
          { accessorKey: "category", header: "Category" },
          { accessorKey: "stock", header: "Stock" },
          { accessorKey: "price", header: "Price" },
          { accessorKey: "rentPricePerDay", header: "Rental per day" },
        ],
      },
      { key: "categories", label: "Categories", icon: FolderKanban, endpoint: "/categories" },
      { key: "orderItems", label: "Orders", icon: Receipt, endpoint: "/public/orders", paginated: true, statsKey: "orders.total" },
      { key: "rentals", label: "Rentals", icon: History, endpoint: "/public/rentals", paginated: true, statsKey: "rentals.total" },
      { key: "returns", label: "Returns", icon: ArrowLeftRight, endpoint: "/public/returns", paginated: true, statsKey: "returns.total" },
      { key: "cart", label: "Cart Items", icon: ShoppingCart, endpoint: "/public/cart", paginated: true },
      { key: "favorites", label: "Favorites", icon: Heart, endpoint: "/public/favorites", paginated: true },
    ]),
  } as ApplicationConfig,
} as const;

export type ApplicationId = keyof typeof APPLICATION_CONFIG;
