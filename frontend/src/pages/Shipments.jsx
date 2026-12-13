
import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Truck,
  Clock,
  CheckCircle,
  AlertTriangle,
  MapPin,
  CalendarDays,
  IndianRupee,
  Eye,
  Boxes,
} from "lucide-react";
const initialForm = {
  shipmentNumber: "",
  warehouse: "",
  destination: {
    address: "",
    city: "",
    state: "",
    postalCode: "",
  },
  items: [{ inventory: "", quantity: 1 }],
  estimatedDelivery: "",
  shippingCost: 0,
};

const statuses = [
  "Pending",
  "Processing",
  "Dispatched",
  "In Transit",
  "Delivered",
  "Cancelled",
];

function Shipments() {
  const [shipments, setShipments] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [inventory, setInventory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [selectedShipment, setSelectedShipment] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState(initialForm);

  // Fetch shipments, warehouses and inventory
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [shipmentRes, warehouseRes, inventoryRes] =
        await Promise.all([
          API.get("/shipments"),
          API.get("/warehouses"),
          API.get("/inventory"),
        ]);

      setShipments(
        shipmentRes.data.shipments ||
        shipmentRes.data.data ||
        []
      );

      setWarehouses(
        warehouseRes.data.warehouses ||
        warehouseRes.data.data ||
        []
      );

      setInventory(
        inventoryRes.data.inventory ||
        inventoryRes.data.data ||
        []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load shipment information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Form field handling
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDestinationChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      destination: {
        ...prev.destination,
        [name]: value,
      },
    }));
  };

  const handleWarehouseChange = (e) => {
    setForm((prev) => ({
      ...prev,
      warehouse: e.target.value,
      items: [{ inventory: "", quantity: 1 }],
    }));
  };

  // Shipment item handling
  const handleItemChange = (index, field, value) => {
    setForm((prev) => {
      const updatedItems = [...prev.items];

      updatedItems[index] = {
        ...updatedItems[index],
        [field]: value,
      };

      return {
        ...prev,
        items: updatedItems,
      };
    });
  };

  const addItemRow = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { inventory: "", quantity: 1 },
      ],
    }));
  };

  const removeItemRow = (index) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // Reset form
  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  // Open create form
  const openCreateForm = () => {
    setForm({
      ...initialForm,
      items: [{ inventory: "", quantity: 1 }],
    });

    setEditingId(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // Create or update shipment details
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setSaving(true);

    try {
      if (editingId) {
        const payload = {
          destination: {
            address: form.destination.address.trim(),
            city: form.destination.city.trim(),
            state: form.destination.state.trim(),
            postalCode: form.destination.postalCode.trim(),
          },
          estimatedDelivery: form.estimatedDelivery || undefined,
          shippingCost: Number(form.shippingCost),
        };

        await API.put(`/shipments/${editingId}`, payload);

        setSuccess("Shipment details updated successfully.");
      } else {
        const payload = {
          shipmentNumber: form.shipmentNumber.trim(),
          warehouse: form.warehouse,
          destination: {
            address: form.destination.address.trim(),
            city: form.destination.city.trim(),
            state: form.destination.state.trim(),
            postalCode: form.destination.postalCode.trim(),
          },
          items: form.items.map((item) => ({
            inventory: item.inventory,
            quantity: Number(item.quantity),
          })),
          estimatedDelivery: form.estimatedDelivery || undefined,
          shippingCost: Number(form.shippingCost),
        };

        await API.post("/shipments", payload);

        setSuccess("Shipment created successfully. Inventory has been reserved.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Unable to save shipment."
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit shipment details
  const handleEdit = (shipment) => {
    if (
      shipment.status === "Cancelled" ||
      shipment.status === "Delivered"
    ) {
      setError("Cancelled or delivered shipments cannot be edited.");
      return;
    }

    setForm({
      shipmentNumber: shipment.shipmentNumber || "",
      warehouse:
        typeof shipment.warehouse === "object"
          ? shipment.warehouse?._id || ""
          : shipment.warehouse || "",
      destination: {
        address: shipment.destination?.address || "",
        city: shipment.destination?.city || "",
        state: shipment.destination?.state || "",
        postalCode: shipment.destination?.postalCode || "",
      },
      items: [{ inventory: "", quantity: 1 }],
      estimatedDelivery: shipment.estimatedDelivery
        ? new Date(shipment.estimatedDelivery)
            .toISOString()
            .slice(0, 10)
        : "",
      shippingCost: shipment.shippingCost ?? 0,
    });

    setEditingId(shipment._id);
    setShowForm(true);
    setShowDetails(false);
    setError("");
    setSuccess("");
  };

  // Update shipment status
  const handleStatusChange = async (id, status) => {
    const confirmed =
      status !== "Cancelled" ||
      window.confirm(
        "Cancel this shipment? Reserved inventory will be restored."
      );

    if (!confirmed) {
      await loadData();
      return;
    }

    try {
      setError("");
      setSuccess("");

      await API.patch(`/shipments/${id}/status`, { status });

      setSuccess(`Shipment status changed to ${status}.`);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update shipment status."
      );

      await loadData();
    }
  };

  // Delete a cancelled shipment
  const handleDelete = async (shipment) => {
    if (shipment.status !== "Cancelled") {
      setError("Only cancelled shipments can be deleted from this page.");
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete shipment ${shipment.shipmentNumber}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await API.delete(`/shipments/${shipment._id}`);

      setSuccess("Shipment deleted successfully.");
      setShowDetails(false);
      setSelectedShipment(null);

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete shipment."
      );
    }
  };

  // View shipment details
  const handleView = (shipment) => {
    setSelectedShipment(shipment);
    setShowDetails(true);
  };

  // Warehouse name
  const getWarehouseName = (warehouse) => {
    if (warehouse && typeof warehouse === "object") {
      return warehouse.name || "Unknown Warehouse";
    }

    return (
      warehouses.find((w) => w._id === warehouse)?.name ||
      "Unknown Warehouse"
    );
  };

  // Inventory available in selected warehouse
  const availableInventory = useMemo(() => {
    return inventory.filter((item) => {
      const warehouseId =
        typeof item.warehouse === "object"
          ? item.warehouse?._id
          : item.warehouse;

      return (
        warehouseId === form.warehouse &&
        Number(item.quantity) > 0
      );
    });
  }, [inventory, form.warehouse]);

  // Search and status filter
  const filteredShipments = shipments.filter((shipment) => {
    const searchText = [
      shipment.shipmentNumber,
      shipment.destination?.city,
      shipment.destination?.state,
      shipment.destination?.address,
      getWarehouseName(shipment.warehouse),
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ||
      shipment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Statistics
  const totalShipments = shipments.length;

  const pendingShipments = shipments.filter(
    (s) => s.status === "Pending"
  ).length;

  const inTransitShipments = shipments.filter(
    (s) =>
      s.status === "Dispatched" ||
      s.status === "In Transit"
  ).length;

  const deliveredShipments = shipments.filter(
    (s) => s.status === "Delivered"
  ).length;

  // Status class
  const getStatusClass = (status) => {
    return (status || "Pending")
      .toLowerCase()
      .replace(/\s+/g, "-");
  };

  const formatDate = (date) => {
    if (!date) return "Not scheduled";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="shipments-page">

      {/* Page Header */}
      <div className="shipments-header">
        <div>
          <div className="shipments-eyebrow">
            SUPPLY CHAIN OPERATIONS
          </div>

          <h1>Shipment Management</h1>

          <p>
            Manage deliveries, track shipment progress and coordinate
            outbound logistics.
          </p>
        </div>

        <button
          className="shipment-primary-btn"
          onClick={openCreateForm}
        >
          <Plus size={18} />
          Create Shipment
        </button>
      </div>

      {/* Statistics */}
      <div className="shipment-stats">

        <div className="shipment-stat-card">
          <div className="shipment-stat-icon purple">
            <Package size={22} />
          </div>
          <div>
            <span>Total Shipments</span>
            <h2>{totalShipments}</h2>
          </div>
        </div>

        <div className="shipment-stat-card">
          <div className="shipment-stat-icon orange">
            <Clock size={22} />
          </div>
          <div>
            <span>Pending</span>
            <h2>{pendingShipments}</h2>
          </div>
        </div>

        <div className="shipment-stat-card">
          <div className="shipment-stat-icon blue">
            <Truck size={22} />
          </div>
          <div>
            <span>In Transit</span>
            <h2>{inTransitShipments}</h2>
          </div>
        </div>

        <div className="shipment-stat-card">
          <div className="shipment-stat-icon green">
            <CheckCircle size={22} />
          </div>
          <div>
            <span>Delivered</span>
            <h2>{deliveredShipments}</h2>
          </div>
        </div>

      </div>

      {/* Notifications */}
      {error && (
        <div className="shipment-alert error">
          <AlertTriangle size={18} />
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="shipment-alert success">
          <CheckCircle size={18} />
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Create / Edit Form */}
      {showForm && (
        <div className="shipment-form-card">

          <div className="shipment-form-heading">
            <div>
              <span className="shipment-section-label">
                SHIPMENT DETAILS
              </span>
              <h2>
                {editingId ? "Edit Shipment" : "Create New Shipment"}
              </h2>
            </div>

            <button
              type="button"
              className="shipment-icon-btn"
              onClick={resetForm}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="shipment-form-section">
              <h3>Basic Information</h3>

              <div className="shipment-form-grid">

                {!editingId && (
                  <label>
                    Shipment Number *
                    <input
                      type="text"
                      name="shipmentNumber"
                      placeholder="Example: SHP-002"
                      value={form.shipmentNumber}
                      onChange={handleChange}
                      required
                    />
                  </label>
                )}

                {!editingId && (
                  <label>
                    Source Warehouse *
                    <select
                      name="warehouse"
                      value={form.warehouse}
                      onChange={handleWarehouseChange}
                      required
                    >
                      <option value="">Select warehouse</option>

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
                )}

                <label>
                  Estimated Delivery
                  <input
                    type="date"
                    name="estimatedDelivery"
                    value={form.estimatedDelivery}
                    onChange={handleChange}
                    min={new Date().toISOString().slice(0, 10)}
                  />
                </label>

                <label>
                  Shipping Cost (₹)
                  <input
                    type="number"
                    name="shippingCost"
                    min="0"
                    step="0.01"
                    value={form.shippingCost}
                    onChange={handleChange}
                  />
                </label>

              </div>
            </div>

            {!editingId && (
              <div className="shipment-form-section">
                <div className="shipment-section-heading">
                  <div>
                    <h3>Shipment Items</h3>
                    <p>Select products and quantities to reserve.</p>
                  </div>

                  <button
                    type="button"
                    className="shipment-add-item-btn"
                    onClick={addItemRow}
                    disabled={!form.warehouse}
                  >
                    <Plus size={16} />
                    Add Item
                  </button>
                </div>

                {form.items.map((item, index) => (
                  <div
                    className="shipment-item-row"
                    key={index}
                  >
                    <label>
                      Product *
                      <select
                        value={item.inventory}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "inventory",
                            e.target.value
                          )
                        }
                        required
                        disabled={!form.warehouse}
                      >
                        <option value="">
                          {form.warehouse
                            ? "Select product"
                            : "Select warehouse first"}
                        </option>

                        {availableInventory.map((product) => (
                          <option
                            key={product._id}
                            value={product._id}
                          >
                            {product.productName} — {product.sku}
                            {" "}({product.quantity} available)
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Quantity *
                      <input
                        type="number"
                        min="1"
                        max={
                          availableInventory.find(
                            (p) => p._id === item.inventory
                          )?.quantity || undefined
                        }
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "quantity",
                            e.target.value
                          )
                        }
                        required
                      />
                    </label>

                    <button
                      type="button"
                      className="shipment-remove-item"
                      onClick={() => removeItemRow(index)}
                      disabled={form.items.length === 1}
                      title="Remove item"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}

                {form.warehouse && availableInventory.length === 0 && (
                  <p className="shipment-inline-warning">
                    No available inventory found in this warehouse.
                  </p>
                )}
              </div>
            )}

            <div className="shipment-form-section">
              <h3>Delivery Destination</h3>

              <div className="shipment-form-grid">

                <label className="shipment-full-width">
                  Delivery Address *
                  <input
                    type="text"
                    name="address"
                    placeholder="Enter complete delivery address"
                    value={form.destination.address}
                    onChange={handleDestinationChange}
                    required
                  />
                </label>

                <label>
                  City *
                  <input
                    type="text"
                    name="city"
                    placeholder="Enter city"
                    value={form.destination.city}
                    onChange={handleDestinationChange}
                    required
                  />
                </label>

                <label>
                  State *
                  <input
                    type="text"
                    name="state"
                    placeholder="Enter state"
                    value={form.destination.state}
                    onChange={handleDestinationChange}
                    required
                  />
                </label>

                <label>
                  Postal Code
                  <input
                    type="text"
                    name="postalCode"
                    placeholder="Enter postal code"
                    value={form.destination.postalCode}
                    onChange={handleDestinationChange}
                  />
                </label>

              </div>
            </div>

            <div className="shipment-form-actions">

              <button
                type="button"
                className="shipment-secondary-btn"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="shipment-primary-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Shipment"
                    : "Create Shipment"}
              </button>

            </div>

          </form>
        </div>
      )}

      {/* Shipment Table */}
      <div className="shipment-table-card">

        <div className="shipment-toolbar">
          <div>
            <h2>All Shipments</h2>
            <p>Monitor and manage your shipment orders.</p>
          </div>

          <div className="shipment-toolbar-actions">

            <div className="shipment-search">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search shipments..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="shipment-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <button
              className="shipment-secondary-btn"
              onClick={loadData}
              disabled={loading}
              title="Refresh shipments"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

          </div>
        </div>

        {loading ? (
          <div className="shipment-empty">
            <RefreshCw size={24} className="shipment-loading-icon" />
            <p>Loading shipments...</p>
          </div>
        ) : filteredShipments.length === 0 ? (
          <div className="shipment-empty">
            <Package size={36} />
            <h3>No shipments found</h3>
            <p>
              {search || statusFilter !== "All"
                ? "Try changing your search or status filter."
                : "Create your first shipment to get started."}
            </p>
          </div>
        ) : (
          <div className="shipment-table-wrapper">
            <table className="shipment-table">

              <thead>
                <tr>
                  <th>Shipment</th>
                  <th>Destination</th>
                  <th>Warehouse</th>
                  <th>Items</th>
                  <th>Delivery Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredShipments.map((shipment) => (
                  <tr key={shipment._id}>

                    <td>
                      <div className="shipment-number-cell">
                        <div className="shipment-row-icon">
                          <Package size={18} />
                        </div>
                        <div>
                          <strong>{shipment.shipmentNumber}</strong>
                          <span>
                            {formatDate(shipment.createdAt)}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="shipment-destination-cell">
                        <MapPin size={15} />
                        <div>
                          <strong>
                            {shipment.destination?.city || "—"}
                          </strong>
                          <span>
                            {shipment.destination?.state || "—"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      {getWarehouseName(shipment.warehouse)}
                    </td>

                    <td>
                      <span className="shipment-item-count">
                        <Boxes size={15} />
                        {shipment.items?.length || 0} product(s)
                      </span>
                    </td>

                    <td>
                      {formatDate(shipment.estimatedDelivery)}
                    </td>

                    <td>
                      <span
                        className={`shipment-status ${getStatusClass(
                          shipment.status
                        )}`}
                      >
                        {shipment.status || "Pending"}
                      </span>
                    </td>

                    <td>
                      <div className="shipment-actions">

                        <button
                          type="button"
                          title="View shipment"
                          onClick={() => handleView(shipment)}
                        >
                          <Eye size={16} />
                        </button>

                        {shipment.status !== "Cancelled" &&
                          shipment.status !== "Delivered" && (
                            <>
                              <button
                                type="button"
                                title="Edit shipment"
                                onClick={() => handleEdit(shipment)}
                              >
                                <Pencil size={16} />
                              </button>

                              <select
                                className="shipment-status-select"
                                value={shipment.status}
                                onChange={(e) =>
                                  handleStatusChange(
                                    shipment._id,
                                    e.target.value
                                  )
                                }
                                title="Update status"
                              >
                                {statuses.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}

                        {shipment.status === "Cancelled" && (
                          <button
                            type="button"
                            className="shipment-delete-action"
                            title="Delete cancelled shipment"
                            onClick={() => handleDelete(shipment)}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

        <div className="shipment-table-footer">
          Showing {filteredShipments.length} of {shipments.length} shipments
        </div>

      </div>

      {/* Shipment Details Modal */}
      {showDetails && selectedShipment && (
        <div
          className="shipment-modal-overlay"
          onClick={() => setShowDetails(false)}
        >
          <div
            className="shipment-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shipment-modal-heading">
              <div>
                <span className="shipment-section-label">
                  SHIPMENT OVERVIEW
                </span>
                <h2>{selectedShipment.shipmentNumber}</h2>
              </div>

              <button
                className="shipment-icon-btn"
                onClick={() => setShowDetails(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="shipment-modal-status">
              <span
                className={`shipment-status ${getStatusClass(
                  selectedShipment.status
                )}`}
              >
                {selectedShipment.status}
              </span>

              <span>
                Created {formatDate(selectedShipment.createdAt)}
              </span>
            </div>

            <div className="shipment-detail-grid">

              <div className="shipment-detail-block">
                <span>Source Warehouse</span>
                <strong>
                  {getWarehouseName(selectedShipment.warehouse)}
                </strong>
              </div>

              <div className="shipment-detail-block">
                <span>Estimated Delivery</span>
                <strong>
                  {formatDate(selectedShipment.estimatedDelivery)}
                </strong>
              </div>

              <div className="shipment-detail-block">
                <span>Destination</span>
                <strong>
                  {selectedShipment.destination?.address},{" "}
                  {selectedShipment.destination?.city},{" "}
                  {selectedShipment.destination?.state}
                </strong>
              </div>

              <div className="shipment-detail-block">
                <span>Shipping Cost</span>
                <strong>
                  ₹{Number(
                    selectedShipment.shippingCost || 0
                  ).toLocaleString("en-IN")}
                </strong>
              </div>

            </div>

            <div className="shipment-modal-items">
              <h3>Shipment Items</h3>

              {selectedShipment.items?.map((item) => (
                <div
                  className="shipment-modal-item"
                  key={item._id}
                >
                  <div>
                    <strong>
                      {item.inventory?.productName || "Inventory item"}
                    </strong>
                    <span>
                      SKU: {item.inventory?.sku || "—"}
                    </span>
                  </div>

                  <strong>
                    {item.quantity} units
                  </strong>
                </div>
              ))}
            </div>

            <div className="shipment-modal-actions">
              {selectedShipment.status !== "Cancelled" &&
                selectedShipment.status !== "Delivered" && (
                  <button
                    className="shipment-secondary-btn"
                    onClick={() => handleEdit(selectedShipment)}
                  >
                    <Pencil size={16} />
                    Edit Details
                  </button>
                )}

              {selectedShipment.status === "Cancelled" && (
                <button
                  className="shipment-danger-btn"
                  onClick={() => handleDelete(selectedShipment)}
                >
                  <Trash2 size={16} />
                  Delete Shipment
                </button>
              )}

              <button
                className="shipment-primary-btn"
                onClick={() => setShowDetails(false)}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default Shipments;
