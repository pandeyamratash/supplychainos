
import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import {
  Warehouse,
  RefreshCw,
  Plus,
  X,
  Pencil,
  Save,
  Trash2,
  Search,
  MapPin,
  Package,
  CheckCircle2,
  AlertCircle,
  Building2,
} from "lucide-react";

function Warehouses() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const initialForm = {
    name: "",
    warehouseCode: "",
    address: "",
    city: "",
    state: "",
    country: "India",
    capacity: "",
  };

  const [formData, setFormData] = useState(initialForm);

  const fetchWarehouses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/warehouses");
      setWarehouses(response.data.warehouses || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load warehouses."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleEdit = (warehouse) => {
    setEditingId(warehouse._id);

    setFormData({
      name: warehouse.name || "",
      warehouseCode: warehouse.warehouseCode || "",
      address: warehouse.location?.address || "",
      city: warehouse.location?.city || "",
      state: warehouse.location?.state || "",
      country: warehouse.location?.country || "India",
      capacity: warehouse.capacity ?? "",
    });

    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    const warehouseData = {
      name: formData.name,
      warehouseCode: formData.warehouseCode,
      location: {
        address: formData.address,
        city: formData.city,
        state: formData.state,
        country: formData.country,
      },
      capacity: Number(formData.capacity),
    };

    try {
      if (editingId) {
        await API.put(`/warehouses/${editingId}`, warehouseData);
        setSuccess("Warehouse updated successfully!");
      } else {
        await API.post("/warehouses", warehouseData);
        setSuccess("Warehouse created successfully!");
      }

      setFormData(initialForm);
      setEditingId(null);
      setShowForm(false);

      await fetchWarehouses();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Operation failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(initialForm);
    setError("");
  };

  const handleDelete = async (warehouse) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${warehouse.name}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await API.delete(`/warehouses/${warehouse._id}`);

      setSuccess("Warehouse deleted successfully!");

      if (editingId === warehouse._id) {
        handleCloseForm();
      }

      await fetchWarehouses();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to delete warehouse."
      );
    }
  };

  const filteredWarehouses = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return warehouses;

    return warehouses.filter((warehouse) => {
      const searchableText = [
        warehouse.name,
        warehouse.warehouseCode,
        warehouse.location?.city,
        warehouse.location?.state,
        warehouse.location?.country,
        warehouse.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(term);
    });
  }, [warehouses, searchTerm]);

  const activeCount = warehouses.filter(
    (warehouse) => warehouse.status === "Active"
  ).length;

  const maintenanceCount = warehouses.filter(
    (warehouse) => warehouse.status === "Under Maintenance"
  ).length;

  const totalCapacity = warehouses.reduce(
    (total, warehouse) => total + Number(warehouse.capacity || 0),
    0
  );

  const totalOccupancy = warehouses.reduce(
    (total, warehouse) =>
      total + Number(warehouse.currentOccupancy || 0),
    0
  );

  const occupancyPercentage =
    totalCapacity > 0
      ? Math.min(Math.round((totalOccupancy / totalCapacity) * 100), 100)
      : 0;

  const getStatusClass = (status) => {
    if (status === "Active") return "warehouse-status-active";
    if (status === "Under Maintenance") return "warehouse-status-maintenance";
    return "warehouse-status-inactive";
  };

  return (
    <div className="warehouse-page">

      {/* Page heading */}
      <div className="warehouse-page-heading">
        <div>
          <div className="warehouse-eyebrow">
            <Building2 size={14} /> FACILITY MANAGEMENT
          </div>
          <h2>Warehouse Management</h2>
          <p>Manage facilities, monitor capacity and oversee warehouse operations.</p>
        </div>

        <div className="warehouse-header-actions">
          <button
            className="btn btn-secondary warehouse-refresh-button"
            onClick={fetchWarehouses}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? "refresh-spinning" : ""} />
            Refresh
          </button>

          <button
            className="btn btn-primary warehouse-add-button"
            onClick={() => {
              if (showForm) {
                handleCloseForm();
              } else {
                setFormData(initialForm);
                setEditingId(null);
                setError("");
                setSuccess("");
                setShowForm(true);
              }
            }}
          >
            {showForm ? <X size={17} /> : <Plus size={17} />}
            {showForm ? "Close Form" : "Add Warehouse"}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {success && (
        <div className="warehouse-alert warehouse-alert-success">
          <CheckCircle2 size={18} />
          <span>{success}</span>
          <button onClick={() => setSuccess("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="warehouse-alert warehouse-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Warehouse form */}
      {showForm && (
        <div className="warehouse-form-card">
          <div className="warehouse-form-heading">
            <div className="warehouse-form-title">
              <div className="warehouse-form-icon">
                <Warehouse size={20} />
              </div>
              <div>
                <h3>{editingId ? "Edit Warehouse" : "Add New Warehouse"}</h3>
                <p>
                  {editingId
                    ? "Update the warehouse information below."
                    : "Enter the details to register a new warehouse."}
                </p>
              </div>
            </div>

            <button
              className="warehouse-close-button"
              onClick={handleCloseForm}
              type="button"
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="warehouse-form-section">
              <h4>Basic Information</h4>

              <div className="warehouse-form-grid">
                <div className="warehouse-field">
                  <label>Warehouse Name *</label>
                  <input
                    name="name"
                    placeholder="e.g. Central Distribution Center"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="warehouse-field">
                  <label>Warehouse Code *</label>
                  <input
                    name="warehouseCode"
                    placeholder="e.g. WH-001"
                    value={formData.warehouseCode}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="warehouse-field warehouse-field-full">
                  <label>Full Address *</label>
                  <input
                    name="address"
                    placeholder="Enter street address"
                    value={formData.address}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="warehouse-field">
                  <label>City *</label>
                  <input
                    name="city"
                    placeholder="Enter city"
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="warehouse-field">
                  <label>State *</label>
                  <input
                    name="state"
                    placeholder="Enter state"
                    value={formData.state}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="warehouse-field">
                  <label>Country *</label>
                  <input
                    name="country"
                    placeholder="Enter country"
                    value={formData.country}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="warehouse-field">
                  <label>Maximum Capacity *</label>
                  <input
                    name="capacity"
                    type="number"
                    min="1"
                    placeholder="Enter storage capacity"
                    value={formData.capacity}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="warehouse-form-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCloseForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                <Save size={16} />
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Warehouse"
                    : "Create Warehouse"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Statistics */}
      <div className="warehouse-stats-grid">
        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon stat-blue">
            <Warehouse size={22} />
          </div>
          <div>
            <span>Total Warehouses</span>
            <strong>{warehouses.length}</strong>
            <small>Registered facilities</small>
          </div>
        </div>

        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon stat-green">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span>Active Warehouses</span>
            <strong>{activeCount}</strong>
            <small>Currently operational</small>
          </div>
        </div>

        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon stat-orange">
            <AlertCircle size={22} />
          </div>
          <div>
            <span>Under Maintenance</span>
            <strong>{maintenanceCount}</strong>
            <small>Facilities requiring attention</small>
          </div>
        </div>

        <div className="warehouse-stat-card">
          <div className="warehouse-stat-icon stat-purple">
            <Package size={22} />
          </div>
          <div>
            <span>Capacity Utilization</span>
            <strong>{occupancyPercentage}%</strong>
            <small>
              {totalOccupancy.toLocaleString("en-IN")} /{" "}
              {totalCapacity.toLocaleString("en-IN")} units
            </small>
          </div>
        </div>
      </div>

      {/* Warehouse directory */}
      <div className="warehouse-directory">
        <div className="warehouse-directory-heading">
          <div>
            <h3>Warehouse Directory</h3>
            <p>View and manage your registered facilities.</p>
          </div>

          <div className="warehouse-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search warehouses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="warehouse-loading">
            <div className="loading-spinner"></div>
            <p>Loading warehouses...</p>
          </div>
        ) : (
          <div className="warehouse-table-container">
            <table className="warehouse-table">
              <thead>
                <tr>
                  <th>Warehouse</th>
                  <th>Location</th>
                  <th>Capacity</th>
                  <th>Occupancy</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredWarehouses.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className="warehouse-empty">
                        <Warehouse size={34} />
                        <h4>
                          {searchTerm
                            ? "No matching warehouses"
                            : "No warehouses found"}
                        </h4>
                        <p>
                          {searchTerm
                            ? "Try a different search term."
                            : "Add your first warehouse to get started."}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredWarehouses.map((warehouse) => {
                    const capacity = Number(warehouse.capacity || 0);
                    const occupancy = Number(
                      warehouse.currentOccupancy || 0
                    );

                    const percentage =
                      capacity > 0
                        ? Math.min(Math.round((occupancy / capacity) * 100), 100)
                        : 0;

                    return (
                      <tr key={warehouse._id}>
                        <td>
                          <div className="warehouse-name-cell">
                            <div className="warehouse-row-icon">
                              <Warehouse size={18} />
                            </div>
                            <div>
                              <strong>{warehouse.name}</strong>
                              <span>{warehouse.warehouseCode}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="warehouse-location-cell">
                            <MapPin size={15} />
                            <div>
                              <strong>
                                {warehouse.location?.city || "—"}
                              </strong>
                              <span>
                                {warehouse.location?.state || "—"},{" "}
                                {warehouse.location?.country || "—"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <strong className="warehouse-table-number">
                            {capacity.toLocaleString("en-IN")}
                          </strong>
                        </td>

                        <td>
                          <div className="warehouse-occupancy">
                            <div className="warehouse-occupancy-label">
                              <strong>
                                {occupancy.toLocaleString("en-IN")}
                              </strong>
                              <span>{percentage}%</span>
                            </div>
                            <div className="warehouse-occupancy-track">
                              <div
                                className="warehouse-occupancy-fill"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`warehouse-status ${getStatusClass(
                              warehouse.status
                            )}`}
                          >
                            <span></span>
                            {warehouse.status || "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className="warehouse-actions">
                            <button
                              className="warehouse-edit-action"
                              onClick={() => handleEdit(warehouse)}
                              title="Edit warehouse"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              className="warehouse-delete-action"
                              onClick={() => handleDelete(warehouse)}
                              title="Delete warehouse"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="warehouse-table-footer">
          Showing {filteredWarehouses.length} of {warehouses.length} warehouses
        </div>
      </div>
    </div>
  );
}

export default Warehouses;
