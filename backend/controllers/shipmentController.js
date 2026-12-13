
const mongoose = require("mongoose");

const Shipment = require("../models/Shipment");
const Inventory = require("../models/Inventory");
const Warehouse = require("../models/Warehouse");
const LogisticsProvider = require("../models/LogisticsProvider");

// Refresh inventory status after quantity changes
const refreshInventoryStatus = async (inventoryId, session) => {
  const item = await Inventory.findById(inventoryId).session(session);

  if (!item) return;

  let status = "Available";

  if (item.quantity === 0) {
    status = "Out of Stock";
  } else if (item.quantity <= item.reorderLevel) {
    status = "Low Stock";
  }

  await Inventory.updateOne(
    { _id: inventoryId },
    { $set: { status } },
    { session }
  );
};

// Get all shipments
exports.getShipments = async (req, res) => {
  try {
    const shipments = await Shipment.find()
      .populate("warehouse", "name warehouseCode")
      .populate("items.inventory", "productName sku quantity")
      .populate("assignedProvider", "providerName companyName");

    res.status(200).json({
      success: true,
      count: shipments.length,
      shipments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get shipment by ID
exports.getShipmentById = async (req, res) => {
  try {
    const shipment = await Shipment.findById(req.params.id)
      .populate("warehouse", "name warehouseCode")
      .populate("items.inventory", "productName sku quantity")
      .populate("assignedProvider");

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found"
      });
    }

    res.status(200).json({
      success: true,
      shipment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Create shipment and reserve inventory
exports.createShipment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      shipmentNumber,
      warehouse,
      destination,
      items,
      assignedProvider,
      estimatedDelivery,
      shippingCost
    } = req.body;

    if (
      !shipmentNumber ||
      !warehouse ||
      !destination?.address ||
      !destination?.city ||
      !destination?.state ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide shipment number, warehouse, destination and items"
      });
    }

    await session.withTransaction(async () => {
      const existingShipment = await Shipment.findOne({
        shipmentNumber: shipmentNumber.trim()
      }).session(session);

      if (existingShipment) {
        throw new Error("Shipment number already exists");
      }

      const warehouseExists = await Warehouse.findById(warehouse).session(session);

      if (!warehouseExists) {
        throw new Error("Warehouse not found");
      }

      if (assignedProvider) {
        const providerExists = await LogisticsProvider.findById(
          assignedProvider
        ).session(session);

        if (!providerExists) {
          throw new Error("Logistics provider not found");
        }
      }

      // Validate and reserve stock
      for (const shipmentItem of items) {
        const { inventory, quantity } = shipmentItem;

        if (!mongoose.isValidObjectId(inventory) ||
            !Number.isInteger(quantity) ||
            quantity < 1) {
          throw new Error("Invalid inventory item or quantity");
        }

        const inventoryItem = await Inventory.findOne({
          _id: inventory,
          warehouse
        }).session(session);

        if (!inventoryItem) {
          throw new Error("Inventory item not found in the selected warehouse");
        }

        const updatedItem = await Inventory.findOneAndUpdate(
          {
            _id: inventory,
            warehouse,
            quantity: { $gte: quantity }
          },
          {
            $inc: { quantity: -quantity }
          },
          {
            new: true,
            session
          }
        );

        if (!updatedItem) {
          throw new Error(
            `Insufficient stock for ${inventoryItem.productName}`
          );
        }

        await refreshInventoryStatus(inventory, session);
      }

      const shipment = await Shipment.create(
        [{
          shipmentNumber: shipmentNumber.trim(),
          warehouse,
          destination,
          items,
          assignedProvider: assignedProvider || undefined,
          estimatedDelivery,
          shippingCost: shippingCost ?? 0,
          status: "Pending"
        }],
        { session }
      );

      req.createdShipmentId = shipment[0]._id;
    });

    const shipment = await Shipment.findById(req.createdShipmentId)
      .populate("warehouse", "name warehouseCode")
      .populate("items.inventory", "productName sku quantity")
      .populate("assignedProvider");

    res.status(201).json({
      success: true,
      message: "Shipment created and inventory reserved successfully",
      shipment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  } finally {
    await session.endSession();
  }
};

// Update shipment status
exports.updateShipmentStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Processing",
      "Dispatched",
      "In Transit",
      "Delivered",
      "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment status"
      });
    }

    await session.withTransaction(async () => {
      const shipment = await Shipment.findById(req.params.id).session(session);

      if (!shipment) {
        throw new Error("Shipment not found");
      }

      if (shipment.status === "Cancelled") {
        throw new Error("A cancelled shipment cannot be updated");
      }

      if (shipment.status === "Delivered") {
        throw new Error("A delivered shipment cannot be updated");
      }

      if (status === "Cancelled") {
        // Restore reserved inventory exactly once
        for (const item of shipment.items) {
          await Inventory.updateOne(
            { _id: item.inventory },
            { $inc: { quantity: item.quantity } },
            { session }
          );

          await refreshInventoryStatus(item.inventory, session);
        }
      }

      shipment.status = status;

      if (status === "Delivered") {
        shipment.actualDelivery = new Date();
      }

      await shipment.save({ session });
    });

    const updatedShipment = await Shipment.findById(req.params.id)
      .populate("warehouse", "name warehouseCode")
      .populate("items.inventory", "productName sku quantity")
      .populate("assignedProvider");

    res.status(200).json({
      success: true,
      message: "Shipment status updated successfully",
      shipment: updatedShipment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  } finally {
    await session.endSession();
  }
};

// Update shipment details (not inventory items or warehouse)
exports.updateShipment = async (req, res) => {
  try {
    const allowedFields = [
      "destination",
      "assignedProvider",
      "estimatedDelivery",
      "shippingCost"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid shipment fields provided for update"
      });
    }

    if (updates.assignedProvider) {
      const provider = await LogisticsProvider.findById(
        updates.assignedProvider
      );

      if (!provider) {
        return res.status(404).json({
          success: false,
          message: "Logistics provider not found"
        });
      }
    }

    const shipment = await Shipment.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate("warehouse", "name warehouseCode")
      .populate("items.inventory", "productName sku quantity")
      .populate("assignedProvider");

    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Shipment updated successfully",
      shipment
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Delete shipment and restore stock if it was not cancelled
exports.deleteShipment = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const shipment = await Shipment.findById(req.params.id).session(session);

      if (!shipment) {
        throw new Error("Shipment not found");
      }

      if (shipment.status !== "Cancelled") {
        for (const item of shipment.items) {
          await Inventory.updateOne(
            { _id: item.inventory },
            { $inc: { quantity: item.quantity } },
            { session }
          );

          await refreshInventoryStatus(item.inventory, session);
        }
      }

      await Shipment.deleteOne(
        { _id: shipment._id },
        { session }
      );
    });

    res.status(200).json({
      success: true,
      message: "Shipment deleted successfully"
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  } finally {
    await session.endSession();
  }
};
