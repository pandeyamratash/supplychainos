
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Role = require("./models/Role");

const roles = [
  {
    name: "Admin",
    description: "Full system administration access",
    permissions: ["all"]
  },
  {
    name: "COO",
    description: "View overall supply chain operations and performance",
    permissions: ["dashboard:read", "reports:read"]
  },
  {
    name: "Warehouse Manager",
    description: "Manage warehouse operations",
    permissions: ["warehouse:read", "warehouse:manage"]
  },
  {
    name: "Logistics Manager",
    description: "Manage shipments and delivery operations",
    permissions: ["shipments:read", "shipments:manage"]
  },
  {
    name: "Inventory Manager",
    description: "Manage products and inventory",
    permissions: ["inventory:read", "inventory:manage"]
  },
  {
    name: "3PL Manager",
    description: "Manage third-party logistics providers",
    permissions: ["3pl:read", "3pl:manage"]
  },
  {
  name: "Employee",
  description: "Standard employee access",
  permissions: ["profile:read", "profile:update"]
}
];

const seedRoles = async () => {
  try {
    await connectDB();

    for (const role of roles) {
      await Role.updateOne(
        { name: role.name },
        { $setOnInsert: role },
        { upsert: true }
      );
    }

    console.log("Default roles inserted successfully!");

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error("Role seeding failed:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedRoles();
