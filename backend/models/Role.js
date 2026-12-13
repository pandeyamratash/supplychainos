
const mongoose = require("mongoose");

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      enum: [
        "Admin",
        "COO",
        "Warehouse Manager",
        "Logistics Manager",
        "Inventory Manager",
        "3PL Manager",
        "Employee"
      ]
    },

    description: {
      type: String,
      trim: true
    },

    permissions: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Role", roleSchema);
