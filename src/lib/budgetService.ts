import {
  getCurrentWeddingEvent,
  getCurrentWeddingVenue,
  getGuests,
  getMenuById,
  getVendors,
  type WeddingMenu,
} from "@/lib/weddingData";
import { getCurrentUser } from "@/lib/storage";
import { api } from "@/lib/api";
import { getVendorPaidAmount, getVendorRemainingAmount } from "@/lib/vendorService";
import { formatCurrency } from "@/lib/formatters";

export interface BudgetItem {
  id: number;
  name: string;
  category: string;
  estimated: number;
  actual: number;
  paid: boolean;
}

export interface BudgetRow extends BudgetItem {
  auto?: boolean;
  details?: string;
  source?: "venue" | "menus" | "vendor";
}

export const BUDGET_CATEGORIES = ["Venue", "Catering", "Vendors", "Photography", "Flowers", "Music", "Cake", "Dress/Suit", "Decorations", "Invitations", "Transportation", "Other"];
const BUDGET_ITEMS_PREFIX = "everafter_budget_items";
const DEMO_SEED_VERSION = "rich-ana-2026-05-07";

const demoBudgetItemsByAccountId: Record<string, BudgetItem[]> = {
  "planner-ana": [
    makeBudgetItem(1, "Wedding rings", "Other", 1800, 1800, true),
    makeBudgetItem(2, "Bride dress alterations", "Dress/Suit", 950, 450, false),
    makeBudgetItem(3, "Groom suit and shoes", "Dress/Suit", 1200, 1200, true),
    makeBudgetItem(4, "Printed invitations and envelopes", "Invitations", 420, 420, true),
    makeBudgetItem(5, "Wedding favors", "Decorations", 650, 0, false),
    makeBudgetItem(6, "Civil ceremony documents", "Other", 180, 180, true),
    makeBudgetItem(7, "Guest welcome drinks", "Catering", 900, 0, false),
    makeBudgetItem(8, "Bridal party gifts", "Other", 700, 250, false),
    makeBudgetItem(9, "Hotel rooms for family", "Other", 1400, 700, false),
    makeBudgetItem(10, "After-party snacks", "Catering", 500, 0, false),
  ],
};

function makeBudgetItem(id: number, name: string, category: string, estimated: number, actual: number, paid: boolean): BudgetItem {
  return { id, name, category, estimated, actual, paid };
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
  return getCurrentUser()?.id || "anonymous";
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

function normalizeBudgetItem(raw: any): BudgetItem {
  return {
    id: Number(raw?.id) || Date.now(),
    name: String(raw?.name || "Budget item"),
    category: BUDGET_CATEGORIES.includes(raw?.category) ? raw.category : "Other",
    estimated: Math.max(0, Number(raw?.estimated) || 0),
    actual: Math.max(0, Number(raw?.actual) || 0),
    paid: Boolean(raw?.paid),
  };
}

function getDemoBudgetSeed() {
  const user = getCurrentUser();
  if (!user) {
    return [];
  }

  return demoBudgetItemsByAccountId[user.id]?.map((item) => ({ ...item })) || [];
}

export function getAutomaticBudgetRows(menuCatalog?: WeddingMenu[]): BudgetRow[] {
  const venue = getCurrentWeddingVenue();
  const confirmedGuests = getGuests().filter((guest) => guest.status === "confirmed");
  const menuTotal = confirmedGuests.reduce(
    (sum, guest) => sum + (getMenuById(guest.menuId, menuCatalog)?.pricePerPerson || 0),
    0,
  );
  const guestsWithoutMenu = confirmedGuests.filter((guest) => !guest.menuId).length;
  const rows: BudgetRow[] = [];

  if (venue) {
    rows.push({
      id: -1,
      name: `${venue.name} rental`,
      category: "Venue",
      estimated: venue.price,
      actual: venue.price,
      paid: false,
      auto: true,
      source: "venue",
      details: `${venue.minCapacity}-${venue.maxCapacity} seats`,
    });
  }

  rows.push({
    id: -2,
    name: "Confirmed guest menus",
    category: "Catering",
    estimated: menuTotal,
    actual: menuTotal,
    paid: false,
    auto: true,
    source: "menus",
    details: `${confirmedGuests.length} confirmed guests${guestsWithoutMenu ? `, ${guestsWithoutMenu} without menu` : ""}`,
  });

  getVendors().forEach((vendor, index) => {
    const paidAmount = getVendorPaidAmount(vendor);
    const remainingAmount = getVendorRemainingAmount(vendor);
    const statusLabel = vendor.paymentStatus === "paid"
      ? "fully paid"
      : vendor.paymentStatus === "advance"
        ? "advance paid"
        : "nothing paid";

    rows.push({
      id: -100 - index,
      name: vendor.name,
      category: "Vendors",
      estimated: vendor.totalPrice,
      actual: paidAmount,
      paid: vendor.paymentStatus === "paid",
      auto: true,
      source: "vendor",
      details: `${vendor.category}, ${statusLabel}${remainingAmount ? `, ${formatCurrency(remainingAmount)} remaining` : ""}`,
    });
  });

  return rows;
}

export function getBudgetItems() {
  const key = getScopedKey(BUDGET_ITEMS_PREFIX);
  const stored = readJson<any[] | null>(key, null);

  if (shouldRefreshDemoSeed(BUDGET_ITEMS_PREFIX)) {
    const seeded = getDemoBudgetSeed();
    writeJson(key, seeded);
    markDemoSeedRefreshed(BUDGET_ITEMS_PREFIX);
    return seeded;
  }

  if (Array.isArray(stored)) {
    const items = stored.map(normalizeBudgetItem);
    writeJson(key, items);
    return items;
  }

  const seeded = getDemoBudgetSeed();
  writeJson(key, seeded);
  markDemoSeedRefreshed(BUDGET_ITEMS_PREFIX);
  return seeded;
}

export function saveBudgetItems(items: BudgetItem[]) {
  const normalizedItems = items.map(normalizeBudgetItem);
  writeJson(getScopedKey(BUDGET_ITEMS_PREFIX), normalizedItems);

  const eventId = getCurrentWeddingEvent()?.id;
  if (eventId) {
    void api.syncEventBudgetItems(eventId, normalizedItems).catch(() => undefined);
  }
}

export function getBudgetSummary(items: BudgetItem[], menuCatalog?: WeddingMenu[]) {
  const automaticRows = getAutomaticBudgetRows(menuCatalog);
  const allRows: BudgetRow[] = [...automaticRows, ...items];
  const automaticTotal = automaticRows.reduce((sum, row) => sum + row.estimated, 0);
  const automaticPaid = automaticRows
    .filter((row) => row.source === "vendor")
    .reduce((sum, row) => sum + row.actual, 0);
  const totalEstimated = allRows.reduce((sum, item) => sum + item.estimated, 0);
  const totalPaid = automaticPaid + items.filter((item) => item.paid).reduce((sum, item) => sum + item.actual, 0);

  return {
    automaticRows,
    allRows,
    automaticTotal,
    totalEstimated,
    totalPaid,
  };
}
