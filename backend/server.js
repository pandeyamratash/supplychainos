
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require("./routes/authRoutes");
const testRoutes = require("./routes/testRoutes");
const adminRoutes = require("./routes/adminRoutes");
const warehouseRoutes = require("./routes/warehouseRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const shipmentRoutes = require("./routes/shipmentRoutes");
const logisticsProviderRoutes = require("./routes/logisticsProviderRoutes");
const userRoutes = require("./routes/userRoutes");
const roleRoutes = require("./routes/roleRoutes");
const settingsRoutes = require("./routes/settingsRoutes");

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json());

// Route registration with validation
const registerRoute = (path, route) => {
  console.log(`Checking ${path}: ${typeof route}`);

  if (typeof route !== "function") {
    throw new Error(
      `Invalid route export for ${path}. Expected Express Router function, received ${typeof route}.`
    );
  }

  app.use(path, route);
};

// API Routes
registerRoute("/api/auth", authRoutes);
registerRoute("/api/test", testRoutes);
registerRoute("/api/admin", adminRoutes);
registerRoute("/api/warehouses", warehouseRoutes);
registerRoute("/api/inventory", inventoryRoutes);
registerRoute("/api/shipments", shipmentRoutes);
registerRoute("/api/logistics-providers", logisticsProviderRoutes);
registerRoute("/api/users", userRoutes);
registerRoute("/api/roles", roleRoutes);
registerRoute("/api/settings", settingsRoutes);

// Health Check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SupplyChainOS backend is running",
    timestamp: new Date(),
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// Start Server
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5001;

    app.listen(PORT, () => {
      console.log("-----------------------------------");
      console.log(`SupplyChainOS running on port ${PORT}`);
      console.log(`Frontend: ${process.env.CLIENT_URL || "http://localhost:5173"}`);
      console.log("-----------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
