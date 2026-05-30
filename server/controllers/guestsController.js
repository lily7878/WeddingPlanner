const { createGuestDto, updateGuestDto, bulkCreateGuestDto } = require("../dtos/guestDtos");
const { getNextId, readDb, writeDb } = require("../utils/jsonStore");
const { httpError } = require("../utils/httpError");

function parseId(value, name) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(400, `${name} must be a positive integer`);
  }
  return id;
}

function findEvent(db, eventId) {
  const event = db.events.find((item) => item.id === eventId);
  if (!event) {
    throw httpError(404, `Event ${eventId} was not found`);
  }
  return event;
}

function normalizeSyncedGuest(raw, eventId, id, existingGuest) {
  const dto = createGuestDto({
    ...raw,
    firstName: raw.firstName || "Guest",
    lastName: raw.lastName || "+1",
  });
  const now = new Date().toISOString();

  return {
    ...existingGuest,
    id,
    eventId,
    ...dto,
    plusOneForGuestId:
      raw.plusOneForGuestId === undefined || raw.plusOneForGuestId === null || raw.plusOneForGuestId === ""
        ? null
        : Number(raw.plusOneForGuestId),
    createdAt: existingGuest?.createdAt || raw.createdAt || now,
    updatedAt: now,
  };
}

async function getGuests(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const db = await readDb();
  findEvent(db, eventId);

  res.json(db.guests.filter((guest) => guest.eventId === eventId));
}

async function getGuestById(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const guestId = parseId(req.params.guestId, "guestId");
  const db = await readDb();
  findEvent(db, eventId);

  const guest = db.guests.find((item) => item.eventId === eventId && item.id === guestId);
  if (!guest) {
    throw httpError(404, `Guest ${guestId} was not found for event ${eventId}`);
  }

  res.json(guest);
}

async function createGuest(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const dto = createGuestDto(req.body);
  const db = await readDb();
  findEvent(db, eventId);

  const now = new Date().toISOString();
  const guest = {
    id: getNextId(db.guests),
    eventId,
    ...dto,
    createdAt: now,
    updatedAt: now,
  };

  db.guests.push(guest);
  await writeDb(db);

  res.status(201).json(guest);
}

async function bulkCreateGuests(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const guestDtos = bulkCreateGuestDto(req.body);
  const db = await readDb();
  findEvent(db, eventId);

  const now = new Date().toISOString();
  let nextId = getNextId(db.guests);
  const guests = guestDtos.map((dto) => ({
    id: nextId++,
    eventId,
    ...dto,
    createdAt: now,
    updatedAt: now,
  }));

  db.guests.push(...guests);
  await writeDb(db);

  res.status(201).json({
    created: guests.length,
    guests,
  });
}

async function syncGuests(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const rawGuests = Array.isArray(req.body) ? req.body : req.body.guests;
  if (!Array.isArray(rawGuests)) {
    throw httpError(400, "guests must be an array");
  }

  const db = await readDb();
  findEvent(db, eventId);

  const existingGuests = db.guests.filter((guest) => guest.eventId === eventId);
  const existingById = new Map(existingGuests.map((guest) => [guest.id, guest]));
  let nextId = getNextId(db.guests);
  const syncedGuests = rawGuests.map((guest) => {
    const requestedId = Number(guest.id);
    const id = Number.isInteger(requestedId) && requestedId > 0 ? requestedId : nextId++;
    return normalizeSyncedGuest(guest, eventId, id, existingById.get(id));
  });

  db.guests = [
    ...db.guests.filter((guest) => guest.eventId !== eventId),
    ...syncedGuests,
  ];
  await writeDb(db);

  res.json(syncedGuests);
}

async function updateGuest(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const guestId = parseId(req.params.guestId, "guestId");
  const dto = updateGuestDto(req.body);
  const db = await readDb();
  findEvent(db, eventId);

  const guestIndex = db.guests.findIndex((item) => item.eventId === eventId && item.id === guestId);
  if (guestIndex === -1) {
    throw httpError(404, `Guest ${guestId} was not found for event ${eventId}`);
  }

  const updatedGuest = {
    ...db.guests[guestIndex],
    ...dto,
    updatedAt: new Date().toISOString(),
  };
  db.guests[guestIndex] = updatedGuest;
  await writeDb(db);

  res.json(updatedGuest);
}

async function deleteGuest(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const guestId = parseId(req.params.guestId, "guestId");
  const db = await readDb();
  findEvent(db, eventId);

  const guestIndex = db.guests.findIndex((item) => item.eventId === eventId && item.id === guestId);
  if (guestIndex === -1) {
    throw httpError(404, `Guest ${guestId} was not found for event ${eventId}`);
  }

  const [deletedGuest] = db.guests.splice(guestIndex, 1);
  await writeDb(db);

  res.json({
    message: "Guest deleted",
    guest: deletedGuest,
  });
}

module.exports = {
  getGuests,
  getGuestById,
  createGuest,
  bulkCreateGuests,
  syncGuests,
  updateGuest,
  deleteGuest,
};
