import { getCurrentUser, type SharedEvent } from "@/lib/storage";
import { api } from "@/lib/api";

export type GuestStatus = "confirmed" | "pending" | "declined";
export type GuestGroup = "family" | "friends" | "colleagues" | "other";
export type GuestGender = "male" | "female" | "other" | "";
export type DietaryRequirement =
  | "none"
  | "vegan"
  | "vegetarian"
  | "gluten-free"
  | "halal"
  | "kosher"
  | "other";

export interface DashboardGuest {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age: number | "";
  gender: GuestGender;
  dietaryRequirements: DietaryRequirement;
  group: GuestGroup;
  status: GuestStatus;
  plusOne: boolean;
  plusOneForGuestId?: number | null;
  menuId?: string;
  tableId?: number | null;
}

export interface WeddingMenuSection {
  title: "Appetizer" | "Soup / Broth" | "Main Course" | "Dessert" | "Dinner";
  items: string[];
}

export interface WeddingMenu {
  id: string;
  name: string;
  type: "traditional" | "vegan" | "vegetarian" | "fasting";
  tier: "simple" | "premium";
  pricePerPerson: number;
  description: string;
  sections: WeddingMenuSection[];
  tags: string[];
}

export interface WeddingVenueInfo {
  id: number;
  name: string;
  type?: string;
  address?: string;
  phone?: string;
  website?: string;
  minCapacity: number;
  maxCapacity: number;
  price: number;
  estimatedPrice?: number;
  latitude?: number | null;
  longitude?: number | null;
  image?: string;
  amenities?: string[];
}

export interface WeddingEventInfo extends SharedEvent {
  totalBudget?: number;
}

export type VendorPaymentStatus = "none" | "advance" | "paid";

export interface WeddingVendor {
  id: number;
  name: string;
  category: string;
  phone: string;
  email: string;
  totalPrice: number;
  advancePaid: number;
  paymentStatus: VendorPaymentStatus;
  notes: string;
}

const GUESTS_PREFIX = "everafter_guests";
const BOOKED_MENUS_PREFIX = "everafter_booked_menus";
const MENUS_PREFIX = "everafter_menus";
const VENUES_PREFIX = "everafter_venues";
const TOTAL_BUDGET_PREFIX = "everafter_total_budget";
const VENDORS_PREFIX = "everafter_vendors";
const DEMO_SEED_VERSION = "rich-ana-2026-05-07";

export const VENDOR_CATEGORIES = [
  "Photography",
  "Videography",
  "Candy Bar",
  "Music / DJ",
  "Flowers",
  "Decorations",
  "Cake",
  "Makeup",
  "Hair Styling",
  "Transportation",
  "Rentals",
  "Other",
];

const menuTypes: WeddingMenu["type"][] = ["traditional", "vegan", "vegetarian", "fasting"];
const menuTiers: WeddingMenu["tier"][] = ["simple", "premium"];
const menuSectionTitles: WeddingMenuSection["title"][] = [
  "Appetizer",
  "Soup / Broth",
  "Main Course",
  "Dessert",
  "Dinner",
];

const demoBookedMenusByAccountId: Record<string, string[]> = {
  "planner-ana": ["traditional-simple", "traditional-premium", "vegan-simple", "vegan-premium", "vegetarian-simple", "vegetarian-premium", "fasting-simple"],
  "planner-bianca": ["traditional-premium", "vegetarian-premium", "fasting-simple"],
  "planner-calin": ["traditional-simple", "vegan-simple"],
  "planner-diana": ["traditional-premium", "fasting-premium"],
};

const demoTotalBudgetByAccountId: Record<string, number> = {
  "planner-ana": 62000,
  "planner-bianca": 68000,
  "planner-calin": 28000,
  "planner-diana": 35000,
};

