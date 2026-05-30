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

async function getVenues(_req, res) {
  const db = await readDb();
  res.json(db.venues);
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
  getVenueById,
  createVenue,
  updateVenue,
  deleteVenue,
};
