const fs = require("fs/promises");
const path = require("path");

function getDbPath() {
  return process.env.EVERAFTER_DB_PATH || path.join(__dirname, "..", "data", "db.json");
}

async function readDb() {
  const content = await fs.readFile(getDbPath(), "utf8");
  return JSON.parse(content);
}

async function writeDb(db) {
  await fs.writeFile(getDbPath(), `${JSON.stringify(db, null, 2)}\n`, "utf8");
}

function getNextId(items) {
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

module.exports = {
  readDb,
  writeDb,
  getNextId,
};
