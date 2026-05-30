const { getNextId, readDb, writeDb } = require("../utils/jsonStore");
const { httpError } = require("../utils/httpError");

const todoPriorities = ["high", "medium", "low"];
const vendorPaymentStatuses = ["none", "advance", "paid"];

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

function cleanString(value, fallback = "") {
  if (value === undefined || value === null) {
    return fallback;
  }
  return String(value).trim();
}

function positiveNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function taskToTodo(task) {
  return {
    id: task.id,
    text: task.title,
    completed: task.status === "completed",
    priority: todoPriorities.includes(task.priority) ? task.priority : "medium",
    category: task.category || "General",
    dueDate: task.dueDate || undefined,
  };
}

function todoToTask(todo, eventId, id) {
  return {
    id,
    eventId,
    title: cleanString(todo.text, "Wedding task"),
    dueDate: todo.dueDate || undefined,
    status: todo.completed ? "completed" : "pending",
    priority: todoPriorities.includes(todo.priority) ? todo.priority : "medium",
    category: cleanString(todo.category, "General"),
    notes: cleanString(todo.notes),
  };
}

function expenseToBudgetItem(expense) {
  return {
    id: expense.id,
    name: expense.description,
    category: expense.category || "Other",
    estimated: positiveNumber(expense.amount),
    actual: positiveNumber(expense.paidAmount),
    paid: expense.paymentStatus === "paid",
  };
}

