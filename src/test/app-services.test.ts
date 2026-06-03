// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildCsv, parseCsv } from "@/lib/csvUtils";
import {
  addPlusOneForGuest,
  removeGuestAndLinkedPlusOne,
} from "@/lib/guestService";
import { parseGuestCsv } from "@/lib/guestImport";
import {
  createVendorFromDraft,
  getVendorSummary,
  normalizeVendorPayment,
} from "@/lib/vendorService";
import { parseVendorCsv } from "@/lib/vendorImport";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  getCurrentUser,
  getSharedEvents,
  registerPlannerAccount,
  saveCurrentWedding,
  signIn,
} from "@/lib/storage";
import type { DashboardGuest, WeddingMenu, WeddingVendor } from "@/lib/weddingData";
import {
  getBookedMenuIds,
  saveMenuCatalog,
  toggleBookedMenu,
} from "@/lib/weddingData";

const guestHeaders = [
  "FirstName",
  "LastName",
  "Email",
  "Phone",
  "Age",
  "Gender",
  "Dietary",
  "Group",
  "Status",
  "MenuId",
  "PlusOne",
];

const vendorHeaders = [
  "VendorName",
  "Category",
  "Phone",
  "Email",
  "TotalPrice",
  "PaymentStatus",
  "AdvancePaid",
  "Notes",
];

function makeGuest(overrides: Partial<DashboardGuest> = {}): DashboardGuest {
  return {
    id: 1,
    firstName: "Ana",
    lastName: "Popescu",
    email: "ana@example.com",
    phone: "+40 721 000 001",
    age: 28,
    gender: "female",
    dietaryRequirements: "none",
    group: "friends",
    status: "confirmed",
    plusOne: false,
    plusOneForGuestId: null,
    menuId: "traditional-simple",
    tableId: null,
    ...overrides,
  };
}

function makeMenu(overrides: Partial<WeddingMenu> = {}): WeddingMenu {
  return {
    id: "traditional-simple",
    name: "Traditional Simple Menu",
    type: "traditional",
    tier: "simple",
    pricePerPerson: 70,
    description: "Classic menu",
    sections: [],
    tags: [],
    ...overrides,
  };
}

function makeVendor(overrides: Partial<WeddingVendor> = {}): WeddingVendor {
  return {
    id: 1,
    name: "Golden Frame Studio",
    category: "Photography",
    phone: "+40 731 200 001",
    email: "contact@goldenframe.ro",
    totalPrice: 2600,
    advancePaid: 900,
    paymentStatus: "advance",
    notes: "",
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("storage and authentication", () => {
  it("signs in the demo admin and keeps the current user free of passwords", () => {
    const user = signIn({
      email: ADMIN_EMAIL.toUpperCase(),
      password: ADMIN_PASSWORD,
    });

    expect(user).toMatchObject({
      email: ADMIN_EMAIL,
      role: "admin",
    });
    expect(getCurrentUser()).not.toHaveProperty("password");
    expect(JSON.parse(localStorage.getItem("everafter_current_user") || "{}")).not.toHaveProperty(
      "password",
    );
  });

  it("prevents duplicate planner accounts after normalizing email addresses", () => {
    registerPlannerAccount({
      email: "planner@example.com",
      password: "secret",
      firstName: "Ana",
      lastName: "Planner",
    });

    expect(() =>
      registerPlannerAccount({
        email: " PLANNER@example.com ",
        password: "another-secret",
        firstName: "Ana",
        lastName: "Planner",
      }),
    ).toThrow("An account with this email already exists.");
  });

  it("updates the current wedding for the signed-in planner instead of creating duplicates", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-10T10:00:00.000Z"));

    registerPlannerAccount({
      email: "couple@example.com",
      password: "secret",
      firstName: "Mara",
      lastName: "Planner",
    });

    const firstWedding = saveCurrentWedding({
      name: "Mara & Andrei Wedding",
      date: "2026-09-12",
      guestCount: 75,
      venue: "Lakeside Pavilion",
      venueId: 3,
    });

    vi.setSystemTime(new Date("2026-05-11T10:30:00.000Z"));

    saveCurrentWedding({
      name: "Mara & Andrei Wedding",
      date: "2026-09-12",
      guestCount: 90,
      venue: "Rosewood Gardens",
      venueId: 1,
    });

    const events = getSharedEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      id: firstWedding.id,
      ownerEmail: "couple@example.com",
      guestCount: 90,
      venue: "Rosewood Gardens",
      venueId: 1,
      status: "pending",
      updatedAt: "2026-05-11T10:30:00.000Z",
    });
  });

  it("does not carry the previous planner wedding into a different account", () => {
    registerPlannerAccount({
      email: "daria@example.com",
      password: "secret",
      firstName: "Daria",
      lastName: "Planner",
    });

    saveCurrentWedding({
      name: "Daria & Alex Wedding",
      date: "2026-09-12",
      guestCount: 80,
      venue: "Lakeside Pavilion",
      venueId: 3,
    });

    registerPlannerAccount({
      email: "paula@example.com",
      password: "secret",
      firstName: "Paula",
      lastName: "Planner",
    });

    expect(JSON.parse(localStorage.getItem("everafter_event") || "null")).toBeNull();
    expect(getCurrentUser()).toMatchObject({
      email: "paula@example.com",
      firstName: "Paula",
    });
  });

  it("allows only one booked menu per menu type", () => {
    const menus = saveMenuCatalog([
      makeMenu({ id: "traditional-simple", type: "traditional", tier: "simple" }),
      makeMenu({ id: "traditional-premium", type: "traditional", tier: "premium" }),
      makeMenu({ id: "vegan-simple", type: "vegan", tier: "simple" }),
    ]);

    expect(toggleBookedMenu("traditional-simple", menus)).toEqual(["traditional-simple"]);
    expect(toggleBookedMenu("traditional-premium", menus)).toEqual(["traditional-premium"]);
    expect(toggleBookedMenu("vegan-simple", menus)).toEqual([
      "traditional-premium",
      "vegan-simple",
    ]);
    expect(getBookedMenuIds(menus)).toEqual(["traditional-premium", "vegan-simple"]);
  });
});

