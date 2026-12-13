
const Role = require("../models/Role");
const User = require("../models/User");

// Get all roles
const getRoles = async (req, res) => {
  try {
    const roles = await Role.find().sort({ name: 1 });

    const rolesWithUserCount = await Promise.all(
      roles.map(async (role) => {
        const userCount = await User.countDocuments({
          role: role._id
        });

        return {
          ...role.toObject(),
          userCount
        };
      })
    );

    res.status(200).json({
      success: true,
      count: roles.length,
      roles: rolesWithUserCount
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve roles",
      error: error.message
    });
  }
};

// Get role by ID
const getRoleById = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found"
      });
    }

    const userCount = await User.countDocuments({
      role: role._id
    });

    res.status(200).json({
      success: true,
      role: {
        ...role.toObject(),
        userCount
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve role",
      error: error.message
    });
  }
};

// Update role description and permissions
const updateRole = async (req, res) => {
  try {
    const { description, permissions } = req.body;

    if (description === undefined && permissions === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide a description or permissions to update"
      });
    }

    if (
      permissions !== undefined &&
      (!Array.isArray(permissions) ||
        !permissions.every(
          (permission) => typeof permission === "string" && permission.trim()
        ))
    ) {
      return res.status(400).json({
        success: false,
        message: "Permissions must be an array of non-empty strings"
      });
    }

    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found"
      });
    }

    if (description !== undefined) {
      role.description = description.trim();
    }

    if (permissions !== undefined) {
      role.permissions = [...new Set(
        permissions.map((permission) => permission.trim())
      )];
    }

    await role.save();

    res.status(200).json({
      success: true,
      message: "Role updated successfully",
      role
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update role",
      error: error.message
    });
  }
};

module.exports = {
  getRoles,
  getRoleById,
  updateRole
};
