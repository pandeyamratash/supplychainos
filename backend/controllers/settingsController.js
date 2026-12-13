
const User = require("../models/User");

// Get current user's settings
const getSettings = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-password")
      .populate("role", "name");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      settings: {
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        department: user.department || "",
        role: user.role?.name || "",
        notifications: user.notifications,
        preferences: user.preferences
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch settings",
      error: error.message
    });
  }
};

// Update profile
const updateProfile = async (req, res) => {
  try {
    const { name, email, phone, department } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    user.name = name.trim();
    user.email = normalizedEmail;
    user.phone = phone || "";
    user.department = department || "";

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        department: user.department
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update profile",
      error: error.message
    });
  }
};

// Update notification preferences
const updateNotifications = async (req, res) => {
  try {
    const {
      emailNotifications,
      shipmentAlerts,
      inventoryAlerts,
      systemAlerts
    } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    user.notifications = {
      emailNotifications: emailNotifications ?? user.notifications.emailNotifications,
      shipmentAlerts: shipmentAlerts ?? user.notifications.shipmentAlerts,
      inventoryAlerts: inventoryAlerts ?? user.notifications.inventoryAlerts,
      systemAlerts: systemAlerts ?? user.notifications.systemAlerts
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: "Notification preferences updated",
      notifications: user.notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update notifications",
      error: error.message
    });
  }
};

// Update system preferences
const updatePreferences = async (req, res) => {
  try {
    const { timezone, dateFormat, language } = req.body;

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    user.preferences = {
      timezone: timezone ?? user.preferences.timezone,
      dateFormat: dateFormat ?? user.preferences.dateFormat,
      language: language ?? user.preferences.language
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: "Preferences updated successfully",
      preferences: user.preferences
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update preferences",
      error: error.message
    });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "All password fields are required"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match"
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to change password",
      error: error.message
    });
  }
};

module.exports = {
  getSettings,
  updateProfile,
  updateNotifications,
  updatePreferences,
  changePassword
};
