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
  minCapacity: number;
  maxCapacity: number;
  price: number;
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

export const STANDARD_VENUES: WeddingVenueInfo[] = [
  { id: 1, name: "Rosewood Gardens", minCapacity: 50, maxCapacity: 200, price: 12000 },
  { id: 2, name: "The Grand Ballroom", minCapacity: 100, maxCapacity: 500, price: 22000 },
  { id: 3, name: "Lakeside Pavilion", minCapacity: 30, maxCapacity: 150, price: 9800 },
  { id: 4, name: "Vineyard Estate", minCapacity: 80, maxCapacity: 300, price: 16000 },
  { id: 5, name: "Crystal Hall", minCapacity: 120, maxCapacity: 350, price: 18500 },
  { id: 6, name: "Casa cu Tei", minCapacity: 40, maxCapacity: 120, price: 7500 },
];

export const STANDARD_MENUS: WeddingMenu[] = [
  {
    id: "traditional-simple",
    name: "Traditional Simple Menu",
    type: "traditional",
    tier: "simple",
    pricePerPerson: 70,
    description: "Classic wedding dishes with familiar flavors and a light dessert table.",
    sections: [
      { title: "Appetizer", items: ["Mini cream cheese canapes", "Chicken roulade", "Beef salad", "Cherry tomatoes with mozzarella", "Homemade meatballs"] },
      { title: "Soup / Broth", items: ["Clear chicken soup with noodles"] },
      { title: "Main Course", items: ["Grilled chicken breast", "Roasted potatoes with rosemary", "Cabbage salad"] },
      { title: "Dessert", items: ["Wedding cake", "Mini eclairs"] },
      { title: "Dinner", items: ["Traditional sarmale with polenta and sour cream"] },
    ],
    tags: ["Classic", "Balanced"],
  },
  {
    id: "traditional-premium",
    name: "Traditional Premium Menu",
    type: "traditional",
    tier: "premium",
    pricePerPerson: 110,
    description: "A richer traditional package with upgraded mains, late-night snacks and premium desserts.",
    sections: [
      { title: "Appetizer", items: ["Chicken terrine with pistachio", "Smoked salmon with horseradish cream", "Prosciutto with melon", "Fine cheese selection", "Savory mushroom tart"] },
      { title: "Soup / Broth", items: ["Beef sour soup with chili pepper and sour cream"] },
      { title: "Main Course", items: ["Beef tenderloin with green peppercorn sauce", "Duck leg confit", "Baby vegetables in butter", "Potato gratin"] },
      { title: "Dessert", items: ["Wedding cake", "Premium candy bar", "Macarons"] },
      { title: "Dinner", items: ["Vine leaf sarmale", "Warm platter with artisan sausages and pickles"] },
    ],
    tags: ["Premium", "Late snack"],
  },
  {
    id: "vegan-simple",
    name: "Vegan Simple Menu",
    type: "vegan",
    tier: "simple",
    pricePerPerson: 68,
    description: "Plant-based seasonal dishes with bright salads, grains and fruit desserts.",
    sections: [
      { title: "Appetizer", items: ["Hummus with flatbread", "Eggplant spread", "Tomato bruschetta", "Zucchini rolls", "Marinated olives"] },
      { title: "Soup / Broth", items: ["Vegetable cream soup with croutons"] },
      { title: "Main Course", items: ["Chickpea stew with basmati rice", "Grilled vegetables", "Green salad"] },
      { title: "Dessert", items: ["Dairy-free fruit tart", "Fresh fruit"] },
      { title: "Dinner", items: ["Fasting-style sarmale with polenta"] },
    ],
    tags: ["Plant-based", "Light"],
  },
  {
    id: "vegan-premium",
    name: "Vegan Premium Menu",
    type: "vegan",
    tier: "premium",
    pricePerPerson: 98,
    description: "Elevated vegan plates with refined starters, rich mains and artisan sweets.",
    sections: [
      { title: "Appetizer", items: ["Vegan mezze", "Avocado tartare", "Stuffed mushrooms", "Raw vegetable rolls", "Cashew herb cream"] },
      { title: "Soup / Broth", items: ["Mushroom cream soup with truffle oil"] },
      { title: "Main Course", items: ["Quinoa-stuffed eggplant", "Celery root puree", "Grilled asparagus"] },
      { title: "Dessert", items: ["Raw vegan chocolate cake", "Vegan pralines"] },
      { title: "Dinner", items: ["Premium fasting-style sarmale with wild mushrooms", "Warm roasted vegetable platter"] },
    ],
    tags: ["Plant-based", "Premium"],
  },
  {
    id: "vegetarian-simple",
    name: "Vegetarian Simple Menu",
    type: "vegetarian",
    tier: "simple",
    pricePerPerson: 66,
    description: "Comfortable vegetarian choices with dairy and egg options.",
    sections: [
      { title: "Appetizer", items: ["Caprese with basil", "Spinach tart", "Mushroom bruschetta", "Cheese roulade", "Raw vegetable salad"] },
      { title: "Soup / Broth", items: ["Tomato cream soup with basil"] },
      { title: "Main Course", items: ["Mushroom risotto", "Vegetable gratin", "Mixed salad"] },
      { title: "Dessert", items: ["Cheesecake", "Wedding cake"] },
      { title: "Dinner", items: ["Baked pasta with mozzarella and tomato sauce"] },
    ],
    tags: ["Vegetarian", "Comfort"],
  },
  {
    id: "vegetarian-premium",
    name: "Vegetarian Premium Menu",
    type: "vegetarian",
    tier: "premium",
    pricePerPerson: 96,
    description: "A polished vegetarian package with richer starters, pasta and plated dessert.",
    sections: [
      { title: "Appetizer", items: ["Burrata with confit tomatoes", "Goat cheese tart", "Portobello mushrooms", "Aged cheese selection", "Mini leek quiche"] },
      { title: "Soup / Broth", items: ["Truffle and mushroom cream soup"] },
      { title: "Main Course", items: ["Fresh pasta with porcini mushrooms", "Parmesan risotto", "Asparagus with butter"] },
      { title: "Dessert", items: ["Pistachio mousse", "Wedding cake", "Mini fruit tarts"] },
      { title: "Dinner", items: ["Vegetarian lasagna", "Warm platter with breaded cheese and vegetables"] },
    ],
    tags: ["Vegetarian", "Premium"],
  },
  {
    id: "fasting-simple",
    name: "Fasting Simple Menu",
    type: "fasting",
    tier: "simple",
    pricePerPerson: 62,
    description: "Simple fasting-friendly dishes without meat, dairy or eggs.",
    sections: [
      { title: "Appetizer", items: ["White bean spread", "Vegetable relish", "Eggplant spread", "Marinated mushrooms", "Fresh vegetables"] },
      { title: "Soup / Broth", items: ["Vegetable sour soup"] },
      { title: "Main Course", items: ["Fasting-style stuffed peppers", "Boiled potatoes", "Pickle salad"] },
      { title: "Dessert", items: ["Fasting-style apple pie", "Seasonal fruit"] },
      { title: "Dinner", items: ["Fasting-style sarmale with polenta"] },
    ],
    tags: ["Fasting", "Simple"],
  },
  {
    id: "fasting-premium",
    name: "Fasting Premium Menu",
    type: "fasting",
    tier: "premium",
    pricePerPerson: 90,
    description: "A more festive fasting package with generous starters and refined plant-based mains.",
    sections: [
      { title: "Appetizer", items: ["Fasting-style antipasti", "Beet hummus", "Vegetable tartare", "Garlic mushrooms", "Roasted pepper rolls"] },
      { title: "Soup / Broth", items: ["Red lentil cream soup"] },
      { title: "Main Course", items: ["Sarmale with wild mushrooms", "Mashed potatoes with olive oil", "Red cabbage salad"] },
      { title: "Dessert", items: ["Vegan pralines", "Fasting-style chocolate cake"] },
      { title: "Dinner", items: ["Wild mushroom stew", "Baked polenta"] },
    ],
    tags: ["Fasting", "Premium"],
  },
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

export function getBookedMenuIds() {
  const key = getScopedKey(BOOKED_MENUS_PREFIX);
  const stored = readJson<string[] | null>(key, null);
  const validMenuIds = new Set(STANDARD_MENUS.map((menu) => menu.id));

  if (shouldRefreshDemoSeed(BOOKED_MENUS_PREFIX)) {
    const seeded = getDemoBookedMenuSeed();
    writeJson(key, seeded);
    markDemoSeedRefreshed(BOOKED_MENUS_PREFIX);
    return seeded;
  }

  if (Array.isArray(stored)) {
    return stored.filter((id) => validMenuIds.has(id));
  }

  const seeded = getDemoBookedMenuSeed();
  writeJson(key, seeded);
  return seeded;
}

export function saveBookedMenuIds(menuIds: string[]) {
  const validMenuIds = new Set(STANDARD_MENUS.map((menu) => menu.id));
  const uniqueIds = [...new Set(menuIds)].filter((id) => validMenuIds.has(id));
  writeJson(getScopedKey(BOOKED_MENUS_PREFIX), uniqueIds);
  return uniqueIds;
}

export function toggleBookedMenu(menuId: string) {
  const bookedMenuIds = getBookedMenuIds();
  const nextMenuIds = bookedMenuIds.includes(menuId)
    ? bookedMenuIds.filter((id) => id !== menuId)
    : [...bookedMenuIds, menuId];
  const saved = saveBookedMenuIds(nextMenuIds);

  if (!saved.includes(menuId)) {
    const guests = getGuests().map((guest) => (
      guest.menuId === menuId ? { ...guest, menuId: undefined } : guest
    ));
    saveGuests(guests);
  }

  return saved;
}

export function getBookedMenus() {
  const bookedIds = getBookedMenuIds();
  return STANDARD_MENUS.filter((menu) => bookedIds.includes(menu.id));
}

export function getMenuById(menuId?: string) {
  if (!menuId) {
    return undefined;
  }

  return STANDARD_MENUS.find((menu) => menu.id === menuId);
}

export function getVenueByName(venueName?: string) {
  if (!venueName) {
    return undefined;
  }

  return STANDARD_VENUES.find(
    (venue) => venue.name.toLowerCase() === venueName.toLowerCase(),
  );
}

export function getCurrentWeddingVenue() {
  return getVenueByName(getCurrentWeddingEvent()?.venue);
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
