
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import Warehouses from "./pages/Warehouses";
import Inventory from "./pages/Inventory";
import Shipments from "./pages/Shipments";
import LogisticsProviders from "./pages/LogisticsProviders";
import UsersRoles from "./pages/usersRoles";
import Settings from "./pages/Settings";

import AppLayout from "./components/AppLayout";
import "./App.css";

// Check whether the user is authenticated
function ProtectedRoute() {
  const token = localStorage.getItem("token");

  return token ? <Outlet /> : <Navigate to="/login" replace />;
}

// Check whether the logged-in user has the required role
function RoleRoute({ allowedRoles, children }) {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// Decide which dashboard to display
function DashboardRouter() {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "Admin") {
    return <AdminDashboard />;
  }

  // Temporary employee dashboard until we build its dedicated page
  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <h2>Welcome to SupplyChainOS</h2>
          <p>Your operational workspace is ready.</p>
        </div>
      </div>

      <div className="dashboard-welcome">
        <div>
          <span className="welcome-label">EMPLOYEE WORKSPACE</span>
          <h2>Hello, {user.name || "Employee"}!</h2>
          <p>
            Access the supply chain modules permitted for your role.
          </p>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route
              path="/dashboard"
              element={<DashboardRouter />}
            />

            <Route
              path="/warehouses"
              element={
                <RoleRoute allowedRoles={[
                  "Admin",
                  "COO",
                  "Warehouse Manager",
                  "Employee"
                ]}>
                  <Warehouses />
                </RoleRoute>
              }
            />

            <Route
              path="/inventory"
              element={
                <RoleRoute allowedRoles={[
                  "Admin",
                  "COO",
                  "Warehouse Manager",
                  "Inventory Manager",
                  "Employee"
                ]}>
                  <Inventory />
                </RoleRoute>
              }
            />

            <Route
              path="/shipments"
              element={
                <RoleRoute allowedRoles={[
                  "Admin",
                  "COO",
                  "Logistics Manager",
                  "Employee"
                ]}>
                  <Shipments />
                </RoleRoute>
              }
            />

            <Route
              path="/logistics-providers"
              element={
                <RoleRoute allowedRoles={[
                  "Admin",
                  "COO",
                  "Logistics Manager",
                  "3PL Manager"
                ]}>
                  <LogisticsProviders />
                </RoleRoute>
              }
            />

            <Route
              path="/users"
              element={
                <RoleRoute allowedRoles={["Admin"]}>
                  <UsersRoles />
                </RoleRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <RoleRoute allowedRoles={["Admin"]}>
                  <Settings />
                </RoleRoute>
              }
            />
          </Route>
        </Route>

        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
