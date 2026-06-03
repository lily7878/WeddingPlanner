// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

const require = createRequire(import.meta.url);
const app = require("../../server/app");

let server: Server;
let baseUrl: string;
let tempDir: string;
let dbPath: string;

const baseGuest = {
  id: 101,
  eventId: 1,
  tableId: 1,
  menuId: "traditional-simple",
  firstName: "Elena",
  lastName: "Popescu",
  age: 52,
  email: "elena@example.com",
  phone: "+40 721 000 001",
  gender: "female",
  rsvpStatus: "confirmed",
  status: "confirmed",
  group: "family",
  dietaryRequirements: "none",
  notes: "",
  plusOne: false,
  plusOneForGuestId: null,
};

function makeDb() {
  return {
    userEvents: [],
    events: [
      {
        id: 1,
        venueId: 1,
        menuId: "traditional-simple",
        name: "Ana & Vlad Wedding",
        type: "Wedding",
        date: "2026-06-20",
        eventDate: "2026-06-20",
        venue: "Rosewood Gardens",
        guestCount: 120,
        estimatedGuests: 120,
        totalBudget: 62000,
        notes: "",
        status: "confirmed",
        createdBy: "ana.planner@example.com",
        createdAt: "2026-05-01T09:00:00.000Z",
        updatedAt: "2026-05-01T09:00:00.000Z",
      },
    ],
    venues: [
      {
        id: 1,
        name: "Rosewood Gardens",
        type: "Garden",
        address: "123 Blossom Lane",
        phone: "+1 555 123",
        website: "www.rosewoodgardens.com",
        minCapacity: 50,
        maxCapacity: 200,
        price: 12000,
        estimatedPrice: 12000,
        image: "",
        amenities: ["Parking"],
      },
      {
        id: 2,
        name: "The Grand Ballroom",
        type: "Indoor",
        address: "88 Royal Avenue",
        phone: "+1 555 222",
        website: "www.grandballroom.com",
        minCapacity: 100,
        maxCapacity: 500,
        price: 22000,
        estimatedPrice: 22000,
        image: "",
        amenities: ["Stage"],
      },
      {
        id: 3,
        name: "Lakeside Pavilion",
        type: "Waterfront",
        address: "42 Lake View Road",
        phone: "+1 555 333",
        website: "www.lakesidepavilion.com",
        minCapacity: 30,
        maxCapacity: 80,
        price: 9800,
        estimatedPrice: 9800,
        image: "",
        amenities: ["Dock"],
      },
      {
        id: 4,
        name: "Crystal Hall",
        type: "Modern Hall",
        address: "9 Central Plaza",
        phone: "+1 555 444",
        website: "www.crystalhall.com",
        minCapacity: 100,
        maxCapacity: 300,
        price: 18500,
        estimatedPrice: 18500,
        image: "",
        amenities: ["LED Wall"],
      },
    ],
    menus: [
      {
        id: "traditional-simple",
        name: "Traditional Simple Menu",
        type: "traditional",
        tier: "simple",
        price: 70,
        pricePerPerson: 70,
        description: "Classic menu",
        sections: [
          {
            title: "Main Course",
            items: ["Grilled chicken"],
          },
        ],
      },
    ],
    guests: [baseGuest],
    checklistTasks: [
      {
        id: 201,
        eventId: 1,
        title: "Confirm guest list",
        dueDate: "2026-05-12",
        status: "pending",
        priority: "high",
        category: "Guests",
        notes: "",
      },
    ],
    expenses: [
      {
        id: 301,
        eventId: 1,
        supplierId: null,
        category: "Other",
        paymentStatus: "paid",
        description: "Wedding rings",
        amount: 1800,
        paidAmount: 1800,
        remainingAmount: 0,
      },
      {
        id: 302,
        eventId: 1,
        supplierId: 2,
        paymentStatus: "advance",
        description: "Photography package",
        amount: 2600,
        paidAmount: 900,
        remainingAmount: 1700,
      },
    ],
    suppliers: [
      {
        id: 1,
        name: "Rosewood Gardens",
        supplierType: "Venue",
        phone: "+1 555 123",
        email: "events@rosewood.com",
        basePrice: 12000,
        notes: "Venue supplier",
      },
      {
        id: 2,
        name: "Golden Frame Studio",
        supplierType: "Photography",
        phone: "+40 731 200 001",
        email: "contact@goldenframe.ro",
        basePrice: 2600,
        notes: "Two photographers",
      },
    ],
    eventSuppliers: [
      { eventId: 1, supplierId: 1, collaborationStatus: "confirmed", notes: "Venue" },
      { eventId: 1, supplierId: 2, collaborationStatus: "confirmed", notes: "Photo" },
    ],
    tables: [],
    scheduleItems: [],
  };
}

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const body = await response.json();
  return { response, body };
}

