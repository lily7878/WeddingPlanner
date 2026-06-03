const { readDb, writeDb } = require("../utils/jsonStore");
const { httpError } = require("../utils/httpError");

const menuTypes = ["traditional", "vegan", "vegetarian", "fasting"];
const menuTiers = ["simple", "premium"];

function cleanString(value, fallback = "") {
  if (value === undefined || value === null) {
    return fallback;
  }

  return String(value).trim();
}

function positiveNumber(value, name) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw httpError(400, `${name} must be a positive number`);
  }

  return parsed;
}

function makeSlug(value) {
  return cleanString(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "menu";
}

function makeUniqueMenuId(menus, name) {
  const baseId = makeSlug(name);
  const existingIds = new Set(menus.map((menu) => menu.id));
  let id = baseId;
  let suffix = 2;

  while (existingIds.has(id)) {
    id = `${baseId}-${suffix}`;
    suffix += 1;
  }

  return id;
}

function normalizeSections(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((section) => ({
      title: cleanString(section.title, "Main Course"),
      items: Array.isArray(section.items)
        ? section.items.map((item) => cleanString(item)).filter(Boolean)
        : [],
    }))
    .filter((section) => section.items.length > 0);
}

function createMenuDto(body) {
  const name = cleanString(body.name);
  if (!name) {
    throw httpError(400, "name is required");
  }

  const type = menuTypes.includes(body.type) ? body.type : "traditional";
  const tier = menuTiers.includes(body.tier) ? body.tier : "simple";
  const pricePerPerson = positiveNumber(body.pricePerPerson ?? body.price, "pricePerPerson");

  return {
    name,
    type,
    tier,
    price: pricePerPerson,
    pricePerPerson,
    description: cleanString(body.description),
    sections: normalizeSections(body.sections),
  };
}

async function getMenus(_req, res) {
  const db = await readDb();
  res.json(db.menus || []);
}

async function createMenu(req, res) {
  const dto = createMenuDto(req.body);
  const db = await readDb();
  db.menus = db.menus || [];

  const menu = {
    id: makeUniqueMenuId(db.menus, dto.name),
    ...dto,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.menus.push(menu);
  await writeDb(db);

  res.status(201).json(menu);
}

module.exports = {
  getMenus,
  createMenu,
};