const demoGuestsByAccountId: Record<string, DashboardGuest[]> = {
  "planner-ana": [
    makeGuest(1, "Elena", "Popescu", "elena.popescu@example.com", "+40 721 010 001", 52, "female", "none", "family", "confirmed", false, "traditional-premium", 1),
    makeGuest(2, "Mihai", "Popescu", "mihai.popescu@example.com", "+40 721 010 002", 55, "male", "none", "family", "confirmed", false, "traditional-premium", 1),
    makeGuest(3, "Ioana", "Ionescu", "ioana.ionescu@example.com", "+40 721 010 003", 49, "female", "vegetarian", "family", "confirmed", true, "vegetarian-premium", 2),
    makeGuest(4, "Ioana Ionescu's", "+1", "", "", "", "", "vegetarian", "family", "confirmed", false, "vegetarian-premium", 2, 3),
    makeGuest(5, "Radu", "Marin", "radu.marin@example.com", "+40 721 010 004", 34, "male", "none", "friends", "confirmed", true, "traditional-premium", 3),
    makeGuest(6, "Radu Marin's", "+1", "", "", "", "", "none", "friends", "confirmed", false, "traditional-premium", 3, 5),
    makeGuest(7, "Andreea", "Stan", "andreea.stan@example.com", "+40 721 010 005", 29, "female", "vegan", "friends", "confirmed", false, "vegan-premium", 3),
    makeGuest(8, "Cristian", "Dobre", "cristian.dobre@example.com", "+40 721 010 006", 31, "male", "none", "friends", "confirmed", false, "traditional-premium", 3),
    makeGuest(9, "Mara", "Luca", "mara.luca@example.com", "+40 721 010 007", 27, "female", "gluten-free", "friends", "pending", true, "traditional-simple", null),
    makeGuest(10, "Vlad", "Georgescu", "vlad.georgescu@example.com", "+40 721 010 008", 32, "male", "none", "colleagues", "confirmed", false, "traditional-simple", 4),
    makeGuest(11, "Bianca", "Dumitrescu", "bianca.dumitrescu@example.com", "+40 721 010 009", 30, "female", "none", "colleagues", "confirmed", false, "traditional-simple", 4),
    makeGuest(12, "Alex", "Munteanu", "alex.munteanu@example.com", "+40 721 010 010", 33, "male", "halal", "colleagues", "pending", false, "traditional-simple", null),
    makeGuest(13, "Teodora", "Neagu", "teodora.neagu@example.com", "+40 721 010 011", 26, "female", "none", "friends", "declined", false, "traditional-simple", null),
    makeGuest(14, "Victor", "Rusu", "victor.rusu@example.com", "+40 721 010 012", 36, "male", "none", "family", "confirmed", true, "traditional-premium", 2),
    makeGuest(15, "Victor Rusu's", "+1", "", "", "", "", "none", "family", "confirmed", false, "traditional-premium", 2, 14),
    makeGuest(16, "Sofia", "Enache", "sofia.enache@example.com", "+40 721 010 013", 24, "female", "vegan", "friends", "confirmed", false, "vegan-simple", 5),
    makeGuest(17, "Paul", "Matei", "paul.matei@example.com", "+40 721 010 014", 41, "male", "none", "family", "pending", false, "traditional-simple", null),
    makeGuest(18, "Diana", "Ilie", "diana.ilie@example.com", "+40 721 010 015", 38, "female", "kosher", "family", "confirmed", false, "vegetarian-simple", 5),
    makeGuest(19, "Tudor", "Sandu", "tudor.sandu@example.com", "+40 721 010 016", 28, "male", "none", "friends", "confirmed", false, "traditional-simple", 5),
    makeGuest(20, "Irina", "Vasilescu", "irina.vasilescu@example.com", "+40 721 010 017", 29, "female", "other", "friends", "pending", false, "fasting-simple", null),
    makeGuest(21, "George", "Preda", "george.preda@example.com", "+40 721 010 018", 45, "male", "none", "family", "confirmed", false, "traditional-premium", 1),
    makeGuest(22, "Laura", "Preda", "laura.preda@example.com", "+40 721 010 019", 42, "female", "vegetarian", "family", "confirmed", false, "vegetarian-premium", 1),
    makeGuest(23, "Calin", "Toma", "calin.toma@example.com", "+40 721 010 020", 35, "male", "none", "colleagues", "declined", false, "traditional-simple", null),
    makeGuest(24, "Raluca", "Nistor", "raluca.nistor@example.com", "+40 721 010 021", 31, "female", "none", "friends", "confirmed", true, "traditional-premium", 4),
    makeGuest(25, "Raluca Nistor's", "+1", "", "", "", "", "none", "friends", "confirmed", false, "traditional-premium", 4, 24),
    makeGuest(26, "Ana-Maria", "Serban", "ana.serban@example.com", "+40 721 010 022", 28, "female", "gluten-free", "friends", "confirmed", false, "vegetarian-simple", 4),
    makeGuest(27, "Stefan", "Barbu", "stefan.barbu@example.com", "+40 721 010 023", 37, "male", "none", "family", "pending", false, "traditional-simple", null),
    makeGuest(28, "Clara", "Pavel", "clara.pavel@example.com", "+40 721 010 024", 25, "female", "vegan", "friends", "confirmed", false, "vegan-simple", 5),
  ],
  "planner-bianca": [
    makeGuest(9, "Maria", "Ionescu", "maria@example.com", "+40 721 100 001", 31, "female", "none", "family", "confirmed", false, "traditional-premium", 1),
    makeGuest(10, "Dan", "Marin", "dan@example.com", "+40 721 100 002", 34, "male", "vegetarian", "friends", "confirmed", true, "vegetarian-premium", 2),
    makeGuest(11, "Elena", "Pop", "elena@example.com", "+40 721 100 003", 29, "female", "gluten-free", "friends", "pending", false, "traditional-premium", null),
    makeGuest(12, "Rares", "Stan", "rares@example.com", "+40 721 100 004", 36, "male", "none", "colleagues", "confirmed", false, "traditional-premium", 2),
    makeGuest(13, "Irina", "Georgescu", "irina@example.com", "+40 721 100 005", 27, "female", "none", "family", "declined", false, "traditional-premium", null),
    makeGuest(14, "Alex", "Dumitru", "alex@example.com", "+40 721 100 006", 33, "male", "none", "friends", "pending", true, "traditional-premium", null),
    makeGuest(15, "Teodora", "Luca", "teodora@example.com", "+40 721 100 007", 25, "female", "kosher", "colleagues", "confirmed", false, "fasting-simple", 3),
    makeGuest(16, "Victor", "Neagu", "victor@example.com", "+40 721 100 008", 38, "male", "none", "family", "confirmed", false, "traditional-premium", 1),
  ],
  "planner-calin": [
    makeGuest(17, "Mara", "Popescu", "mara@example.com", "+40 722 200 001", 30, "female", "vegetarian", "family", "confirmed", false, "vegan-simple", 1),
    makeGuest(18, "Andrei", "Vasile", "andrei@example.com", "+40 722 200 002", 32, "male", "none", "friends", "pending", true, "traditional-simple", null),
  ],
  "planner-diana": [
    makeGuest(19, "Diana", "Ilie", "diana.guest@example.com", "+40 723 300 001", 29, "female", "none", "family", "confirmed", false, "traditional-premium", 1),
    makeGuest(20, "Radu", "Matei", "radu@example.com", "+40 723 300 002", 31, "male", "none", "friends", "pending", false, "traditional-premium", null),
  ],
};

