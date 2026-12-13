
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
  deleteUser
} = require("../controllers/userController");

// All routes require authentication
router.use(protect);

// View users
router.get(
  "/",
  authorize("Admin"),
  getUsers
);

// View individual user
router.get(
  "/:id",
  authorize("Admin"),
  getUserById
);

// Create user
router.post(
  "/",
  authorize("Admin"),
  createUser
);

// Update user
router.put(
  "/:id",
  authorize("Admin"),
  updateUser
);

// Activate / deactivate user
router.patch(
  "/:id/status",
  authorize("Admin"),
  updateUserStatus
);

// Delete user
router.delete(
  "/:id",
  authorize("Admin"),
  deleteUser
);

module.exports = router;
