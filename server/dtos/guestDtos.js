const { httpError } = require("../utils/httpError");

const genderValues = ["male", "female", "other", ""];
const dietaryValues = ["none", "vegan", "vegetarian", "gluten-free", "halal", "kosher", "other"];
const groupValues = ["family", "friends", "colleagues", "other"];
const statusValues = ["confirmed", "pending", "declined"];

function cleanString(value) {
  return typeof value === "string" ? value.trim() : value;
}

function optionalString(body, key, fallback = "") {
  const value = cleanString(body[key]);
  return value === undefined || value === null ? fallback : String(value);
}

function enumValue(body, key, allowed, fallback) {
  const value = cleanString(body[key]);
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (!allowed.includes(value)) {
    throw httpError(400, `Invalid ${key}`, { allowedValues: allowed });
  }

  return value;
}

function numberValue(body, key, fallback = "") {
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

function booleanValue(body, key, fallback = false) {
  const value = body[key];
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value === 1;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes"].includes(normalized)) {
      return true;
    }
    if (["false", "0", "no"].includes(normalized)) {
      return false;
    }
  }

  throw httpError(400, `${key} must be a boolean`);
}

function createGuestDto(body) {
  const firstName = cleanString(body.firstName);
  const lastName = cleanString(body.lastName);

  if (!firstName || !lastName) {
    throw httpError(400, "firstName and lastName are required");
  }

  return {
    tableId: numberValue(body, "tableId", null),
    menuId: optionalString(body, "menuId"),
    firstName,
    lastName,
    email: optionalString(body, "email"),
    phone: optionalString(body, "phone"),
    age: numberValue(body, "age"),
    gender: enumValue(body, "gender", genderValues, ""),
    dietaryRequirements: enumValue(body, "dietaryRequirements", dietaryValues, "none"),
    group: enumValue(body, "group", groupValues, "friends"),
    rsvpStatus: enumValue(body, "rsvpStatus", statusValues, enumValue(body, "status", statusValues, "pending")),
    status: enumValue(body, "status", statusValues, enumValue(body, "rsvpStatus", statusValues, "pending")),
    notes: optionalString(body, "notes"),
    plusOne: booleanValue(body, "plusOne"),
  };
}

function updateGuestDto(body) {
  const allowedKeys = [
    "firstName",
    "lastName",
    "tableId",
    "menuId",
    "email",
    "phone",
    "age",
    "gender",
    "dietaryRequirements",
    "group",
    "rsvpStatus",
    "status",
    "notes",
    "plusOne",
  ];
  const update = {};

  for (const key of allowedKeys) {
    if (!(key in body)) {
      continue;
    }

    if (["age", "tableId"].includes(key)) {
      update[key] = numberValue(body, key);
    } else if (key === "gender") {
      update[key] = enumValue(body, key, genderValues, "");
    } else if (key === "dietaryRequirements") {
      update[key] = enumValue(body, key, dietaryValues, "none");
    } else if (key === "group") {
      update[key] = enumValue(body, key, groupValues, "friends");
    } else if (key === "status") {
      update[key] = enumValue(body, key, statusValues, "pending");
    } else if (key === "rsvpStatus") {
      update[key] = enumValue(body, key, statusValues, "pending");
    } else if (key === "plusOne") {
      update[key] = booleanValue(body, key);
    } else {
      update[key] = optionalString(body, key);
    }
  }

  if (Object.keys(update).length === 0) {
    throw httpError(400, "At least one guest field must be provided");
  }

  if ("firstName" in update && !update.firstName) {
    throw httpError(400, "firstName cannot be empty");
  }

  if ("lastName" in update && !update.lastName) {
    throw httpError(400, "lastName cannot be empty");
  }

  if ("status" in update && !("rsvpStatus" in update)) {
    update.rsvpStatus = update.status;
  }

  if ("rsvpStatus" in update && !("status" in update)) {
    update.status = update.rsvpStatus;
  }

  return update;
}

function bulkCreateGuestDto(body) {
  if (!Array.isArray(body.guests) || body.guests.length === 0) {
    throw httpError(400, "guests must be a non-empty array");
  }

  return body.guests.map(createGuestDto);
}

module.exports = {
  createGuestDto,
  updateGuestDto,
  bulkCreateGuestDto,
};
