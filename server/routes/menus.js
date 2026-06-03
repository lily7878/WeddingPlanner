const express = require("express");
const menusController = require("../controllers/menusController");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.get("/", asyncHandler(menusController.getMenus));
router.post("/", asyncHandler(menusController.createMenu));

module.exports = router;
