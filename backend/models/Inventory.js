
const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: true,
      trim: true
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    description: {
      type: String,
      trim: true
    },

    category: {
      type: String,
      required: true
    },

    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    reorderLevel: {
      type: Number,
      default: 10,
      min: 0
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },

    unit: {
      type: String,
      default: "units"
    },

    status: {
      type: String,
      enum: ["Available", "Low Stock", "Out of Stock"],
      default: "Available"
    }
  },
  {
    timestamps: true
  }
);

// Automatically determine inventory status before saving
inventorySchema.pre("save", function () {
  if (this.quantity === 0) {
    this.status = "Out of Stock";
  } else if (this.quantity <= this.reorderLevel) {
    this.status = "Low Stock";
  } else {
    this.status = "Available";
  }
});

module.exports = mongoose.model("Inventory", inventorySchema);