describe("guest service", () => {
  it("adds one linked plus-one guest and does not duplicate it", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const host = makeGuest();

    const withPlusOne = addPlusOneForGuest([host], host.id);
    const plusOne = withPlusOne.find((guest) => guest.plusOneForGuestId === host.id);

    expect(withPlusOne).toHaveLength(2);
    expect(withPlusOne.find((guest) => guest.id === host.id)).toMatchObject({
      plusOne: true,
    });
    expect(plusOne).toMatchObject({
      id: 5000,
      firstName: "Ana Popescu's",
      lastName: "+1",
      group: "friends",
      status: "confirmed",
      menuId: "traditional-simple",
      tableId: null,
    });
    expect(addPlusOneForGuest(withPlusOne, host.id)).toBe(withPlusOne);
  });

  it("removes linked plus-one guests together with their host relationship", () => {
    vi.spyOn(Date, "now").mockReturnValue(5000);
    const withPlusOne = addPlusOneForGuest([makeGuest()], 1);
    const plusOne = withPlusOne.find((guest) => guest.plusOneForGuestId === 1);

    expect(removeGuestAndLinkedPlusOne(withPlusOne, 1)).toEqual([]);

    const afterRemovingPlusOne = removeGuestAndLinkedPlusOne(withPlusOne, plusOne!.id);
    expect(afterRemovingPlusOne).toHaveLength(1);
    expect(afterRemovingPlusOne[0]).toMatchObject({
      id: 1,
      plusOne: false,
    });
  });
});

