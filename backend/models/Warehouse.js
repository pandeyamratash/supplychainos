
const mongoose = require("mongoose");

const warehouseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    warehouseCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    location: {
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
      country: {
        type: String,
        default: "India"
      },
      postalCode: {
        type: String
      }
    },

    capacity: {
      type: Number,
      required: true,
      min: 0
    },

    currentOccupancy: {
      type: Number,
      default: 0,
      min: 0
    },

    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    status: {
      type: String,
      enum: ["Active", "Inactive", "Under Maintenance"],
      default: "Active"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Warehouse", warehouseSchema);
