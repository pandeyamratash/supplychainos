
const express = require("express");
const router = express.Router();

const {
  getSettings,
  updateProfile,
  updateNotifications,
  updatePreferences,
  changePassword
} = require("../controllers/settingsController");

const { protect } = require("../middleware/authMiddleware");

// All settings routes require authentication
router.use(protect);

router.get("/", getSettings);

router.put("/profile", updateProfile);

router.put("/notifications", updateNotifications);

router.put("/preferences", updatePreferences);

router.put("/password", changePassword);

module.exports = router;
