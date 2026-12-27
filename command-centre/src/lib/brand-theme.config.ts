import {
  BookOpen,
  Boxes,
  Camera,
  Coffee,
  Compass,
  Home,
  MessagesSquare,
  Package,
  Sandwich,
  ShoppingCart,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export type CoreGroupKey = "commerce-core" | "operations-core" | "booking-core";

export interface CoreGroupTheme {
  key: CoreGroupKey;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  borderColor: string;
  apiCount: number;
}

export const CORE_GROUP_THEMES: Record<CoreGroupKey, CoreGroupTheme> = {
  "commerce-core": {
    key: "commerce-core",
    label: "Commerce Core",
    shortLabel: "Commerce",
    color: "#F97316",
    softBg: "rgba(249, 115, 22, 0.1)",
    borderColor: "rgba(249, 115, 22, 0.25)",
    apiCount: 5,
  },
  "operations-core": {
    key: "operations-core",
    label: "Operations Core",
    shortLabel: "Operations",
    color: "#14B8A6",
    softBg: "rgba(20, 184, 166, 0.1)",
    borderColor: "rgba(20, 184, 166, 0.25)",
    apiCount: 5,
  },
  "booking-core": {
    key: "booking-core",
    label: "Booking / Rental Core",
    shortLabel: "Booking",
    color: "#06B6D4",
    softBg: "rgba(6, 182, 212, 0.1)",
    borderColor: "rgba(6, 182, 212, 0.25)",
    apiCount: 2,
  },
};

export interface BrandTheme {
  id: string;
  name: string;
  shortName: string;
  category: string;
  coreGroup: CoreGroupKey;
  color: string;
  accentDark: string;
  softBg: string;
  icon: LucideIcon;
  platformTitle: string;
  headline: string;
  subtitle: string;
  scriptTagline: string;
  dockTagline?: string;
  defaultView?: "table" | "grid";
  brandPillars: string[];
  bannerGradient: string;
}

export const BRAND_THEMES: Record<string, BrandTheme> = {
  "kings-brew": {
    id: "kings-brew",
    name: "Kings Brew",
    shortName: "KB",
    category: "Coffee & Beverages",
    coreGroup: "commerce-core",
    color: "#8B5E3C",
    accentDark: "#5C3A21",
    softBg: "#FDF8F4",
    icon: Coffee,
    platformTitle: "Coffee Ordering Platform",
    headline: "Great Coffee Brings People Together.",
    subtitle: "Manage coffees, categories, images, reviews and orders for Kings Brew.",
    scriptTagline: "Good Coffee\nBetter People",
    dockTagline: "Build\nConnect\nScale\nTogether",
    brandPillars: ["COFFEE", "COMMUNITY", "EVERYDAY"],
    bannerGradient:
      "linear-gradient(125deg, #FBF6F1 0%, #F3E6D8 48%, #6F4528 100%)",
  },
  "castle-kitchen": {
    id: "castle-kitchen",
    name: "Castle Kitchen",
    shortName: "CK",
    category: "Food & F&B",
    coreGroup: "commerce-core",
    color: "#7F1D1D",
    accentDark: "#581111",
    softBg: "#FEF2F2",
    icon: UtensilsCrossed,
    platformTitle: "Food Ordering Platform",
    headline: "Delicious Food Brings People Together.",
    subtitle: "Manage menus, categories, images, reviews and orders for Castle Kitchen.",
    scriptTagline: "Good Food\nBetter Moments",
    dockTagline: "Build\nConnect\nScale\nTogether",
    brandPillars: ["FOOD", "PEOPLE", "MEMORIES", "EVERYDAY"],
    bannerGradient:
      "linear-gradient(125deg, #FFF5F5 0%, #FCE7E7 48%, #7F1D1D 100%)",
  },
  "trade-hub": {
    id: "trade-hub",
    name: "Trade Hub",
    shortName: "TH",
    category: "Consumer Electronics",
    coreGroup: "commerce-core",
    color: "#22C55E",
    accentDark: "#15803D",
    softBg: "#F0FDF4",
    icon: ShoppingCart,
    platformTitle: "Electronics Store",
    headline: "Electronics for Work and Play.",
    subtitle: "Check electronics inventory, prices, and product categories at Trade Hub.",
    scriptTagline: "Sound, Screens\n& More",
    dockTagline: "Work\nPlay\nConnect",
    brandPillars: ["LAPTOPS", "PHONES", "CAMERAS", "AUDIO"],
    bannerGradient:
      "linear-gradient(125deg, #F2FDF6 0%, #DCFCE7 48%, #0F5132 100%)",
  },
  "byte-burger": {
    id: "byte-burger",
    name: "Byte Burger",
    shortName: "BB",
    category: "Food & Quick Service",
    coreGroup: "commerce-core",
    color: "#DC2626",
    accentDark: "#991B1B",
    softBg: "#FEF2F2",
    icon: Sandwich,
    platformTitle: "Burger Ordering Platform",
    headline: "Bigger Bites. Better Days.",
    subtitle: "Manage menus, categories, images, reviews and orders for Byte Burger.",
    scriptTagline: "Good Burger\nBrighter Days",
    dockTagline: "Build\nConnect\nScale\nTogether",
    brandPillars: ["BURGERS", "PEOPLE", "FLAVOR", "EVERYDAY"],
    bannerGradient:
      "linear-gradient(125deg, #FFF5F5 0%, #FEE2E2 48%, #881313 100%)",
  },
  "quantum-mart": {
    id: "quantum-mart",
    name: "Quantum Mart",
    shortName: "QM",
    category: "Smart Home & AI",
    coreGroup: "commerce-core",
    color: "#2563EB",
    accentDark: "#1D4ED8",
    softBg: "#EFF6FF",
    icon: Boxes,
    platformTitle: "Smart Home, IoT & AI Store",
    headline: "Smarter Devices for a Connected Home.",
    subtitle: "Explore smart home systems, IoT sensors, and AI assistants at Quantum Mart.",
    scriptTagline: "A Smarter\nHome",
    dockTagline: "Smart\nHome\nTech",
    brandPillars: ["SMART HOME", "IoT", "AI", "AUTOMATION"],
    bannerGradient:
      "linear-gradient(125deg, #F3F8FF 0%, #DBEAFE 48%, #1D4ED8 100%)",
  },
  "pineapple-stack": {
    id: "pineapple-stack",
    name: "Pineapple Stack",
    shortName: "PS",
    category: "Community Forum",
    coreGroup: "operations-core",
    color: "#EAB308",
    accentDark: "#A16207",
    softBg: "#FEFCE8",
    icon: MessagesSquare,
    platformTitle: "Community Forum",
    headline: "Ask Questions. Share Answers.",
    subtitle: "Browse forum threads, comments, likes, and starred discussions.",
    scriptTagline: "Join the\nConversation",
    dockTagline: "Ask\nShare\nLearn",
    brandPillars: ["ASK", "DISCUSS", "LEARN", "CONNECT"],
    bannerGradient:
      "linear-gradient(125deg, #FFFDF0 0%, #FEF3C7 48%, #A16207 100%)",
  },
  "m-ployee": {
    id: "m-ployee",
    name: "M-ployee",
    shortName: "MP",
    category: "HR & People",
    coreGroup: "operations-core",
    color: "#4F46E5",
    accentDark: "#3730A3",
    softBg: "#EEF2FF",
    icon: Users,
    platformTitle: "Human Resource Management Platform",
    headline: "People Drive Progress.",
    subtitle: "Manage employees, streamline HR operations, and build a better workplace.",
    scriptTagline: "Great People\nBuild Greater\nTogether",
    dockTagline: "People\nProcess\nProgress\nTogether",
    brandPillars: ["PEOPLE", "CULTURE", "GROWTH", "A BRIGHTER", "TOMORROW"],
    bannerGradient:
      "linear-gradient(125deg, #F5F6FF 0%, #E0E7FF 48%, #312E81 100%)",
  },
  codigram: {
    id: "codigram",
    name: "Codigram",
    shortName: "CG",
    category: "Creative & Digital",
    coreGroup: "operations-core",
    color: "#EC4899",
    accentDark: "#9D174D",
    softBg: "#FDF2F8",
    icon: Camera,
    platformTitle: "Social Media Platform",
    headline: "Capture Ideas. Create Possibilities.",
    subtitle: "Manage posts, categories, images, and creative content for Codigram.",
    scriptTagline: "Turn Moments\nInto Stories",
    dockTagline: "Create\nShare\nPersonalize\nTogether",
    defaultView: "grid",
    brandPillars: ["CREATE", "SHARE", "INSPIRE", "TOGETHER"],
    bannerGradient:
      "linear-gradient(125deg, #FFF5FA 0%, #FCE7F3 48%, #831843 100%)",
  },
  "leather-shelf": {
    id: "leather-shelf",
    name: "Leather Shelf",
    shortName: "LS",
    category: "Fashion & Literature",
    coreGroup: "operations-core",
    color: "#92400E",
    accentDark: "#652B09",
    softBg: "#FFFBEB",
    icon: BookOpen,
    platformTitle: "Digital Library & Knowledge Management",
    headline: "Collect. Organize. Read. Grow.",
    subtitle: "Manage your books, build collections, and keep knowledge within reach.",
    scriptTagline: "Good Books\nBetter Minds\nBrighter Tomorrow",
    dockTagline: "Good\nBooks\nBetter\nPeople",
    brandPillars: ["READ", "ORGANIZE", "DISCOVER", "LEARN", "A BRIGHTER", "TOMORROW"],
    bannerGradient:
      "linear-gradient(125deg, #FFFBF2 0%, #FDE68A 48%, #5C2808 100%)",
  },
  waretrack: {
    id: "waretrack",
    name: "WareTrack",
    shortName: "WT",
    category: "Logistics & Warehouse",
    coreGroup: "operations-core",
    color: "#14B8A6",
    accentDark: "#0F766E",
    softBg: "#F0FDFA",
    icon: Package,
    platformTitle: "Warehouse Management System",
    headline: "Track Smarter. Move Faster.",
    subtitle: "Manage inventory, locations, stock movements, and keep your warehouse running efficiently.",
    scriptTagline: "Right Stock\nRight Place\nBrighter Business",
    dockTagline: "Track\nSmarter\nMove Faster",
    brandPillars: ["INVENTORY", "LOCATION", "MOVEMENT", "EFFICIENCY", "A BRIGHTER", "TOMORROW"],
    bannerGradient:
      "linear-gradient(125deg, #F2FDFB 0%, #CCFBF1 48%, #0F2942 100%)",
  },
  "medieval-airbnb": {
    id: "medieval-airbnb",
    name: "Medieval Airbnb",
    shortName: "MA",
    category: "Rental & Hospitality",
    coreGroup: "booking-core",
    color: "#D6896C",
    accentDark: "#8B4A32",
    softBg: "#FDF6F3",
    icon: Home,
    platformTitle: "Unique Stays in a Timeless World",
    headline: "Discover extraordinary places, from grand castles to cozy medieval cottages.",
    subtitle: "Book. Stay. Create Unforgettable Stories.",
    scriptTagline: "More\nThan a Stay\nA Story Awaits",
    dockTagline: "More\nThan a Stay\nA Story Awaits",
    brandPillars: ["EXPLORE", "STAY", "EXPERIENCE", "DISCOVER", "A BRIGHTER", "TOMORROW"],
    bannerGradient:
      "linear-gradient(125deg, #FDF8F5 0%, #F5E1D8 48%, #5C3424 100%)",
  },
  nomad: {
    id: "nomad",
    name: "Nomad",
    shortName: "ND",
    category: "Outdoor Gear Rental",
    coreGroup: "booking-core",
    color: "#0891B2",
    accentDark: "#0E7490",
    softBg: "#ECFEFF",
    icon: Compass,
    platformTitle: "Outdoor Gear Rental",
    headline: "Rent Gear for Your Next Adventure.",
    subtitle: "Browse tents, backpacks, and camping equipment for rent.",
    scriptTagline: "Pack Light\nExplore More",
    dockTagline: "Rent\nPack\nExplore",
    brandPillars: ["TENTS", "BACKPACKS", "CAMPING", "HIKING"],
    bannerGradient:
      "linear-gradient(125deg, #F2FCFF 0%, #CFFAFE 48%, #0F3748 100%)",
  },
};

export const ORDERED_BRAND_IDS = [
  "kings-brew",
  "castle-kitchen",
  "trade-hub",
  "byte-burger",
  "quantum-mart",
  "pineapple-stack",
  "m-ployee",
  "codigram",
  "leather-shelf",
  "waretrack",
  "medieval-airbnb",
  "nomad",
] as const;

export function getBrandTheme(appId: string): BrandTheme {
  return (
    BRAND_THEMES[appId] ?? {
      id: appId,
      name: appId,
      shortName: appId.slice(0, 2).toUpperCase(),
      category: "Application",
      coreGroup: "commerce-core",
      color: "#0F2D6B",
      accentDark: "#0A204E",
      softBg: "#F8FAFC",
      icon: Boxes,
      platformTitle: "Ecosystem Application",
      headline: "Unified Ecosystem Application.",
      subtitle: "Explore live application data and resources.",
      scriptTagline: "Stronger Together",
      brandPillars: ["ONE GROUP", "ONE VISION", "ENDLESS IMPACT"],
      bannerGradient: "linear-gradient(125deg, #F8FAFC 0%, #E2E8F0 50%, #0F2D6B 100%)",
    }
  );
}

export function filterBrandIds(core: CoreGroupKey | "ALL", search: string) {
  const query = search.trim().toLowerCase().replace(/[-\s]+/g, "");
  return ORDERED_BRAND_IDS.filter((id) => {
    const brand = getBrandTheme(id);
    if (core !== "ALL" && core !== brand.coreGroup) return false;
    return [
      id,
      brand.name,
      brand.category,
      brand.platformTitle,
      CORE_GROUP_THEMES[brand.coreGroup].label,
    ].some((field) => field.toLowerCase().replace(/[-\s]+/g, "").includes(query));
  });
}
