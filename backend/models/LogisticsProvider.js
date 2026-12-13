
const mongoose = require("mongoose");

const logisticsProviderSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true
    },

    providerCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    contactPerson: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    phone: {
      type: String,
      required: true
    },

    serviceAreas: {
      type: [String],
      default: []
    },

    services: {
      type: [String],
      enum: ["Road", "Rail", "Air", "Sea", "Last-Mile Delivery"],
      default: []
    },

    contractStart: {
      type: Date
    },

    contractEnd: {
      type: Date
    },

    contractValue: {
      type: Number,
      min: 0,
      default: 0
    },

    status: {
      type: String,
      enum: ["Active", "Inactive", "Under Review"],
      default: "Active"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "LogisticsProvider",
  logisticsProviderSchema
);
