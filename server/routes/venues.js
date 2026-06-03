const express = require("express");
const venuesController = require("../controllers/venuesController");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.get("/", asyncHandler(venuesController.getVenues));
router.get("/available", asyncHandler(venuesController.getAvailableVenues));
router.get("/:venueId", asyncHandler(venuesController.getVenueById));
router.post("/", asyncHandler(venuesController.createVenue));
router.post("/:venueId", asyncHandler(venuesController.updateVenue));
router.delete("/:venueId", asyncHandler(venuesController.deleteVenue));

module.exports = router;
