const { createEventDto, updateEventDto } = require("../dtos/eventDtos");
const { getNextId, readDb, writeDb } = require("../utils/jsonStore");
const { httpError } = require("../utils/httpError");

function parseId(value, name) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(400, `${name} must be a positive integer`);
  }
  return id;
}

async function getEvents(_req, res) {
  const db = await readDb();
  const events = db.events.map((event) => {
    const actualGuestCount = db.guests.filter((guest) => guest.eventId === event.id).length;
    return {
      ...event,
      actualGuestCount,
      guestCount: actualGuestCount || event.guestCount || event.estimatedGuests || 0,
    };
  });

  res.json(events);
}

async function getEventById(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const db = await readDb();
  const event = db.events.find((item) => item.id === eventId);

  if (!event) {
    throw httpError(404, `Event ${eventId} was not found`);
  }

  res.json({
    ...event,
    actualGuestCount: db.guests.filter((guest) => guest.eventId === eventId).length,
    guestCount:
      db.guests.filter((guest) => guest.eventId === eventId).length ||
      event.guestCount ||
      event.estimatedGuests ||
      0,
    guests: db.guests.filter((guest) => guest.eventId === eventId),
  });
}

async function createEvent(req, res) {
  const dto = createEventDto(req.body);
  const db = await readDb();
  const now = new Date().toISOString();
  const event = {
    id: getNextId(db.events),
    ...dto,
    createdAt: now,
    updatedAt: now,
  };

  db.events.push(event);
  await writeDb(db);

  res.status(201).json(event);
}

async function updateEvent(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const dto = updateEventDto(req.body);
  const db = await readDb();
  const eventIndex = db.events.findIndex((item) => item.id === eventId);

  if (eventIndex === -1) {
    throw httpError(404, `Event ${eventId} was not found`);
  }

  const updatedEvent = {
    ...db.events[eventIndex],
    ...dto,
    updatedAt: new Date().toISOString(),
  };
  db.events[eventIndex] = updatedEvent;
  await writeDb(db);

  res.json(updatedEvent);
}

async function deleteEvent(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const db = await readDb();
  const eventIndex = db.events.findIndex((item) => item.id === eventId);

  if (eventIndex === -1) {
    throw httpError(404, `Event ${eventId} was not found`);
  }

  const [deletedEvent] = db.events.splice(eventIndex, 1);
  const deletedGuests = db.guests.filter((guest) => guest.eventId === eventId);
  db.guests = db.guests.filter((guest) => guest.eventId !== eventId);
  await writeDb(db);

  res.json({
    message: "Event deleted",
    event: deletedEvent,
    deletedGuests: deletedGuests.length,
  });
}

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
};
