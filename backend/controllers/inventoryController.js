
const mongoose = require("mongoose");
const Inventory = require("../models/Inventory");
const Warehouse = require("../models/Warehouse");

// Recalculate warehouse occupancy
const updateWarehouseOccupancy = async (warehouseId) => {
  try {
    const id = String(warehouseId);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error("Invalid warehouse ID: " + id);
    }

    // Explicitly convert ID to MongoDB ObjectId
    const objectId = new mongoose.Types.ObjectId(id);

    const result = await Inventory.aggregate([
      {
        $match: {
          warehouse: objectId
        }
      },
      {
        $group: {
          _id: null,
          totalQuantity: {
            $sum: "$quantity"
          }
        }
      }
    ]);

    const totalOccupancy =
      result.length > 0 ? result[0].totalQuantity : 0;

    const warehouse = await Warehouse.findByIdAndUpdate(
      objectId,
      {
        $set: {
          currentOccupancy: totalOccupancy
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!warehouse) {
      throw new Error("Warehouse not found: " + id);
    }

    console.log("WAREHOUSE OCCUPANCY UPDATED:", {
      warehouse: warehouse.name,
      occupancy: totalOccupancy,
      capacity: warehouse.capacity,
      percentage:
        warehouse.capacity > 0
          ? ((totalOccupancy / warehouse.capacity) * 100).toFixed(2) + "%"
          : "0%"
    });

    return warehouse;

  } catch (error) {
    console.error("OCCUPANCY UPDATE ERROR:", error);
    throw error;
  }
};

// GET all inventory items
const getInventory = async (req, res) => {
  try {
    const inventory = await Inventory.find()
      .populate("warehouse", "name warehouseCode")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: inventory.length,
      inventory
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch inventory",
      error: error.message
    });
  }
};

// GET inventory item by ID
const getInventoryById = async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id)
      .populate("warehouse", "name warehouseCode");

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Inventory item not found"
      });
    }

    res.status(200).json({
      success: true,
      inventory: item
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch inventory item",
      error: error.message
    });
  }
};

// CREATE inventory item
const createInventory = async (req, res) => {
  try {
    const {
      productName,
      sku,
      description,
      category,
      warehouse,
      quantity,
      reorderLevel,
      unitPrice,
      unit
    } = req.body;

    if (
      !productName?.trim() ||
      !sku?.trim() ||
      !category?.trim() ||
      !warehouse ||
      quantity === undefined ||
      unitPrice === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required inventory fields"
      });
    }

    const normalizedSKU = sku.trim().toUpperCase();

    const existingItem = await Inventory.findOne({
      sku: normalizedSKU
    });

    if (existingItem) {
      return res.status(409).json({
        success: false,
        message: "An inventory item with this SKU already exists"
      });
    }

    const warehouseExists = await Warehouse.findById(warehouse);

    if (!warehouseExists) {
      return res.status(404).json({
        success: false,
        message: "Selected warehouse not found"
      });
    }

    const item = await Inventory.create({
      productName: productName.trim(),
      sku: normalizedSKU,
      description,
      category: category.trim(),
      warehouse,
      quantity,
      reorderLevel: reorderLevel ?? 10,
      unitPrice,
      unit: unit || "units"
    });

    const updatedWarehouse = await updateWarehouseOccupancy(
      item.warehouse
    );

    const populatedItem = await Inventory.findById(item._id)
      .populate("warehouse", "name warehouseCode");

    res.status(201).json({
      success: true,
      message: "Inventory item created successfully",
      inventory: populatedItem,
      warehouseOccupancy: updatedWarehouse.currentOccupancy
    });

  } catch (error) {
    console.error("CREATE INVENTORY ERROR:", error);

    res.status(400).json({
      success: false,
      message: "Failed to create inventory item",
      error: error.message
    });
  }
};

// UPDATE inventory item
const updateInventory = async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Inventory item not found"
      });
    }

    const oldWarehouseId = item.warehouse.toString();
    const updates = { ...req.body };

    if (updates.sku) {
      updates.sku = updates.sku.trim().toUpperCase();

      const duplicateSKU = await Inventory.findOne({
        sku: updates.sku,
        _id: { $ne: item._id }
      });

      if (duplicateSKU) {
        return res.status(409).json({
          success: false,
          message: "Another inventory item already uses this SKU"
        });
      }
    }

    if (updates.warehouse) {
      const warehouseExists = await Warehouse.findById(
        updates.warehouse
      );

      if (!warehouseExists) {
        return res.status(404).json({
          success: false,
          message: "Selected warehouse not found"
        });
      }
    }

    item.set(updates);
    await item.save();

    const newWarehouseId = item.warehouse.toString();

    // Recalculate previous warehouse if item was moved
    if (oldWarehouseId !== newWarehouseId) {
      await updateWarehouseOccupancy(oldWarehouseId);
    }

    // Recalculate current warehouse
    const updatedWarehouse = await updateWarehouseOccupancy(
      newWarehouseId
    );

    const updatedItem = await Inventory.findById(item._id)
      .populate("warehouse", "name warehouseCode");

    res.status(200).json({
      success: true,
      message: "Inventory item updated successfully",
      inventory: updatedItem,
      warehouseOccupancy: updatedWarehouse.currentOccupancy
    });

  } catch (error) {
    console.error("UPDATE INVENTORY ERROR:", error);

    res.status(400).json({
      success: false,
      message: "Failed to update inventory item",
      error: error.message
    });
  }
};

// DELETE inventory item
const deleteInventory = async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Inventory item not found"
      });
    }

    const warehouseId = item.warehouse.toString();

    await Inventory.findByIdAndDelete(item._id);

    const updatedWarehouse = await updateWarehouseOccupancy(
      warehouseId
    );

    res.status(200).json({
      success: true,
      message: "Inventory item deleted successfully",
      warehouseOccupancy: updatedWarehouse.currentOccupancy
    });

  } catch (error) {
    console.error("DELETE INVENTORY ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete inventory item",
      error: error.message
    });
  }
};

module.exports = {
  getInventory,
  getInventoryById,
  createInventory,
  updateInventory,
  deleteInventory
};
