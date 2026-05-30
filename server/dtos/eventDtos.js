const { httpError } = require("../utils/httpError");

function cleanString(value) {
  return typeof value === "string" ? value.trim() : value;
}

function optionalString(body, key, fallback = "") {
  const value = cleanString(body[key]);
  return value === undefined || value === null ? fallback : String(value);
}

function optionalNumber(body, key, fallback = 0) {
  const value = body[key];
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < 0) {
    throw httpError(400, `${key} must be a positive number`);
  }

  return parsed;
}

function createEventDto(body) {
  const name = cleanString(body.name);
  const date = cleanString(body.date || body.eventDate);

  if (!name || !date) {
    throw httpError(400, "name and date/eventDate are required");
  }

  const guestCount = optionalNumber(
    body,
    "guestCount",
    optionalNumber(body, "estimatedGuests"),
  );

  return {
    name,
    type: optionalString(body, "type", "Wedding"),
    date,
    eventDate: date,
    venueId: optionalNumber(body, "venueId", null),
    menuId: optionalString(body, "menuId", null),
    venue: optionalString(body, "venue"),
    guestCount,
    estimatedGuests: optionalNumber(body, "estimatedGuests", guestCount),
    totalBudget: optionalNumber(body, "totalBudget"),
    notes: optionalString(body, "notes"),
    status: optionalString(body, "status", "pending"),
    createdBy: optionalString(body, "createdBy", "planner"),
  };
}

function updateEventDto(body) {
  const allowedKeys = [
    "name",
    "type",
    "date",
    "eventDate",
    "venueId",
    "menuId",
    "venue",
    "guestCount",
    "estimatedGuests",
    "totalBudget",
    "notes",
    "status",
    "createdBy",
  ];
  const update = {};

  for (const key of allowedKeys) {
    if (!(key in body)) {
      continue;
    }

    if (["venueId", "guestCount", "estimatedGuests", "totalBudget"].includes(key)) {
      update[key] = optionalNumber(body, key, key === "venueId" ? null : 0);
    } else if (key === "menuId") {
      update[key] = optionalString(body, key, null);
    } else {
      update[key] = optionalString(body, key);
    }
  }

  if (Object.keys(update).length === 0) {
    throw httpError(400, "At least one event field must be provided");
  }

  if ("name" in update && !update.name) {
    throw httpError(400, "name cannot be empty");
  }

  if ("eventDate" in update && !("date" in update)) {
    update.date = update.eventDate;
  }

  if ("date" in update && !("eventDate" in update)) {
    update.eventDate = update.date;
  }

  if ("guestCount" in update && !("estimatedGuests" in update)) {
    update.estimatedGuests = update.guestCount;
  }

  if ("estimatedGuests" in update && !("guestCount" in update)) {
    update.guestCount = update.estimatedGuests;
  }

  if ("date" in update && !update.date) {
    throw httpError(400, "date cannot be empty");
  }

  return update;
}

module.exports = {
  createEventDto,
  updateEventDto,
};
