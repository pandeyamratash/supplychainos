
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const {
  getAdminDashboard
} = require("../controllers/adminController");

// Admin dashboard - Admin only
router.get(
  "/dashboard",
  protect,
  authorize("Admin"),
  getAdminDashboard
);

module.exports = router;