function budgetItemToExpense(item, eventId, id) {
  const estimated = positiveNumber(item.estimated);
  const actual = positiveNumber(item.actual);
  const paid = Boolean(item.paid);

  return {
    id,
    eventId,
    supplierId: null,
    category: cleanString(item.category, "Other"),
    paymentStatus: paid ? "paid" : actual > 0 ? "advance" : "pending",
    description: cleanString(item.name, "Budget item"),
    amount: estimated,
    paidAmount: paid ? estimated : actual,
    remainingAmount: Math.max(0, estimated - (paid ? estimated : actual)),
    expenseDate: new Date().toISOString().slice(0, 10),
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function expensePaymentToVendorStatus(paymentStatus) {
  if (paymentStatus === "paid") {
    return "paid";
  }
  if (paymentStatus === "advance") {
    return "advance";
  }
  return "none";
}

function vendorToSupplier(vendor, id) {
  return {
    id,
    name: cleanString(vendor.name, "Vendor"),
    supplierType: cleanString(vendor.category, "Other"),
    phone: cleanString(vendor.phone),
    email: cleanString(vendor.email),
    basePrice: positiveNumber(vendor.totalPrice),
    notes: cleanString(vendor.notes),
  };
}

function vendorToExpense(vendor, eventId, supplierId, id) {
  const totalPrice = positiveNumber(vendor.totalPrice);
  const paymentStatus = vendorPaymentStatuses.includes(vendor.paymentStatus)
    ? vendor.paymentStatus
    : "none";
  const paidAmount = paymentStatus === "paid"
    ? totalPrice
    : paymentStatus === "advance"
      ? Math.min(totalPrice, positiveNumber(vendor.advancePaid))
      : 0;

  return {
    id,
    eventId,
    supplierId,
    paymentStatus: paymentStatus === "none" ? "pending" : paymentStatus,
    description: cleanString(vendor.name, "Vendor"),
    amount: totalPrice,
    paidAmount,
    remainingAmount: Math.max(0, totalPrice - paidAmount),
    expenseDate: new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function supplierToVendor(supplier, expense) {
  const totalPrice = positiveNumber(expense?.amount, positiveNumber(supplier.basePrice));
  const paymentStatus = expensePaymentToVendorStatus(expense?.paymentStatus);
  const advancePaid = paymentStatus === "paid"
    ? totalPrice
    : paymentStatus === "advance"
      ? Math.min(totalPrice, positiveNumber(expense?.paidAmount))
      : 0;

  return {
    id: supplier.id,
    name: supplier.name,
    category: supplier.supplierType || "Other",
    phone: supplier.phone || "",
    email: supplier.email || "",
    totalPrice,
    advancePaid,
    paymentStatus,
    notes: supplier.notes || "",
  };
}

async function getTodos(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const db = await readDb();
  findEvent(db, eventId);

  res.json(
    (db.checklistTasks || [])
      .filter((task) => task.eventId === eventId)
      .map(taskToTodo),
  );
}

async function syncTodos(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const rawTodos = Array.isArray(req.body) ? req.body : req.body.todos;
  if (!Array.isArray(rawTodos)) {
    throw httpError(400, "todos must be an array");
  }

  const db = await readDb();
  findEvent(db, eventId);

  let nextId = getNextId(db.checklistTasks || []);
  const todos = rawTodos.map((todo) => {
    const requestedId = Number(todo.id);
    const id = Number.isInteger(requestedId) && requestedId > 0 ? requestedId : nextId++;
    return todoToTask(todo, eventId, id);
  });

  db.checklistTasks = [
    ...(db.checklistTasks || []).filter((task) => task.eventId !== eventId),
    ...todos,
  ];
  await writeDb(db);

  res.json(todos.map(taskToTodo));
}

async function getBudgetItems(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const db = await readDb();
  findEvent(db, eventId);

  res.json(
    (db.expenses || [])
      .filter((expense) => expense.eventId === eventId && !expense.supplierId)
      .map(expenseToBudgetItem),
  );
}

async function syncBudgetItems(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const rawItems = Array.isArray(req.body) ? req.body : req.body.items;
  if (!Array.isArray(rawItems)) {
    throw httpError(400, "items must be an array");
  }

  const db = await readDb();
  findEvent(db, eventId);

  let nextId = getNextId(db.expenses || []);
  const expenses = rawItems.map((item) => {
    const requestedId = Number(item.id);
    const id = Number.isInteger(requestedId) && requestedId > 0 ? requestedId : nextId++;
    return budgetItemToExpense(item, eventId, id);
  });

  db.expenses = [
    ...(db.expenses || []).filter((expense) => expense.eventId !== eventId || expense.supplierId),
    ...expenses,
  ];
  await writeDb(db);

  res.json(expenses.map(expenseToBudgetItem));
}

async function getVendors(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const db = await readDb();
  findEvent(db, eventId);

  const suppliersById = new Map((db.suppliers || []).map((supplier) => [supplier.id, supplier]));
  const expensesBySupplierId = new Map(
    (db.expenses || [])
      .filter((expense) => expense.eventId === eventId && expense.supplierId)
      .map((expense) => [expense.supplierId, expense]),
  );
  const vendors = (db.eventSuppliers || [])
    .filter((link) => link.eventId === eventId)
    .map((link) => suppliersById.get(link.supplierId))
    .filter((supplier) => supplier && supplier.supplierType !== "Venue")
    .map((supplier) => supplierToVendor(supplier, expensesBySupplierId.get(supplier.id)));

  res.json(vendors);
}

async function syncVendors(req, res) {
  const eventId = parseId(req.params.eventId, "eventId");
  const rawVendors = Array.isArray(req.body) ? req.body : req.body.vendors;
  if (!Array.isArray(rawVendors)) {
    throw httpError(400, "vendors must be an array");
  }

  const db = await readDb();
  findEvent(db, eventId);
  db.suppliers = db.suppliers || [];
  db.eventSuppliers = db.eventSuppliers || [];
  db.expenses = db.expenses || [];

  const currentSupplierIds = new Set(
    db.eventSuppliers
      .filter((link) => link.eventId === eventId)
      .map((link) => link.supplierId),
  );
  const venueSupplierIds = new Set(
    db.suppliers
      .filter((supplier) => supplier.supplierType === "Venue")
      .map((supplier) => supplier.id),
  );
  const currentVendorSupplierIds = [...currentSupplierIds].filter((id) => !venueSupplierIds.has(id));

  db.eventSuppliers = db.eventSuppliers.filter(
    (link) => link.eventId !== eventId || !currentVendorSupplierIds.includes(link.supplierId),
  );
  db.expenses = db.expenses.filter(
    (expense) => expense.eventId !== eventId || !currentVendorSupplierIds.includes(expense.supplierId),
  );

  let nextSupplierId = getNextId(db.suppliers);
  let nextExpenseId = getNextId(db.expenses);
  const syncedVendors = rawVendors.map((vendor) => {
    const requestedId = Number(vendor.id);
    const supplierId = Number.isInteger(requestedId) && requestedId > 0 ? requestedId : nextSupplierId++;
    const supplier = vendorToSupplier(vendor, supplierId);
    const supplierIndex = db.suppliers.findIndex((item) => item.id === supplierId);

    if (supplierIndex === -1) {
      db.suppliers.push(supplier);
    } else {
      db.suppliers[supplierIndex] = { ...db.suppliers[supplierIndex], ...supplier };
    }

    db.eventSuppliers.push({
      eventId,
      supplierId,
      collaborationStatus: "confirmed",
      notes: cleanString(vendor.notes),
    });
    db.expenses.push(vendorToExpense(vendor, eventId, supplierId, nextExpenseId++));

    return supplierToVendor(supplier, db.expenses[db.expenses.length - 1]);
  });

  await writeDb(db);

  res.json(syncedVendors);
}

module.exports = {
  getTodos,
  syncTodos,
  getBudgetItems,
  syncBudgetItems,
  getVendors,
  syncVendors,
};
