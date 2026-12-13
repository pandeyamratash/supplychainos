
const mongoose = require("mongoose");

const shipmentSchema = new mongoose.Schema(
  {
    shipmentNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true
    },

    destination: {
      address: {
        type: String,
        required: true
      },
      city: {
        type: String,
        required: true
      },
      state: {
        type: String,
        required: true
      },
      postalCode: String
    },

    items: [
      {
        inventory: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Inventory",
          required: true
        },
        quantity: {
          type: Number,
          required: true,
          min: 1
        }
      }
    ],

    assignedProvider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LogisticsProvider"
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Processing",
        "Dispatched",
        "In Transit",
        "Delivered",
        "Cancelled"
      ],
      default: "Pending"
    },

    estimatedDelivery: {
      type: Date
    },

    actualDelivery: {
      type: Date
    },

    shippingCost: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Shipment", shipmentSchema);