describe("vendor service", () => {
  it("normalizes payment data for paid, advance and unpaid vendors", () => {
    expect(normalizeVendorPayment(1000, 2500, "advance")).toEqual({
      totalPrice: 1000,
      advancePaid: 1000,
      paymentStatus: "advance",
    });
    expect(normalizeVendorPayment(1000, 100, "paid")).toEqual({
      totalPrice: 1000,
      advancePaid: 1000,
      paymentStatus: "paid",
    });
    expect(normalizeVendorPayment(1000, 100, "none")).toEqual({
      totalPrice: 1000,
      advancePaid: 0,
      paymentStatus: "none",
    });
  });

  it("creates valid vendors from drafts and rejects incomplete drafts", () => {
    vi.spyOn(Date, "now").mockReturnValue(9000);

    const result = createVendorFromDraft({
      name: " Bloom Atelier ",
      category: "Flowers",
      phone: " +40 731 200 005 ",
      email: " hello@bloom.ro ",
      totalPrice: "2400",
      advancePaid: "800",
      paymentStatus: "advance",
      notes: " Centerpieces ",
    });

    expect(result.vendor).toMatchObject({
      id: 9000,
      name: "Bloom Atelier",
      category: "Flowers",
      phone: "+40 731 200 005",
      email: "hello@bloom.ro",
      totalPrice: 2400,
      advancePaid: 800,
      paymentStatus: "advance",
      notes: "Centerpieces",
    });
    expect(
      createVendorFromDraft({
        name: "",
        category: "Flowers",
        phone: "",
        email: "",
        totalPrice: "2400",
        advancePaid: "0",
        paymentStatus: "none",
        notes: "",
      }).error,
    ).toBe("Enter a vendor name");
  });

  it("summarizes estimated, paid and remaining vendor amounts", () => {
    const summary = getVendorSummary([
      makeVendor({ id: 1, totalPrice: 1000, advancePaid: 300, paymentStatus: "advance" }),
      makeVendor({ id: 2, totalPrice: 500, advancePaid: 500, paymentStatus: "paid" }),
      makeVendor({ id: 3, totalPrice: 300, advancePaid: 0, paymentStatus: "none" }),
    ]);

    expect(summary).toEqual({
      totalEstimated: 1800,
      totalPaid: 800,
      totalRemaining: 1000,
      advanceCount: 1,
    });
  });
});

describe("CSV import and export helpers", () => {
  it("round-trips commas, quotes and newlines in CSV cells", () => {
    const csv = buildCsv([
      ["Name", "Notes"],
      ["Ana, Vlad", 'Say "yes"\nsoon'],
    ]);

    expect(csv).toBe('Name,Notes\n"Ana, Vlad","Say ""yes""\nsoon"');
    expect(parseCsv(csv)).toEqual([
      ["Name", "Notes"],
      ["Ana, Vlad", 'Say "yes"\nsoon'],
    ]);
  });

  it("imports guests, creates plus-one records and skips invalid or duplicate rows", () => {
    vi.spyOn(Date, "now").mockReturnValue(10_000);
    const csv = buildCsv([
      guestHeaders,
      [
        "Ana",
        "Popescu",
        "ana@example.com",
        "+40 721 000 001",
        "28",
        "female",
        "vegan",
        "family",
        "confirmed",
        "traditional-simple",
        "Yes",
      ],
      ["Duplicate", "Guest", "duplicate@example.com", "", "", "", "", "", "", "", ""],
      ["Missing", "", "missing@example.com", "", "", "", "", "", "", "", ""],
    ]);

    const result = parseGuestCsv(
      csv,
      [makeGuest({ email: "duplicate@example.com", phone: "" })],
      [makeMenu()],
    );

    expect(result.skipped).toBe(2);
    expect(result.imported).toHaveLength(2);
    expect(result.imported[0]).toMatchObject({
      id: 10_000,
      firstName: "Ana",
      lastName: "Popescu",
      dietaryRequirements: "vegan",
      group: "family",
      status: "confirmed",
      menuId: "traditional-simple",
      plusOne: true,
    });
    expect(result.imported[1]).toMatchObject({
      id: 10_001,
      firstName: "Ana Popescu's",
      lastName: "+1",
      plusOneForGuestId: 10_000,
      menuId: "traditional-simple",
    });
  });

  it("imports vendors with normalized payments and skips invalid or duplicate rows", () => {
    vi.spyOn(Date, "now").mockReturnValue(20_000);
    const csv = buildCsv([
      vendorHeaders,
      [
        "Cloud Nine Candy Bar",
        "Candy Bar",
        "+40 731 200 003",
        "desserts@cloudnine.ro",
        "1100",
        "paid",
        "100",
        "Dessert table",
      ],
      ["Duplicate Studio", "Photography", "", "contact@goldenframe.ro", "2600", "advance", "900", ""],
      ["No Price", "Flowers", "", "flowers@example.com", "0", "none", "0", ""],
    ]);

    const result = parseVendorCsv(csv, [makeVendor()]);

    expect(result.skipped).toBe(2);
    expect(result.imported).toEqual([
      {
        id: 20_000,
        name: "Cloud Nine Candy Bar",
        category: "Candy Bar",
        phone: "+40 731 200 003",
        email: "desserts@cloudnine.ro",
        totalPrice: 1100,
        advancePaid: 1100,
        paymentStatus: "paid",
        notes: "Dessert table",
      },
    ]);
  });
});
