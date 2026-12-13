
import { useEffect, useState } from "react";
import API from "../services/api";
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Boxes,
  AlertTriangle,
} from "lucide-react";

function Inventory() {
  const initialForm = {
    productName: "",
    sku: "",
    description: "",
    category: "",
    quantity: "",
    unitPrice: "",
    warehouse: "",
    reorderLevel: 10,
    unit: "units",
  };

  const [inventory, setInventory] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState(initialForm);

  // Fetch inventory and warehouses
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [inventoryRes, warehouseRes] = await Promise.all([
        API.get("/inventory"),
        API.get("/warehouses"),
      ]);

      const inventoryData =
        inventoryRes.data.inventory ||
        inventoryRes.data.data ||
        [];

      const warehouseData =
        warehouseRes.data.warehouses ||
        warehouseRes.data.data ||
        [];

      setInventory(inventoryData);
      setWarehouses(warehouseData);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load inventory. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Form handling
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  // Create or update inventory
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const payload = {
        productName: form.productName.trim(),
        sku: form.sku.trim().toUpperCase(),
        description: form.description.trim(),
        category: form.category.trim(),
        warehouse: form.warehouse,
        quantity: Number(form.quantity),
        unitPrice: Number(form.unitPrice),
        reorderLevel: Number(form.reorderLevel),
        unit: form.unit.trim() || "units",
      };

      if (editingId) {
        await API.put(`/inventory/${editingId}`, payload);
        setSuccess("Inventory item updated successfully.");
      } else {
        await API.post("/inventory", payload);
        setSuccess("Inventory item created successfully.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Unable to save inventory item."
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit inventory
  const handleEdit = (item) => {
    setForm({
      productName: item.productName || "",
      sku: item.sku || "",
      description: item.description || "",
      category: item.category || "",
      quantity: item.quantity ?? "",
      unitPrice: item.unitPrice ?? "",
      warehouse:
        typeof item.warehouse === "object"
          ? item.warehouse?._id || ""
          : item.warehouse || "",
      reorderLevel: item.reorderLevel ?? 10,
      unit: item.unit || "units",
    });

    setEditingId(item._id);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Delete inventory
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this inventory item?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await API.delete(`/inventory/${id}`);

      setSuccess("Inventory item deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete inventory item."
      );
    }
  };

  // Search
  const filteredInventory = inventory.filter((item) =>
    `${item.productName} ${item.sku} ${item.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Statistics
  const totalUnits = inventory.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  const lowStockItems = inventory.filter(
    (item) => item.status === "Low Stock"
  ).length;

  const outOfStockItems = inventory.filter(
    (item) => item.status === "Out of Stock"
  ).length;

  const getWarehouseName = (warehouse) => {
    if (warehouse && typeof warehouse === "object") {
      return warehouse.name || "Unknown Warehouse";
    }

    return (
      warehouses.find((w) => w._id === warehouse)?.name ||
      "Unknown Warehouse"
    );
  };

  return (
    <div className="inventory-page">

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1>Inventory Management</h1>
          <p>
            Track products, stock levels and warehouse inventory.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setForm({ ...initialForm });
            setEditingId(null);
            setShowForm(true);
            setError("");
            setSuccess("");
          }}
        >
          <Plus size={18} />
          Add Inventory
        </button>
      </div>

      {/* Statistics */}
      <div className="inventory-stats">

        <div className="inventory-stat-card">
          <Package size={24} />
          <div>
            <span>Total Products</span>
            <h2>{inventory.length}</h2>
          </div>
        </div>

        <div className="inventory-stat-card">
          <Boxes size={24} />
          <div>
            <span>Total Units in Stock</span>
            <h2>{totalUnits.toLocaleString()}</h2>
          </div>
        </div>

        <div className="inventory-stat-card">
          <AlertTriangle size={24} />
          <div>
            <span>Low Stock Items</span>
            <h2>{lowStockItems}</h2>
          </div>
        </div>

        <div className="inventory-stat-card">
          <Package size={24} />
          <div>
            <span>Out of Stock</span>
            <h2>{outOfStockItems}</h2>
          </div>
        </div>

      </div>

      {/* Notifications */}
      {error && (
        <div className="inventory-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="inventory-alert success">
          {success}
        </div>
      )}

      {/* Add / Edit Form */}
      {showForm && (
        <div className="inventory-form-card">

          <div className="inventory-form-heading">
            <h2>
              {editingId ? "Edit Inventory Item" : "Add New Inventory Item"}
            </h2>

            <button type="button" onClick={resetForm}>
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="inventory-form-grid">

              <label>
                Product Name *
                <input
                  type="text"
                  name="productName"
                  placeholder="Enter product name"
                  value={form.productName}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                SKU *
                <input
                  type="text"
                  name="sku"
                  placeholder="Example: LAP-001"
                  value={form.sku}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Category *
                <input
                  type="text"
                  name="category"
                  placeholder="Example: Electronics"
                  value={form.category}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Warehouse *
                <select
                  name="warehouse"
                  value={form.warehouse}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Warehouse</option>

                  {warehouses.map((warehouse) => (
                    <option
                      key={warehouse._id}
                      value={warehouse._id}
                    >
                      {warehouse.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Quantity *
                <input
                  type="number"
                  name="quantity"
                  min="0"
                  placeholder="Enter quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Unit Price *
                <input
                  type="number"
                  name="unitPrice"
                  min="0"
                  step="0.01"
                  placeholder="Enter unit price"
                  value={form.unitPrice}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Reorder Level
                <input
                  type="number"
                  name="reorderLevel"
                  min="0"
                  value={form.reorderLevel}
                  onChange={handleChange}
                />
              </label>

              <label>
                Unit
                <select
                  name="unit"
                  value={form.unit}
                  onChange={handleChange}
                >
                  <option value="units">Units</option>
                  <option value="pieces">Pieces</option>
                  <option value="kg">Kilograms</option>
                  <option value="litres">Litres</option>
                  <option value="boxes">Boxes</option>
                  <option value="packs">Packs</option>
                  <option value="cartons">Cartons</option>
                </select>
              </label>

              <label className="inventory-full-width">
                Description
                <textarea
                  name="description"
                  rows="3"
                  placeholder="Enter product description"
                  value={form.description}
                  onChange={handleChange}
                />
              </label>

            </div>

            <div className="inventory-form-actions">

              <button
                type="button"
                className="secondary-btn"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Inventory"
                    : "Save Inventory"}
              </button>

            </div>

          </form>
        </div>
      )}

      {/* Inventory Table */}
      <div className="inventory-table-card">

        <div className="inventory-toolbar">

          <h2>All Inventory</h2>

          <div className="inventory-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search products, SKU or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            className="secondary-btn"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {loading ? (
          <p className="inventory-empty">
            Loading inventory...
          </p>
        ) : filteredInventory.length === 0 ? (
          <p className="inventory-empty">
            {search
              ? "No matching inventory items found."
              : "No inventory items available. Add your first product."}
          </p>
        ) : (

          <div className="inventory-table-wrapper">

            <table className="inventory-table">

              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Warehouse</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredInventory.map((item) => (

                  <tr key={item._id}>

                    <td>
                      <strong>{item.productName}</strong>
                    </td>

                    <td>{item.sku}</td>

                    <td>{item.category}</td>

                    <td>
                      {getWarehouseName(item.warehouse)}
                    </td>

                    <td>
                      {item.quantity} {item.unit || "units"}
                    </td>

                    <td>
                      ₹{Number(item.unitPrice || 0).toLocaleString("en-IN")}
                    </td>

                    <td>
                      <span
                        className={`inventory-status ${
                          item.status === "Available"
                            ? "available"
                            : item.status === "Low Stock"
                              ? "low-stock"
                              : "out-of-stock"
                        }`}
                      >
                        {item.status || "Available"}
                      </span>
                    </td>

                    <td>
                      <div className="inventory-actions">

                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          title="Edit Inventory"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className="delete-action"
                          onClick={() => handleDelete(item._id)}
                          title="Delete Inventory"
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>
        )}

      </div>

    </div>
  );
}

export default Inventory;