const demoVendorsByAccountId: Record<string, WeddingVendor[]> = {
  "planner-ana": [
    makeVendor(1, "Golden Frame Studio", "Photography", "+40 731 200 001", "contact@goldenframe.ro", 2600, 900, "advance", "Two photographers, getting ready to first dance"),
    makeVendor(2, "Velvet Films", "Videography", "+40 731 200 002", "hello@velvetfilms.ro", 3200, 1200, "advance", "Full wedding film, teaser clip, drone footage"),
    makeVendor(3, "Cloud Nine Candy Bar", "Candy Bar", "+40 731 200 003", "desserts@cloudnine.ro", 1150, 1150, "paid", "Pastel candy bar, macarons, mini tarts and labels"),
    makeVendor(4, "DJ Harmony", "Music / DJ", "+40 731 200 004", "events@djharmony.ro", 1800, 600, "advance", "Ceremony sound, reception DJ and party lights"),
    makeVendor(5, "Bloom Atelier", "Flowers", "+40 731 200 005", "hello@bloomatelier.ro", 2400, 800, "advance", "Bridal bouquet, centerpieces, ceremony arch"),
    makeVendor(6, "Ivory Decor", "Decorations", "+40 731 200 006", "office@ivorydecor.ro", 3100, 1000, "advance", "Welcome sign, table setup, candles, seating chart"),
    makeVendor(7, "Amour Cake House", "Cake", "+40 731 200 007", "orders@amourcake.ro", 850, 0, "none", "Three-tier cake, tasting scheduled"),
    makeVendor(8, "Glow Bridal Studio", "Makeup", "+40 731 200 008", "bookings@glowbridal.ro", 650, 650, "paid", "Bride makeup trial and wedding day makeup"),
    makeVendor(9, "Maison Hair", "Hair Styling", "+40 731 200 009", "hello@maisonhair.ro", 520, 200, "advance", "Bride and two bridesmaids"),
    makeVendor(10, "Classic Rides", "Transportation", "+40 731 200 010", "reserve@classicrides.ro", 900, 0, "none", "Vintage car for couple and shuttle for family"),
    makeVendor(11, "Linen & Lights Rentals", "Rentals", "+40 731 200 011", "rentals@linenlights.ro", 1250, 500, "advance", "Gold chairs, linen upgrades and outdoor fairy lights"),
  ],
  "planner-bianca": [
    makeVendor(5, "Bloom Atelier", "Flowers", "+40 721 500 001", "hello@bloomatelier.ro", 1800, 600, "advance", "White roses and greenery"),
    makeVendor(6, "Golden Frame Studio", "Photography", "+40 721 500 002", "contact@goldenframe.ro", 2600, 2600, "paid", "Two photographers"),
    makeVendor(7, "Amour Cake House", "Cake", "+40 721 500 003", "orders@amourcake.ro", 700, 0, "none", "Cake tasting pending"),
  ],
  "planner-calin": [
    makeVendor(8, "Light Story Films", "Videography", "+40 722 600 001", "office@lightstory.ro", 2200, 800, "advance", "Highlights clip included"),
    makeVendor(9, "Urban Beats DJ", "Music / DJ", "+40 722 600 002", "bookings@urbanbeats.ro", 1200, 0, "none", "Playlist draft needed"),
  ],
  "planner-diana": [
    makeVendor(10, "Ivory Decor", "Decorations", "+40 723 700 001", "hello@ivorydecor.ro", 3200, 1200, "advance", "Premium ceremony arch"),
    makeVendor(11, "Cloud Nine Candy Bar", "Candy Bar", "+40 723 700 002", "contact@cloudnine.ro", 1100, 1100, "paid", "Dessert labels included"),
  ],
};

