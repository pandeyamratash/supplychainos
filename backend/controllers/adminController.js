
const User = require("../models/User");
const Role = require("../models/Role");
const Warehouse = require("../models/Warehouse");
const Inventory = require("../models/Inventory");
const Shipment = require("../models/Shipment");
const LogisticsProvider = require("../models/LogisticsProvider");

const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalRoles,
      totalWarehouses,
      totalInventoryItems,
      totalShipments,
      totalProviders
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Role.countDocuments(),
      Warehouse.countDocuments(),
      Inventory.countDocuments(),
      Shipment.countDocuments(),
      LogisticsProvider.countDocuments()
    ]);

    res.status(200).json({
      success: true,
      message: "Admin dashboard statistics retrieved successfully",
      statistics: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        totalRoles,
        totalWarehouses,
        totalInventoryItems,
        totalShipments,
        totalProviders
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard statistics",
      error: error.message
    });
  }
};

module.exports = { getAdminDashboard };
