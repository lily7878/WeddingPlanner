const { createVenueDto, updateVenueDto } = require("../dtos/venueDtos");
const { getNextId, readDb, writeDb } = require("../utils/jsonStore");
const { httpError } = require("../utils/httpError");

function parseId(value, name) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(400, `${name} must be a positive integer`);
  }
  return id;
}

function parseGuestCount(value) {
  const guestCount = Number(value);
  if (!Number.isInteger(guestCount) || guestCount <= 0) {
    throw httpError(400, "guestCount must be a positive integer");
  }
  return guestCount;
}

function normalizeDateKey(value) {
  if (!value) {
    return null;
  }

  const rawValue = String(value).trim();
  if (!rawValue) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
    return rawValue;
  }

  const parsed = new Date(rawValue);
  if (Number.isNaN(parsed.getTime())) {
    const datePrefix = rawValue.match(/^(\d{4}-\d{2}-\d{2})/);
    return datePrefix ? datePrefix[1] : null;
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeVenueName(value) {
  return String(value || "").trim().toLowerCase();
}

function venueMatchesCapacity(venue, guestCount) {
  return guestCount >= Number(venue.minCapacity || 0) &&
    guestCount <= Number(venue.maxCapacity || 0);
}

function eventBooksVenueOnDate(event, venue, dateKey) {
  const eventDateKey = normalizeDateKey(event.eventDate || event.date);
  if (eventDateKey !== dateKey) {
    return false;
  }

  const eventVenueId = Number(event.venueId);
  if (eventVenueId > 0 && eventVenueId === venue.id) {
    return true;
  }

  return normalizeVenueName(event.venue) === normalizeVenueName(venue.name);
}

async function getVenues(_req, res) {
  const db = await readDb();
  res.json(db.venues);
}

async function getAvailableVenues(req, res) {
  const dateKey = normalizeDateKey(req.query.date || req.query.eventDate);
  if (!dateKey) {
    throw httpError(400, "date is required");
  }

  const guestCount = parseGuestCount(req.query.guestCount);
  const db = await readDb();
  const venues = db.venues.filter((venue) => {
    if (!venueMatchesCapacity(venue, guestCount)) {
      return false;
    }

    return !db.events.some((event) => eventBooksVenueOnDate(event, venue, dateKey));
  });

  res.json(venues);
}

async function getVenueById(req, res) {
  const venueId = parseId(req.params.venueId, "venueId");
  const db = await readDb();
  const venue = db.venues.find((item) => item.id === venueId);

  if (!venue) {
    throw httpError(404, `Venue ${venueId} was not found`);
  }

  res.json(venue);
}

async function createVenue(req, res) {
  const dto = createVenueDto(req.body);
  const db = await readDb();
  const now = new Date().toISOString();
  const venue = {
    id: getNextId(db.venues),
    ...dto,
    createdAt: now,
    updatedAt: now,
  };

  db.venues.push(venue);
  await writeDb(db);

  res.status(201).json(venue);
}

async function updateVenue(req, res) {
  const venueId = parseId(req.params.venueId, "venueId");
  const dto = updateVenueDto(req.body);
  const db = await readDb();
  const venueIndex = db.venues.findIndex((item) => item.id === venueId);

  if (venueIndex === -1) {
    throw httpError(404, `Venue ${venueId} was not found`);
  }

  const updatedVenue = {
    ...db.venues[venueIndex],
    ...dto,
    updatedAt: new Date().toISOString(),
  };

  if (
    updatedVenue.maxCapacity > 0 &&
    updatedVenue.minCapacity > updatedVenue.maxCapacity
  ) {
    throw httpError(400, "minCapacity cannot be greater than maxCapacity");
  }

  db.venues[venueIndex] = updatedVenue;
  await writeDb(db);

  res.json(updatedVenue);
}

async function deleteVenue(req, res) {
  const venueId = parseId(req.params.venueId, "venueId");
  const db = await readDb();
  const venueIndex = db.venues.findIndex((item) => item.id === venueId);

  if (venueIndex === -1) {
    throw httpError(404, `Venue ${venueId} was not found`);
  }

  const isUsedByEvent = db.events.some((event) => event.venueId === venueId);
  if (isUsedByEvent) {
    throw httpError(409, "Venue cannot be deleted because it is used by an event");
  }

  const [deletedVenue] = db.venues.splice(venueIndex, 1);
  await writeDb(db);

  res.json({
    message: "Venue deleted",
    venue: deletedVenue,
  });
}

module.exports = {
  getVenues,
  getAvailableVenues,
  getVenueById,
  createVenue,
  updateVenue,
  deleteVenue,
};
