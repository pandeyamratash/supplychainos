
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const {
  getRoles,
  getRoleById,
  updateRole
} = require("../controllers/roleController");

router.use(protect);

// View all roles
router.get(
  "/",
  authorize("Admin"),
  getRoles
);

// View individual role
router.get(
  "/:id",
  authorize("Admin"),
  getRoleById
);

// Update role permissions and description
router.put(
  "/:id",
  authorize("Admin"),
  updateRole
);

module.exports = router;
