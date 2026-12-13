
import { useEffect, useState } from "react";
import API from "../services/api";
import {
  Users,
  ShieldCheck,
  Warehouse,
  Package,
  Truck,
  Boxes,
  UserCheck,
  TrendingUp,
  RefreshCw,
  Activity,
  Building2,
  ArrowUpRight,
} from "lucide-react";

const AdminDashboard = () => {
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setError("");
      const response = await API.get("/admin/dashboard");
      setStatistics(response.data.statistics);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const cards = statistics
    ? [
        {
          title: "Total Users",
          value: statistics.totalUsers,
          icon: Users,
          color: "blue",
          description: "Registered platform users",
        },
        {
          title: "Active Users",
          value: statistics.activeUsers,
          icon: UserCheck,
          color: "green",
          description: "Currently active accounts",
        },
        {
          title: "Inactive Users",
          value: statistics.inactiveUsers,
          icon: ShieldCheck,
          color: "orange",
          description: "Deactivated accounts",
        },
        {
          title: "Total Roles",
          value: statistics.totalRoles,
          icon: ShieldCheck,
          color: "purple",
          description: "Configured access roles",
        },
        {
          title: "Warehouses",
          value: statistics.totalWarehouses,
          icon: Warehouse,
          color: "cyan",
          description: "Registered facilities",
        },
        {
          title: "Inventory Items",
          value: statistics.totalInventoryItems,
          icon: Boxes,
          color: "indigo",
          description: "Tracked inventory records",
        },
        {
          title: "Shipments",
          value: statistics.totalShipments,
          icon: Package,
          color: "pink",
          description: "Total shipment records",
        },
        {
          title: "Logistics Providers",
          value: statistics.totalProviders,
          icon: Truck,
          color: "teal",
          description: "Registered service providers",
        },
      ]
    : [];

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <p>{error}</p>
        <button className="btn btn-primary" onClick={fetchDashboard}>
          <RefreshCw size={16} /> Try Again
        </button>
      </div>
    );
  }

  const activePercentage =
    statistics.totalUsers > 0
      ? Math.round((statistics.activeUsers / statistics.totalUsers) * 100)
      : 0;

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <div className="dashboard-eyebrow">
            <Activity size={14} /> OVERVIEW
          </div>
          <h2>Business Overview</h2>
          <p>Monitor your supply chain operations from one place.</p>
        </div>

        <button className="btn btn-secondary refresh-button" onClick={fetchDashboard}>
          <RefreshCw size={15} />
          Refresh Data
        </button>
      </div>

      <div className="dashboard-welcome">
        <div>
          <span className="welcome-label">SUPPLYCHAINOS CONTROL CENTER</span>
          <h2>Welcome to your command center.</h2>
          <p>
            Get a clear overview of users, warehouses, inventory and logistics
            operations.
          </p>
        </div>
        <div className="welcome-icon">
          <Building2 size={48} />
        </div>
      </div>

      <div className="dashboard-section-heading">
        <div>
          <h3>Platform Statistics</h3>
          <p>Key metrics across your platform</p>
        </div>
        <span className="live-indicator">
          <span></span> Live data
        </span>
      </div>

      <div className="dashboard-stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="dashboard-stat-card" key={card.title}>
              <div className="stat-card-top">
                <div className={`stat-icon stat-${card.color}`}>
                  <Icon size={21} />
                </div>
                <ArrowUpRight size={17} className="stat-arrow" />
              </div>

              <div className="stat-value">
                {Number(card.value ?? 0).toLocaleString("en-IN")}
              </div>

              <h4>{card.title}</h4>
              <p>{card.description}</p>
            </div>
          );
        })}
      </div>

      <div className="dashboard-bottom-grid">
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>User Account Overview</h3>
              <p>Active account distribution</p>
            </div>
            <Users size={20} />
          </div>

          <div className="user-overview-content">
            <div className="user-overview-number">
              <strong>{statistics.totalUsers}</strong>
              <span>Total registered users</span>
            </div>

            <div className="user-progress-track">
              <div
                className="user-progress-fill"
                style={{ width: `${activePercentage}%` }}
              ></div>
            </div>

            <div className="user-legend">
              <div>
                <span className="legend-dot active-dot"></span>
                <span>Active users</span>
                <strong>{statistics.activeUsers}</strong>
              </div>
              <div>
                <span className="legend-dot inactive-dot"></span>
                <span>Inactive users</span>
                <strong>{statistics.inactiveUsers}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-panel system-panel">
          <div className="panel-heading">
            <div>
              <h3>Platform Summary</h3>
              <p>Current system information</p>
            </div>
            <TrendingUp size={20} />
          </div>

          <div className="summary-row">
            <span>Access roles configured</span>
            <strong>{statistics.totalRoles}</strong>
          </div>
          <div className="summary-row">
            <span>Warehouse facilities</span>
            <strong>{statistics.totalWarehouses}</strong>
          </div>
          <div className="summary-row">
            <span>Inventory records</span>
            <strong>{statistics.totalInventoryItems}</strong>
          </div>
          <div className="summary-row">
            <span>Shipment records</span>
            <strong>{statistics.totalShipments}</strong>
          </div>
          <div className="summary-row">
            <span>Logistics partners</span>
            <strong>{statistics.totalProviders}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