function makeGuest(
  id: number,
  firstName: string,
  lastName: string,
  email: string,
  phone: string,
  age: number | "",
  gender: GuestGender,
  dietaryRequirements: DietaryRequirement,
  group: GuestGroup,
  status: GuestStatus,
  plusOne: boolean,
  menuId?: string,
  tableId?: number | null,
  plusOneForGuestId?: number | null,
): DashboardGuest {
  return {
    id,
    firstName,
    lastName,
    email,
    phone,
    age,
    gender,
    dietaryRequirements,
    group,
    status,
    plusOne,
    plusOneForGuestId: plusOneForGuestId ?? null,
    menuId,
    tableId,
  };
}

function makeVendor(
  id: number,
  name: string,
  category: string,
  phone: string,
  email: string,
  totalPrice: number,
  advancePaid: number,
  paymentStatus: VendorPaymentStatus,
  notes: string,
): WeddingVendor {
  return {
    id,
    name,
    category,
    phone,
    email,
    totalPrice,
    advancePaid,
    paymentStatus,
    notes,
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeMenu(raw: any): WeddingMenu {
  const type = menuTypes.includes(raw?.type) ? raw.type : "traditional";
  const tier = menuTiers.includes(raw?.tier) ? raw.tier : "simple";
  const rawSections = Array.isArray(raw?.sections) ? raw.sections : [];
  const sections = rawSections.map((section: any) => {
    const title = menuSectionTitles.includes(section?.title) ? section.title : "Main Course";
    const items = Array.isArray(section?.items)
      ? section.items.map((item: unknown) => String(item).trim()).filter(Boolean)
      : [];

    return { title, items };
  });
  const pricePerPerson = Math.max(0, Number(raw?.pricePerPerson ?? raw?.price) || 0);
  const tags = Array.isArray(raw?.tags)
    ? raw.tags.map((tag: unknown) => String(tag).trim()).filter(Boolean)
    : [type, tier].map((value) => value.charAt(0).toUpperCase() + value.slice(1));

  return {
    id: String(raw?.id || `menu-${Date.now()}`),
    name: String(raw?.name || "Wedding Menu"),
    type,
    tier,
    pricePerPerson,
    description: String(raw?.description || ""),
    sections,
    tags,
  };
}

function normalizeCoordinate(value: unknown, min: number, max: number) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

function normalizeVenue(raw: any): WeddingVenueInfo {
  const estimatedPrice = Math.max(0, Number(raw?.estimatedPrice ?? raw?.price) || 0);

  return {
    id: Number(raw?.id) || Date.now(),
    name: String(raw?.name || "Event Hall"),
    type: raw?.type ? String(raw.type) : undefined,
    address: raw?.address ? String(raw.address) : undefined,
    phone: raw?.phone ? String(raw.phone) : undefined,
    website: raw?.website ? String(raw.website) : undefined,
    minCapacity: Math.max(0, Number(raw?.minCapacity) || 0),
    maxCapacity: Math.max(0, Number(raw?.maxCapacity) || 0),
    price: estimatedPrice,
    estimatedPrice,
    latitude: normalizeCoordinate(raw?.latitude, -90, 90),
    longitude: normalizeCoordinate(raw?.longitude, -180, 180),
    image: raw?.image ? String(raw.image) : undefined,
    amenities: Array.isArray(raw?.amenities)
      ? raw.amenities.map((amenity: unknown) => String(amenity).trim()).filter(Boolean)
      : [],
  };
}

export function saveMenuCatalog(menus: WeddingMenu[]) {
  const normalizedMenus = menus.map(normalizeMenu);
  writeJson(MENUS_PREFIX, normalizedMenus);
  return normalizedMenus;
}

export function getMenuCatalog() {
  const stored = readJson<any[] | null>(MENUS_PREFIX, null);
  if (!Array.isArray(stored)) {
    return [];
  }

  const menus = stored.map(normalizeMenu);
  writeJson(MENUS_PREFIX, menus);
  return menus;
}

export async function refreshMenuCatalog() {
  const menus = await api.getMenus();
  return saveMenuCatalog(menus);
}

export function saveVenueCatalog(venues: WeddingVenueInfo[]) {
  const normalizedVenues = venues.map(normalizeVenue);
  writeJson(VENUES_PREFIX, normalizedVenues);
  return normalizedVenues;
}

export function getVenueCatalog() {
  const stored = readJson<any[] | null>(VENUES_PREFIX, null);
  if (!Array.isArray(stored)) {
    return [];
  }

  const venues = stored.map(normalizeVenue);
  writeJson(VENUES_PREFIX, venues);
  return venues;
}

export async function refreshVenueCatalog() {
  const venues = await api.getVenues();
  return saveVenueCatalog(venues);
}

function getUserScope() {
  const user = getCurrentUser();
  return user?.id || "anonymous";
}

function getScopedKey(prefix: string) {
  return `${prefix}_${getUserScope()}`;
}

function shouldRefreshDemoSeed(prefix: string) {
  const user = getCurrentUser();
  return user?.id === "planner-ana" && localStorage.getItem(getScopedKey(`${prefix}_seed_version`)) !== DEMO_SEED_VERSION;
}

function markDemoSeedRefreshed(prefix: string) {
  const user = getCurrentUser();
  if (user?.id === "planner-ana") {
    localStorage.setItem(getScopedKey(`${prefix}_seed_version`), DEMO_SEED_VERSION);
  }
}

function getDemoGuestSeed() {
  const user = getCurrentUser();
  if (!user) {
    return [];
  }

  return demoGuestsByAccountId[user.id]?.map((guest) => ({ ...guest })) || [];
}

function getDemoBookedMenuSeed() {
  const user = getCurrentUser();
  if (!user) {
    return [];
  }

  return demoBookedMenusByAccountId[user.id] || [];
}

function getDemoVendorSeed() {
  const user = getCurrentUser();
  if (!user) {
    return [];
  }

  return demoVendorsByAccountId[user.id]?.map((vendor) => ({ ...vendor })) || [];
}

function getDemoTotalBudgetSeed() {
  const user = getCurrentUser();
  if (!user) {
    return 0;
  }

  return demoTotalBudgetByAccountId[user.id] || 0;
}

function normalizeGuest(raw: any, bookedMenuIds: string[]): DashboardGuest {
  const safeStatus = ["confirmed", "pending", "declined"].includes(raw?.status)
    ? raw.status
    : "pending";
  const safeGroup = ["family", "friends", "colleagues", "other"].includes(raw?.group)
    ? raw.group
    : "other";
  const safeDietary = ["none", "vegan", "vegetarian", "gluten-free", "halal", "kosher", "other"].includes(raw?.dietaryRequirements)
    ? raw.dietaryRequirements
    : "none";
  const safeGender = ["male", "female", "other", ""].includes(raw?.gender)
    ? raw.gender
    : "";
  const menuId = bookedMenuIds.includes(raw?.menuId) ? raw.menuId : undefined;

  return {
    id: Number(raw?.id) || Date.now(),
    firstName: String(raw?.firstName || "Guest"),
    lastName: String(raw?.lastName || ""),
    email: String(raw?.email || ""),
    phone: String(raw?.phone || ""),
    age: raw?.age === "" || raw?.age === undefined || raw?.age === null ? "" : Number(raw.age),
    gender: safeGender,
    dietaryRequirements: safeDietary,
    group: safeGroup,
    status: safeStatus,
    plusOne: Boolean(raw?.plusOne),
    plusOneForGuestId: raw?.plusOneForGuestId === undefined || raw?.plusOneForGuestId === null
      ? null
      : Number(raw.plusOneForGuestId),
    menuId,
    tableId: raw?.tableId === undefined ? null : raw.tableId,
  };
}

function normalizeVendor(raw: any): WeddingVendor {
  const safeCategory = VENDOR_CATEGORIES.includes(raw?.category) ? raw.category : "Other";
  const safePaymentStatus = ["none", "advance", "paid"].includes(raw?.paymentStatus)
    ? raw.paymentStatus
    : "none";
  const totalPrice = Math.max(0, Number(raw?.totalPrice) || 0);
  const advancePaid = Math.min(totalPrice, Math.max(0, Number(raw?.advancePaid) || 0));

  return {
    id: Number(raw?.id) || Date.now(),
    name: String(raw?.name || "Vendor"),
    category: safeCategory,
    phone: String(raw?.phone || ""),
    email: String(raw?.email || ""),
    totalPrice,
    advancePaid: safePaymentStatus === "paid" ? totalPrice : advancePaid,
    paymentStatus: safePaymentStatus,
    notes: String(raw?.notes || ""),
  };
}

export function getBookedMenuIds(menuCatalog = getMenuCatalog()) {
  const key = getScopedKey(BOOKED_MENUS_PREFIX);
  const stored = readJson<string[] | null>(key, null);
  const validMenuIds = new Set(menuCatalog.map((menu) => menu.id));

  if (shouldRefreshDemoSeed(BOOKED_MENUS_PREFIX)) {
    const seeded = validMenuIds.size
      ? getDemoBookedMenuSeed().filter((id) => validMenuIds.has(id))
      : getDemoBookedMenuSeed();
    writeJson(key, seeded);
    markDemoSeedRefreshed(BOOKED_MENUS_PREFIX);
    return seeded;
  }

  if (Array.isArray(stored)) {
    return validMenuIds.size ? stored.filter((id) => validMenuIds.has(id)) : stored;
  }

  const seeded = validMenuIds.size
    ? getDemoBookedMenuSeed().filter((id) => validMenuIds.has(id))
    : getDemoBookedMenuSeed();
  writeJson(key, seeded);
  return seeded;
}

export function saveBookedMenuIds(menuIds: string[], menuCatalog = getMenuCatalog()) {
  const validMenuIds = new Set(menuCatalog.map((menu) => menu.id));
  const uniqueIds = [...new Set(menuIds)].filter((id) => (
    validMenuIds.size ? validMenuIds.has(id) : Boolean(id)
  ));
  writeJson(getScopedKey(BOOKED_MENUS_PREFIX), uniqueIds);
  return uniqueIds;
}

export function toggleBookedMenu(menuId: string, menuCatalog = getMenuCatalog()) {
  const bookedMenuIds = getBookedMenuIds(menuCatalog);
  const selectedMenu = menuCatalog.find((menu) => menu.id === menuId);
  const nextMenuIds = bookedMenuIds.includes(menuId)
    ? bookedMenuIds.filter((id) => id !== menuId)
    : [
        ...bookedMenuIds.filter((id) => {
          const bookedMenu = menuCatalog.find((menu) => menu.id === id);
          return selectedMenu && bookedMenu ? bookedMenu.type !== selectedMenu.type : id !== menuId;
        }),
        menuId,
      ];
  const saved = saveBookedMenuIds(nextMenuIds, menuCatalog);
  const removedMenuIds = bookedMenuIds.filter((id) => !saved.includes(id));

  if (removedMenuIds.length > 0) {
    const guests = getGuests().map((guest) => (
      guest.menuId && removedMenuIds.includes(guest.menuId)
        ? { ...guest, menuId: undefined }
        : guest
    ));
    saveGuests(guests);
  }

  return saved;
}

export function getBookedMenus(menuCatalog = getMenuCatalog()) {
  const bookedIds = getBookedMenuIds(menuCatalog);
  return menuCatalog.filter((menu) => bookedIds.includes(menu.id));
}

export function getMenuById(menuId?: string, menuCatalog = getMenuCatalog()) {
  if (!menuId) {
    return undefined;
  }

  return menuCatalog.find((menu) => menu.id === menuId);
}

export function getVenueById(venueId?: number | null, venueCatalog = getVenueCatalog()) {
  if (!venueId) {
    return undefined;
  }

  return venueCatalog.find((venue) => venue.id === venueId);
}

export function getVenueByName(venueName?: string, venueCatalog = getVenueCatalog()) {
  if (!venueName) {
    return undefined;
  }

  return venueCatalog.find(
    (venue) => venue.name.toLowerCase() === venueName.toLowerCase(),
  );
}

export function getCurrentWeddingVenue() {
  const event = getCurrentWeddingEvent();
  return getVenueById(event?.venueId) || getVenueByName(event?.venue);
}

export function getGuests() {
  const key = getScopedKey(GUESTS_PREFIX);
  const stored = readJson<any[] | null>(key, null);
  const bookedMenuIds = getBookedMenuIds();

  if (shouldRefreshDemoSeed(GUESTS_PREFIX)) {
    const seeded = getDemoGuestSeed();
    writeJson(key, seeded);
    markDemoSeedRefreshed(GUESTS_PREFIX);
    return seeded;
  }

  if (Array.isArray(stored)) {
    const guests = stored.map((guest) => normalizeGuest(guest, bookedMenuIds));
    writeJson(key, guests);
    return guests;
  }

  const seeded = getDemoGuestSeed();
  writeJson(key, seeded);
  return seeded;
}

export function saveGuests(guests: DashboardGuest[]) {
  writeJson(getScopedKey(GUESTS_PREFIX), guests);

  const eventId = getCurrentWeddingEvent()?.id;
  if (eventId) {
    void api.syncEventGuests(eventId, guests).catch(() => undefined);
  }
}

export function getVendors() {
  const key = getScopedKey(VENDORS_PREFIX);
  const stored = readJson<any[] | null>(key, null);

  if (shouldRefreshDemoSeed(VENDORS_PREFIX)) {
    const seeded = getDemoVendorSeed();
    writeJson(key, seeded);
    markDemoSeedRefreshed(VENDORS_PREFIX);
    return seeded;
  }

  if (Array.isArray(stored)) {
    const vendors = stored.map(normalizeVendor);
    writeJson(key, vendors);
    return vendors;
  }

  const seeded = getDemoVendorSeed();
  writeJson(key, seeded);
  return seeded;
}

export function saveVendors(vendors: WeddingVendor[]) {
  const normalizedVendors = vendors.map(normalizeVendor);
  writeJson(getScopedKey(VENDORS_PREFIX), normalizedVendors);

  const eventId = getCurrentWeddingEvent()?.id;
  if (eventId) {
    void api.syncEventVendors(eventId, normalizedVendors).catch(() => undefined);
  }
}

export function getCurrentWeddingEvent(): SharedEvent | null {
  return readJson<SharedEvent | null>("everafter_event", null);
}

export function getTotalBudget() {
  const storedBudget = readJson<number | null>(getScopedKey(TOTAL_BUDGET_PREFIX), null);
  const event = getCurrentWeddingEvent() as WeddingEventInfo | null;
  const demoBudget = getDemoTotalBudgetSeed();

  if (shouldRefreshDemoSeed(TOTAL_BUDGET_PREFIX) && (typeof event?.totalBudget === "number" || demoBudget > 0)) {
    const seededBudget = typeof event?.totalBudget === "number" ? event.totalBudget : demoBudget;
    writeJson(getScopedKey(TOTAL_BUDGET_PREFIX), seededBudget);
    markDemoSeedRefreshed(TOTAL_BUDGET_PREFIX);
    return seededBudget;
  }

  if (typeof storedBudget === "number" && !Number.isNaN(storedBudget)) {
    return storedBudget;
  }

  return typeof event?.totalBudget === "number" ? event.totalBudget : demoBudget;
}

export function saveTotalBudget(value: number) {
  const safeValue = Number.isNaN(value) || value < 0 ? 0 : value;
  writeJson(getScopedKey(TOTAL_BUDGET_PREFIX), safeValue);

  const eventId = getCurrentWeddingEvent()?.id;
  if (eventId) {
    void api.updateEvent(eventId, { totalBudget: safeValue }).catch(() => undefined);
  }

  return safeValue;
}

export function getGuestStats(guests = getGuests()) {
  const confirmed = guests.filter((guest) => guest.status === "confirmed").length;
  const pending = guests.filter((guest) => guest.status === "pending").length;
  const declined = guests.filter((guest) => guest.status === "declined").length;
  const menuAssigned = guests.filter((guest) => Boolean(guest.menuId)).length;

  return {
    total: guests.length,
    confirmed,
    pending,
    declined,
    menuAssigned,
  };
}
