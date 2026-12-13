
const Warehouse = require("../models/Warehouse");

// Get all warehouses
const getWarehouses = async (req, res) => {
  try {
    const warehouses = await Warehouse.find()
      .populate("manager", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: warehouses.length,
      warehouses,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve warehouses",
      error: error.message,
    });
  }
};

// Create warehouse
const createWarehouse = async (req, res) => {
  try {
    const {
      name,
      warehouseCode,
      location,
      capacity,
      manager,
    } = req.body;

    if (!name || !warehouseCode || !location || capacity === undefined) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required warehouse details.",
      });
    }

    const existingWarehouse = await Warehouse.findOne({
      warehouseCode: warehouseCode.trim().toUpperCase(),
    });

    if (existingWarehouse) {
      return res.status(409).json({
        success: false,
        message: "Warehouse code already exists.",
      });
    }

    const warehouse = await Warehouse.create({
      name,
      warehouseCode: warehouseCode.trim().toUpperCase(),
      location,
      capacity,
      manager: manager || undefined,
    });

    res.status(201).json({
      success: true,
      message: "Warehouse created successfully",
      warehouse,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Failed to create warehouse",
      error: error.message,
    });
  }
};

// Update warehouse
const updateWarehouse = async (req, res) => {
  try {
    const warehouse = await Warehouse.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Warehouse updated successfully",
      warehouse,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Failed to update warehouse",
      error: error.message,
    });
  }
};

// Delete warehouse
const deleteWarehouse = async (req, res) => {
  try {
    const warehouse = await Warehouse.findByIdAndDelete(req.params.id);

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: "Warehouse not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Warehouse deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete warehouse",
      error: error.message,
    });
  }
};

module.exports = {
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
};