async function readDb() {
  return JSON.parse(await readFile(dbPath, "utf8"));
}

beforeEach(async () => {
  tempDir = await mkdtemp(join(tmpdir(), "everafter-api-"));
  dbPath = join(tempDir, "db.json");
  await writeFile(dbPath, `${JSON.stringify(makeDb(), null, 2)}\n`, "utf8");
  process.env.EVERAFTER_DB_PATH = dbPath;

  server = createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterEach(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  delete process.env.EVERAFTER_DB_PATH;
  await rm(tempDir, { recursive: true, force: true });
});

describe("EverAfter API", () => {
  it("returns events with the actual guest count calculated from guests", async () => {
    const { response, body } = await request("/api/Events");

    expect(response.status).toBe(200);
    expect(body[0]).toMatchObject({
      id: 1,
      name: "Ana & Vlad Wedding",
      actualGuestCount: 1,
      guestCount: 1,
    });
  });

  it("returns only venues that fit the guest count and are free on the selected date", async () => {
    const db = await readDb();
    db.events.push({
      id: 2,
      venueId: null,
      menuId: null,
      name: "Legacy Ballroom Booking",
      type: "Wedding",
      date: "2026-06-20",
      eventDate: "2026-06-20",
      venue: "The Grand Ballroom",
      guestCount: 140,
      estimatedGuests: 140,
      totalBudget: 0,
      notes: "",
      status: "pending",
      createdBy: "legacy@example.com",
      createdAt: "2026-05-01T09:00:00.000Z",
      updatedAt: "2026-05-01T09:00:00.000Z",
    });
    await writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, "utf8");

    const { response, body } = await request(
      "/api/Venues/available?date=2026-06-20&guestCount=120",
    );

    expect(response.status).toBe(200);
    expect(body.map((venue: { name: string }) => venue.name)).toEqual(["Crystal Hall"]);
  });

  it("persists venue coordinates and rejects invalid coordinates", async () => {
    const createResult = await request("/api/Venues", {
      method: "POST",
      body: JSON.stringify({
        name: "Le Chateau",
        type: "Indoor",
        address: "Strada Turturelelor 11, Bucharest",
        minCapacity: 80,
        maxCapacity: 220,
        estimatedPrice: 16000,
        latitude: 44.427171,
        longitude: 26.124891,
        amenities: ["Parking"],
      }),
    });

    expect(createResult.response.status).toBe(201);
    expect(createResult.body).toMatchObject({
      name: "Le Chateau",
      latitude: 44.427171,
      longitude: 26.124891,
    });

    const invalidResult = await request("/api/Venues", {
      method: "POST",
      body: JSON.stringify({
        name: "Invalid Coordinates Hall",
        address: "Bucharest",
        minCapacity: 80,
        maxCapacity: 220,
        latitude: 120,
        longitude: 26.124891,
      }),
    });

    expect(invalidResult.response.status).toBe(400);
    expect(invalidResult.body.message).toContain("latitude");
  });

  it("serves menus from the database and persists newly created menus", async () => {
    const beforeCreate = await request("/api/Menus");
    expect(beforeCreate.response.status).toBe(200);
    expect(beforeCreate.body).toEqual([
      expect.objectContaining({
        id: "traditional-simple",
        name: "Traditional Simple Menu",
        pricePerPerson: 70,
      }),
    ]);

    const createResult = await request("/api/Menus", {
      method: "POST",
      body: JSON.stringify({
        name: "Vegan Celebration",
        type: "vegan",
        tier: "premium",
        pricePerPerson: 98,
        description: "Plant-based premium menu",
        sections: [
          {
            title: "Dessert",
            items: ["Raw vegan chocolate cake"],
          },
        ],
      }),
    });

    expect(createResult.response.status).toBe(201);
    expect(createResult.body).toMatchObject({
      id: "vegan-celebration",
      name: "Vegan Celebration",
      price: 98,
      pricePerPerson: 98,
    });

    const db = await readDb();
    expect(db.menus).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "vegan-celebration",
          name: "Vegan Celebration",
        }),
      ]),
    );
  });

  it("syncs the full guest list for an event", async () => {
    const payload = {
      guests: [
        {
          ...baseGuest,
          id: 150,
          firstName: "Mara",
          lastName: "Ionescu",
          email: "mara@example.com",
          plusOne: true,
        },
      ],
    };

    const syncResult = await request("/api/Events/1/Guests/sync", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const getResult = await request("/api/Events/1/Guests");

    expect(syncResult.response.status).toBe(200);
    expect(getResult.body).toHaveLength(1);
    expect(getResult.body[0]).toMatchObject({
      id: 150,
      firstName: "Mara",
      plusOne: true,
      status: "confirmed",
    });
  });

  it("syncs todos using the frontend todo shape", async () => {
    const { response, body } = await request("/api/Events/1/Todos/sync", {
      method: "POST",
      body: JSON.stringify({
        todos: [
          {
            id: 250,
            text: "Pay photographer advance",
            completed: true,
            priority: "high",
            category: "Vendors",
            dueDate: "2026-05-18T00:00:00.000Z",
          },
        ],
      }),
    });

    expect(response.status).toBe(200);
    expect(body).toEqual([
      {
        id: 250,
        text: "Pay photographer advance",
        completed: true,
        priority: "high",
        category: "Vendors",
        dueDate: "2026-05-18T00:00:00.000Z",
      },
    ]);

    const db = await readDb();
    expect(db.checklistTasks).toEqual([
      expect.objectContaining({
        id: 250,
        eventId: 1,
        title: "Pay photographer advance",
        status: "completed",
      }),
    ]);
  });

  it("serves vendors without returning the venue supplier and can sync vendors back", async () => {
    const beforeSync = await request("/api/Events/1/Vendors");
    expect(beforeSync.body).toEqual([
      expect.objectContaining({
        id: 2,
        name: "Golden Frame Studio",
        category: "Photography",
        totalPrice: 2600,
        advancePaid: 900,
        paymentStatus: "advance",
      }),
    ]);

    const syncResult = await request("/api/Events/1/Vendors/sync", {
      method: "POST",
      body: JSON.stringify({
        vendors: [
          {
            id: 50,
            name: "Bloom Atelier",
            category: "Flowers",
            phone: "+40 731 200 005",
            email: "hello@bloom.ro",
            totalPrice: 2400,
            advancePaid: 2400,
            paymentStatus: "paid",
            notes: "Centerpieces",
          },
        ],
      }),
    });

    expect(syncResult.response.status).toBe(200);
    expect(syncResult.body).toEqual([
      expect.objectContaining({
        id: 50,
        name: "Bloom Atelier",
        paymentStatus: "paid",
        advancePaid: 2400,
      }),
    ]);

    const db = await readDb();
    expect(db.eventSuppliers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ eventId: 1, supplierId: 1 }),
        expect.objectContaining({ eventId: 1, supplierId: 50 }),
      ]),
    );
  });

  it("syncs manual budget items while preserving supplier expenses", async () => {
    const { response, body } = await request("/api/Events/1/BudgetItems/sync", {
      method: "POST",
      body: JSON.stringify({
        items: [
          {
            id: 400,
            name: "Printed invitations",
            category: "Invitations",
            estimated: 420,
            actual: 420,
            paid: true,
          },
        ],
      }),
    });

    expect(response.status).toBe(200);
    expect(body).toEqual([
      {
        id: 400,
        name: "Printed invitations",
        category: "Invitations",
        estimated: 420,
        actual: 420,
        paid: true,
      },
    ]);

    const db = await readDb();
    expect(db.expenses).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ supplierId: 2, description: "Photography package" }),
        expect.objectContaining({ supplierId: null, description: "Printed invitations" }),
      ]),
    );
  });
});
