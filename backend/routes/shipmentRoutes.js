
const express = require("express");
const router = express.Router();

const {
  getShipments,
  getShipmentById,
  createShipment,
  updateShipment,
  updateShipmentStatus,
  deleteShipment
} = require("../controllers/shipmentController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// All shipment routes require authentication
router.use(protect);

// View all shipments
router.get(
  "/",
  authorize(
    "Admin",
    "COO",
    "Warehouse Manager",
    "Logistics Manager",
    "3PL Manager",
    "Employee"
  ),
  getShipments
);

// View one shipment
router.get(
  "/:id",
  authorize(
    "Admin",
    "COO",
    "Warehouse Manager",
    "Logistics Manager",
    "3PL Manager",
    "Employee"
  ),
  getShipmentById
);

// Create shipment
router.post(
  "/",
  authorize(
    "Admin",
    "COO",
    "Warehouse Manager",
    "Logistics Manager",
    "3PL Manager"
  ),
  createShipment
);

// Update shipment details
router.put(
  "/:id",
  authorize(
    "Admin",
    "COO",
    "Warehouse Manager",
    "Logistics Manager",
    "3PL Manager"
  ),
  updateShipment
);

// Update shipment status
router.patch(
  "/:id/status",
  authorize(
    "Admin",
    "COO",
    "Warehouse Manager",
    "Logistics Manager",
    "3PL Manager"
  ),
  updateShipmentStatus
);

// Delete shipment
router.delete(
  "/:id",
  authorize("Admin", "COO"),
  deleteShipment
);

module.exports = router;
