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

function optionalCoordinate(body, key, min, max) {
  const value = body[key];
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < min || parsed > max) {
    throw httpError(400, `${key} must be between ${min} and ${max}`);
  }

  return parsed;
}

function optionalStringArray(body, key) {
  const value = body[key];
  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw httpError(400, `${key} must be an array`);
  }

  return value.map((item) => String(item).trim()).filter(Boolean);
}

function createVenueDto(body) {
  const name = cleanString(body.name);

  if (!name) {
    throw httpError(400, "name is required");
  }

  const minCapacity = optionalNumber(body, "minCapacity");
  const maxCapacity = optionalNumber(body, "maxCapacity");
  const estimatedPrice = optionalNumber(
    body,
    "estimatedPrice",
    optionalNumber(body, "price"),
  );

  if (maxCapacity > 0 && minCapacity > maxCapacity) {
    throw httpError(400, "minCapacity cannot be greater than maxCapacity");
  }

  return {
    name,
    type: optionalString(body, "type", "Other"),
    address: optionalString(body, "address"),
    phone: optionalString(body, "phone"),
    website: optionalString(body, "website"),
    minCapacity,
    maxCapacity,
    price: estimatedPrice,
    estimatedPrice,
    latitude: optionalCoordinate(body, "latitude", -90, 90),
    longitude: optionalCoordinate(body, "longitude", -180, 180),
    image: optionalString(body, "image"),
    amenities: optionalStringArray(body, "amenities"),
  };
}

function updateVenueDto(body) {
  const allowedKeys = [
    "name",
    "type",
    "address",
    "phone",
    "website",
    "minCapacity",
    "maxCapacity",
    "price",
    "estimatedPrice",
    "latitude",
    "longitude",
    "image",
    "amenities",
  ];
  const update = {};

  for (const key of allowedKeys) {
    if (!(key in body)) {
      continue;
    }

    if (["minCapacity", "maxCapacity", "price", "estimatedPrice"].includes(key)) {
      update[key] = optionalNumber(body, key);
    } else if (key === "latitude") {
      update[key] = optionalCoordinate(body, key, -90, 90);
    } else if (key === "longitude") {
      update[key] = optionalCoordinate(body, key, -180, 180);
    } else if (key === "amenities") {
      update[key] = optionalStringArray(body, key);
    } else {
      update[key] = optionalString(body, key);
    }
  }

  if (Object.keys(update).length === 0) {
    throw httpError(400, "At least one venue field must be provided");
  }

  if ("name" in update && !update.name) {
    throw httpError(400, "name cannot be empty");
  }

  if (
    "minCapacity" in update &&
    "maxCapacity" in update &&
    update.maxCapacity > 0 &&
    update.minCapacity > update.maxCapacity
  ) {
    throw httpError(400, "minCapacity cannot be greater than maxCapacity");
  }

  if ("estimatedPrice" in update && !("price" in update)) {
    update.price = update.estimatedPrice;
  }

  if ("price" in update && !("estimatedPrice" in update)) {
    update.estimatedPrice = update.price;
  }

  return update;
}

module.exports = {
  createVenueDto,
  updateVenueDto,
};
