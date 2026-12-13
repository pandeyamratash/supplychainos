
const express = require("express");
const router = express.Router();

const {
  getInventory,
  getInventoryById,
  createInventory,
  updateInventory,
  deleteInventory,
} = require("../controllers/inventoryController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// All inventory routes require authentication
router.use(protect);

// Get all inventory
router.get(
  "/",
  authorize("Admin", "Manager", "Employee"),
  getInventory
);

// Get inventory by ID
router.get(
  "/:id",
  authorize("Admin", "Manager", "Employee"),
  getInventoryById
);

// Create inventory
router.post(
  "/",
  authorize("Admin", "Manager"),
  createInventory
);

// Update inventory
router.put(
  "/:id",
  authorize("Admin", "Manager"),
  updateInventory
);

// Delete inventory
router.delete(
  "/:id",
  authorize("Admin"),
  deleteInventory
);

module.exports = router;
