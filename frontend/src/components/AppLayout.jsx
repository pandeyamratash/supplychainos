
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Warehouse,
  Package,
  Truck,
  Users,
  Settings,
  LogOut,
  Bell,
  Menu,
  Boxes,
} from "lucide-react";
import { useState } from "react";

function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const userName = user?.name || "User";
  const userRole = user?.role || "Employee";
  const avatarLetter = userName.charAt(0).toUpperCase();

  const pageTitles = {
    "/dashboard": "Dashboard",
    "/warehouses": "Warehouse Management",
    "/inventory": "Inventory Management",
    "/shipments": "Shipment Management",
    "/logistics-providers": "Logistics Provider Management",
    "/users": "Users & Roles",
    "/settings": "Settings",
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  const allNavItems = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      roles: ["Admin", "COO", "Warehouse Manager", "Inventory Manager",
        "Logistics Manager", "3PL Manager", "Employee"],
    },
    {
      label: "Warehouses",
      path: "/warehouses",
      icon: Warehouse,
      roles: ["Admin", "COO", "Warehouse Manager", "Employee"],
    },
    {
      label: "Inventory",
      path: "/inventory",
      icon: Package,
      roles: ["Admin", "COO", "Warehouse Manager", "Inventory Manager", "Employee"],
    },
    {
      label: "Shipments",
      path: "/shipments",
      icon: Truck,
      roles: ["Admin", "COO", "Logistics Manager", "Employee"],
    },
    {
      label: "Logistics Providers",
      path: "/logistics-providers",
      icon: Truck,
      roles: ["Admin", "COO", "Logistics Manager", "3PL Manager"],
    },
    {
      label: "Users & Roles",
      path: "/users",
      icon: Users,
      roles: ["Admin"],
    },
    {
      label: "Settings",
      path: "/settings",
      icon: Settings,
      roles: ["Admin"],
    },
  ];

  const navItems = allNavItems.filter((item) =>
    item.roles.includes(userRole)
  );

  const currentTitle = pageTitles[location.pathname] || "SupplyChainOS";

  return (
    <div className="app-layout">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Boxes size={23} />
          </div>
          <div>
            <h2>SupplyChainOS</h2>
            <span>Management Platform</span>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">{avatarLetter}</div>
            <div className="user-details">
              <strong>{userName}</strong>
              <span>{userRole}</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation"
            >
              <Menu size={21} />
            </button>

            <div className="topbar-heading">
              <h1>{currentTitle}</h1>
              <p>Manage and monitor your supply chain operations</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              className="notification-button"
              aria-label="Notifications"
              type="button"
            >
              <Bell size={19} />
              <span className="notification-dot"></span>
            </button>

            <div className="topbar-avatar">{avatarLetter}</div>
          </div>
        </header>

        <main className="main-content">
          <Outlet />
        </main>
      </div>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}

export default AppLayout;
