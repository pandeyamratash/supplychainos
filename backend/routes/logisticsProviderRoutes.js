
const express = require("express");
const router = express.Router();

const {
  getLogisticsProviders,
  getLogisticsProviderById,
  createLogisticsProvider,
  updateLogisticsProvider,
  deleteLogisticsProvider,
} = require("../controllers/logisticsController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// All routes require authentication
router.use(protect);

// View all providers
router.get(
  "/",
  authorize(
    "Admin",
    "COO",
    "Logistics Manager",
    "3PL Manager"
  ),
  getLogisticsProviders
);

// View provider by ID
router.get(
  "/:id",
  authorize(
    "Admin",
    "COO",
    "Logistics Manager",
    "3PL Manager"
  ),
  getLogisticsProviderById
);

// Create provider
router.post(
  "/",
  authorize(
    "Admin",
    "COO",
    "Logistics Manager"
  ),
  createLogisticsProvider
);

// Update provider
router.put(
  "/:id",
  authorize(
    "Admin",
    "COO",
    "Logistics Manager"
  ),
  updateLogisticsProvider
);

// Delete provider
router.delete(
  "/:id",
  authorize(
    "Admin",
    "COO"
  ),
  deleteLogisticsProvider
);

module.exports = router;
