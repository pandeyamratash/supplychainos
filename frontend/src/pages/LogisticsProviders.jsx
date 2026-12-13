
import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Truck,
  Building2,
  Users,
  CheckCircle,
  Clock,
  MapPin,
  Mail,
  Phone,
  Eye,
} from "lucide-react";

function LogisticsProviders() {
  const initialForm = {
    companyName: "",
    providerCode: "",
    contactPerson: "",
    email: "",
    phone: "",
    serviceAreas: [],
    services: [],
    contractStart: "",
    contractEnd: "",
    contractValue: 0,
    status: "Active",
  };

  const [providers, setProviders] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedProvider, setSelectedProvider] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [areaInput, setAreaInput] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const serviceOptions = [
    "Road",
    "Rail",
    "Air",
    "Sea",
    "Last-Mile Delivery",
  ];

  // LOAD PROVIDERS
  const loadProviders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/logistics-providers");

      setProviders(response.data.providers || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load logistics providers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProviders();
  }, []);

  // FORM INPUT HANDLING
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: name === "contractValue" ? value : value,
    }));
  };

  // SERVICE SELECTION
  const toggleService = (service) => {
    setForm((prev) => ({
      ...prev,
      services: prev.services.includes(service)
        ? prev.services.filter((item) => item !== service)
        : [...prev.services, service],
    }));
  };

  // SERVICE AREA
  const addArea = () => {
    const area = areaInput.trim();

    if (!area) return;

    if (
      form.serviceAreas.some(
        (item) => item.toLowerCase() === area.toLowerCase()
      )
    ) {
      setError("This service area already exists.");
      return;
    }

    setForm((prev) => ({
      ...prev,
      serviceAreas: [...prev.serviceAreas, area],
    }));

    setAreaInput("");
    setError("");
  };

  const removeArea = (area) => {
    setForm((prev) => ({
      ...prev,
      serviceAreas: prev.serviceAreas.filter(
        (item) => item !== area
      ),
    }));
  };

  // RESET FORM
  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setAreaInput("");
    setShowForm(false);
    setError("");
  };

  // OPEN CREATE FORM
  const openCreateForm = () => {
    resetForm();
    setSuccess("");
    setShowForm(true);
  };

  // OPEN EDIT FORM
  const handleEdit = (provider) => {
    setForm({
      companyName: provider.companyName || "",
      providerCode: provider.providerCode || "",
      contactPerson: provider.contactPerson || "",
      email: provider.email || "",
      phone: provider.phone || "",
      serviceAreas: provider.serviceAreas || [],
      services: provider.services || [],
      contractStart: provider.contractStart
        ? provider.contractStart.substring(0, 10)
        : "",
      contractEnd: provider.contractEnd
        ? provider.contractEnd.substring(0, 10)
        : "",
      contractValue: provider.contractValue || 0,
      status: provider.status || "Active",
    });

    setEditingId(provider._id);
    setShowDetails(false);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  // CREATE / UPDATE PROVIDER
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        contractValue: Number(form.contractValue) || 0,
        contractStart: form.contractStart || undefined,
        contractEnd: form.contractEnd || undefined,
      };

      if (editingId) {
        await API.put(
          `/logistics-providers/${editingId}`,
          payload
        );

        setSuccess("Logistics provider updated successfully.");
      } else {
        await API.post("/logistics-providers", payload);

        setSuccess("Logistics provider created successfully.");
      }

      resetForm();
      await loadProviders();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save logistics provider."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // UPDATE STATUS
  const handleStatusChange = async (provider, status) => {
    try {
      setError("");
      setSuccess("");

      await API.put(`/logistics-providers/${provider._id}`, {
        status,
      });

      setSuccess("Provider status updated successfully.");
      await loadProviders();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update provider status."
      );
    }
  };

  // DELETE PROVIDER
  const handleDelete = async (provider) => {
    const confirmed = window.confirm(
      `Delete ${provider.companyName}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await API.delete(
        `/logistics-providers/${provider._id}`
      );

      setShowDetails(false);
      setSelectedProvider(null);

      setSuccess("Logistics provider deleted successfully.");
      await loadProviders();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete logistics provider."
      );
    }
  };

  // FILTER PROVIDERS
  const filteredProviders = useMemo(() => {
    return providers.filter((provider) => {
      const query = search.toLowerCase();

      const matchesSearch =
        provider.companyName?.toLowerCase().includes(query) ||
        provider.providerCode?.toLowerCase().includes(query) ||
        provider.contactPerson?.toLowerCase().includes(query) ||
        provider.email?.toLowerCase().includes(query) ||
        provider.serviceAreas?.some((area) =>
          area.toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "All" ||
        provider.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [providers, search, statusFilter]);

  // STATISTICS
  const activeCount = providers.filter(
    (provider) => provider.status === "Active"
  ).length;

  const inactiveCount = providers.filter(
    (provider) => provider.status === "Inactive"
  ).length;

  const underReviewCount = providers.filter(
    (provider) => provider.status === "Under Review"
  ).length;

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value || 0);
  };

  return (
    <div className="logistics-page">

      {/* HEADER */}
      <div className="logistics-header">
        <div>
          <span className="logistics-eyebrow">
            SUPPLY CHAIN OPERATIONS
          </span>

          <h1>Logistics Providers</h1>

          <p>
            Manage transport partners, service coverage and contracts.
          </p>
        </div>

        <div className="logistics-header-actions">
          <button
            className="logistics-secondary-btn"
            onClick={loadProviders}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="logistics-primary-btn"
            onClick={openCreateForm}
          >
            <Plus size={17} />
            Add Provider
          </button>
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="logistics-alert error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="logistics-alert success">
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="logistics-stats">

        <div className="logistics-stat-card">
          <div className="logistics-stat-icon purple">
            <Truck size={22} />
          </div>
          <div>
            <span>Total Providers</span>
            <h2>{providers.length}</h2>
          </div>
        </div>

        <div className="logistics-stat-card">
          <div className="logistics-stat-icon green">
            <CheckCircle size={22} />
          </div>
          <div>
            <span>Active Providers</span>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="logistics-stat-card">
          <div className="logistics-stat-icon orange">
            <Clock size={22} />
          </div>
          <div>
            <span>Under Review</span>
            <h2>{underReviewCount}</h2>
          </div>
        </div>

        <div className="logistics-stat-card">
          <div className="logistics-stat-icon blue">
            <Users size={22} />
          </div>
          <div>
            <span>Inactive Providers</span>
            <h2>{inactiveCount}</h2>
          </div>
        </div>

      </div>

      {/* CREATE / EDIT FORM */}
      {showForm && (
        <div className="logistics-form-card">

          <div className="logistics-form-heading">
            <div>
              <span className="logistics-section-label">
                PROVIDER INFORMATION
              </span>

              <h2>
                {editingId ? "Edit Provider" : "Register New Provider"}
              </h2>
            </div>

            <button
              className="logistics-icon-btn"
              onClick={resetForm}
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="logistics-form-section">
              <h3>Company Details</h3>

              <div className="logistics-form-grid">

                <label>
                  Company Name *
                  <input
                    name="companyName"
                    value={form.companyName}
                    onChange={handleChange}
                    placeholder="Enter company name"
                    required
                  />
                </label>

                <label>
                  Provider Code *
                  <input
                    name="providerCode"
                    value={form.providerCode}
                    onChange={handleChange}
                    placeholder="Example: LGP001"
                    required
                  />
                </label>

                <label>
                  Contact Person *
                  <input
                    name="contactPerson"
                    value={form.contactPerson}
                    onChange={handleChange}
                    placeholder="Contact person name"
                    required
                  />
                </label>

                <label>
                  Email Address *
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="company@example.com"
                    required
                  />
                </label>

                <label>
                  Phone Number *
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    required
                  />
                </label>

                <label>
                  Contract Value (₹)
                  <input
                    type="number"
                    name="contractValue"
                    value={form.contractValue}
                    onChange={handleChange}
                    min="0"
                    placeholder="Enter contract value"
                  />
                </label>

              </div>
            </div>

            {/* SERVICES */}
            <div className="logistics-form-section">

              <h3>Transportation Services</h3>

              <div className="logistics-service-options">
                {serviceOptions.map((service) => (
                  <label
                    key={service}
                    className={`logistics-service-option ${
                      form.services.includes(service) ? "selected" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.services.includes(service)}
                      onChange={() => toggleService(service)}
                    />
                    {service}
                  </label>
                ))}
              </div>

              <label className="logistics-area-label">
                Service Areas
                <div className="logistics-area-input">
                  <input
                    value={areaInput}
                    onChange={(e) => setAreaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addArea();
                      }
                    }}
                    placeholder="Enter city or region"
                  />

                  <button
                    type="button"
                    className="logistics-secondary-btn"
                    onClick={addArea}
                  >
                    <Plus size={15} />
                    Add Area
                  </button>
                </div>
              </label>

              <div className="logistics-area-tags">
                {form.serviceAreas.map((area) => (
                  <span key={area}>
                    <MapPin size={12} />
                    {area}

                    <button
                      type="button"
                      onClick={() => removeArea(area)}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>

            </div>

            {/* CONTRACT */}
            <div className="logistics-form-section">

              <h3>Contract Information</h3>

              <div className="logistics-form-grid">

                <label>
                  Contract Start Date
                  <input
                    type="date"
                    name="contractStart"
                    value={form.contractStart}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Contract End Date
                  <input
                    type="date"
                    name="contractEnd"
                    value={form.contractEnd}
                    min={form.contractStart || undefined}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Provider Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Under Review">Under Review</option>
                  </select>
                </label>

              </div>
            </div>

            <div className="logistics-form-actions">

              <button
                type="button"
                className="logistics-secondary-btn"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="logistics-primary-btn"
                disabled={submitting}
              >
                {submitting
                  ? "Saving..."
                  : editingId
                  ? "Update Provider"
                  : "Register Provider"}
              </button>

            </div>

          </form>
        </div>
      )}

      {/* PROVIDER TABLE */}
      <div className="logistics-table-card">

        <div className="logistics-toolbar">
          <div>
            <h2>Provider Directory</h2>
            <p>Manage your registered transportation partners.</p>
          </div>

          <div className="logistics-toolbar-actions">

            <div className="logistics-search">
              <Search size={16} />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search providers..."
              />
            </div>

            <select
              className="logistics-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Under Review">Under Review</option>
            </select>

          </div>
        </div>

        <div className="logistics-table-wrapper">
          <table className="logistics-table">

            <thead>
              <tr>
                <th>Provider</th>
                <th>Contact</th>
                <th>Services</th>
                <th>Service Areas</th>
                <th>Contract Value</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="7" className="logistics-empty">
                    <RefreshCw
                      size={25}
                      className="logistics-loading-icon"
                    />
                    <p>Loading providers...</p>
                  </td>
                </tr>
              ) : filteredProviders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="logistics-empty">
                    <Truck size={35} />
                    <h3>No providers found</h3>
                    <p>Add a logistics provider to get started.</p>
                  </td>
                </tr>
              ) : (
                filteredProviders.map((provider) => (
                  <tr key={provider._id}>

                    <td>
                      <div className="logistics-provider-cell">
                        <div className="logistics-provider-icon">
                          <Building2 size={18} />
                        </div>

                        <div>
                          <strong>{provider.companyName}</strong>
                          <span>{provider.providerCode}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="logistics-contact-cell">
                        <strong>{provider.contactPerson}</strong>
                        <span>
                          <Mail size={12} />
                          {provider.email}
                        </span>
                        <span>
                          <Phone size={12} />
                          {provider.phone}
                        </span>
                      </div>
                    </td>

                    <td>
                      <div className="logistics-service-tags">
                        {(provider.services || []).length
                          ? provider.services.map((service) => (
                              <span key={service}>{service}</span>
                            ))
                          : "—"}
                      </div>
                    </td>

                    <td>
                      <div className="logistics-area-list">
                        {(provider.serviceAreas || []).slice(0, 2).map(
                          (area) => (
                            <span key={area}>{area}</span>
                          )
                        )}

                        {provider.serviceAreas?.length > 2 && (
                          <span>
                            +{provider.serviceAreas.length - 2} more
                          </span>
                        )}

                        {!provider.serviceAreas?.length && "—"}
                      </div>
                    </td>

                    <td>
                      <strong className="logistics-contract-value">
                        {formatCurrency(provider.contractValue)}
                      </strong>
                    </td>

                    <td>
                      <select
                        className={`logistics-status-select ${
                          provider.status === "Active"
                            ? "active"
                            : provider.status === "Inactive"
                            ? "inactive"
                            : "review"
                        }`}
                        value={provider.status}
                        onChange={(e) =>
                          handleStatusChange(provider, e.target.value)
                        }
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Under Review">Under Review</option>
                      </select>
                    </td>

                    <td>
                      <div className="logistics-actions">

                        <button
                          title="View details"
                          onClick={() => {
                            setSelectedProvider(provider);
                            setShowDetails(true);
                          }}
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          title="Edit provider"
                          onClick={() => handleEdit(provider)}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          title="Delete provider"
                          className="delete"
                          onClick={() => handleDelete(provider)}
                        >
                          <Trash2 size={15} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        <div className="logistics-table-footer">
          Showing {filteredProviders.length} of {providers.length} providers
        </div>

      </div>

      {/* PROVIDER DETAILS MODAL */}
      {showDetails && selectedProvider && (
        <div
          className="logistics-modal-overlay"
          onClick={() => setShowDetails(false)}
        >
          <div
            className="logistics-details-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="logistics-modal-heading">
              <div>
                <span className="logistics-section-label">
                  PROVIDER PROFILE
                </span>
                <h2>{selectedProvider.companyName}</h2>
              </div>

              <button
                className="logistics-icon-btn"
                onClick={() => setShowDetails(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="logistics-modal-status">
              <span>{selectedProvider.providerCode}</span>
              <span
                className={`logistics-status-badge ${
                  selectedProvider.status === "Active"
                    ? "active"
                    : selectedProvider.status === "Inactive"
                    ? "inactive"
                    : "review"
                }`}
              >
                {selectedProvider.status}
              </span>
            </div>

            <div className="logistics-detail-grid">

              <div>
                <span>Contact Person</span>
                <strong>{selectedProvider.contactPerson}</strong>
              </div>

              <div>
                <span>Email Address</span>
                <strong>{selectedProvider.email}</strong>
              </div>

              <div>
                <span>Phone Number</span>
                <strong>{selectedProvider.phone}</strong>
              </div>

              <div>
                <span>Contract Value</span>
                <strong>
                  {formatCurrency(selectedProvider.contractValue)}
                </strong>
              </div>

              <div>
                <span>Contract Start</span>
                <strong>
                  {selectedProvider.contractStart
                    ? new Date(
                        selectedProvider.contractStart
                      ).toLocaleDateString("en-IN")
                    : "Not specified"}
                </strong>
              </div>

              <div>
                <span>Contract End</span>
                <strong>
                  {selectedProvider.contractEnd
                    ? new Date(
                        selectedProvider.contractEnd
                      ).toLocaleDateString("en-IN")
                    : "Not specified"}
                </strong>
              </div>

            </div>

            <div className="logistics-modal-section">
              <h3>Transportation Services</h3>

              <div className="logistics-service-tags">
                {(selectedProvider.services || []).map((service) => (
                  <span key={service}>{service}</span>
                ))}
                {!selectedProvider.services?.length && "No services added"}
              </div>
            </div>

            <div className="logistics-modal-section">
              <h3>Service Coverage Areas</h3>

              <div className="logistics-area-tags">
                {(selectedProvider.serviceAreas || []).map((area) => (
                  <span key={area}>
                    <MapPin size={12} />
                    {area}
                  </span>
                ))}
                {!selectedProvider.serviceAreas?.length &&
                  "No service areas added"}
              </div>
            </div>

            <div className="logistics-modal-actions">

              <button
                className="logistics-secondary-btn"
                onClick={() => setShowDetails(false)}
              >
                Close
              </button>

              <button
                className="logistics-primary-btn"
                onClick={() => handleEdit(selectedProvider)}
              >
                <Pencil size={15} />
                Edit Provider
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default LogisticsProviders;
