
const express = require("express");
const router = express.Router();

const {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
} = require("../controllers/warehouseController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// All warehouse routes require authentication
router.use(protect);

// View all warehouses
router.get("/", authorize("Admin", "COO", "Warehouse Manager"), getWarehouses);

// Create warehouse
router.post("/", authorize("Admin", "COO"), createWarehouse);

// Update warehouse
router.put("/:id", authorize("Admin", "COO", "Warehouse Manager"), updateWarehouse);

// Delete warehouse
router.delete("/:id", authorize("Admin"), deleteWarehouse);

module.exports = router;
