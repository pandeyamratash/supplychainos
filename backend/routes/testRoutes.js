
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Protected profile route
router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You have accessed a protected route!",
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role.name
    }
  });
});

// Admin-only route
router.get("/admin", protect, authorize("Admin"), (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the Admin area!"
  });
});

module.exports = router;
