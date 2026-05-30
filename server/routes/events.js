const express = require("express");
const eventsController = require("../controllers/eventsController");
const guestsController = require("../controllers/guestsController");
const planningController = require("../controllers/planningController");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.get("/", asyncHandler(eventsController.getEvents));
router.get("/:eventId", asyncHandler(eventsController.getEventById));
router.post("/", asyncHandler(eventsController.createEvent));
router.post("/:eventId", asyncHandler(eventsController.updateEvent));
router.delete("/:eventId", asyncHandler(eventsController.deleteEvent));

router.get("/:eventId/Guests", asyncHandler(guestsController.getGuests));
router.get("/:eventId/Guests/:guestId", asyncHandler(guestsController.getGuestById));
router.post("/:eventId/Guests", asyncHandler(guestsController.createGuest));
router.post("/:eventId/Guests/bulk", asyncHandler(guestsController.bulkCreateGuests));
router.post("/:eventId/Guests/sync", asyncHandler(guestsController.syncGuests));
router.post("/:eventId/Guests/:guestId", asyncHandler(guestsController.updateGuest));
router.delete("/:eventId/Guests/:guestId", asyncHandler(guestsController.deleteGuest));

router.get("/:eventId/Todos", asyncHandler(planningController.getTodos));
router.post("/:eventId/Todos/sync", asyncHandler(planningController.syncTodos));
router.get("/:eventId/Vendors", asyncHandler(planningController.getVendors));
router.post("/:eventId/Vendors/sync", asyncHandler(planningController.syncVendors));
router.get("/:eventId/BudgetItems", asyncHandler(planningController.getBudgetItems));
router.post("/:eventId/BudgetItems/sync", asyncHandler(planningController.syncBudgetItems));

module.exports = router;
