
import { useEffect, useState } from "react";
import API from "../services/api";
import {
  Users,
  ShieldCheck,
  UserPlus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  CheckCircle,
  XCircle,
  KeyRound,
  Save,
  UserCheck,
  UserX,
} from "lucide-react";

function UsersRoles() {
  const [activeTab, setActiveTab] = useState("users");

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showUserModal, setShowUserModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);

  const [editingUser, setEditingUser] = useState(null);
  const [editingRole, setEditingRole] = useState(null);

  const initialUserForm = {
    name: "",
    email: "",
    password: "",
    role: "",
  };

  const [userForm, setUserForm] = useState(initialUserForm);

  const [roleForm, setRoleForm] = useState({
    description: "",
    permissions: "",
  });

  // Fetch users and roles
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [userResponse, roleResponse] = await Promise.all([
        API.get("/users"),
        API.get("/roles"),
      ]);

      setUsers(userResponse.data.users || []);
      setRoles(roleResponse.data.roles || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load users and roles. Please check your connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // User form handlers
  const handleUserChange = (e) => {
    setUserForm({
      ...userForm,
      [e.target.name]: e.target.value,
    });
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm(initialUserForm);
    setError("");
    setSuccess("");
    setShowUserModal(true);
  };

  const openEditUser = (user) => {
    setEditingUser(user);

    setUserForm({
      name: user.name || "",
      email: user.email || "",
      password: "",
      role: user.role?._id || "",
    });

    setError("");
    setSuccess("");
    setShowUserModal(true);
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      const payload = {
        name: userForm.name,
        email: userForm.email,
        role: userForm.role,
      };

      if (userForm.password) {
        payload.password = userForm.password;
      }

      if (editingUser) {
        await API.put(`/users/${editingUser._id}`, payload);
        setSuccess("User updated successfully.");
      } else {
        if (!userForm.password) {
          setError("Password is required for a new user.");
          return;
        }

        await API.post("/users", payload);
        setSuccess("User created successfully.");
      }

      setShowUserModal(false);
      setUserForm(initialUserForm);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save user."
      );
    }
  };

  // Activate / deactivate user
  const toggleUserStatus = async (user) => {
    try {
      setError("");
      setSuccess("");

      await API.patch(`/users/${user._id}/status`, {
        isActive: !user.isActive,
      });

      setSuccess(
        `${user.name} has been ${
          user.isActive ? "deactivated" : "activated"
        }.`
      );

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update user status."
      );
    }
  };

  // Delete user
  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Delete user ${user.name}?`)) return;

    try {
      setError("");
      setSuccess("");

      await API.delete(`/users/${user._id}`);

      setSuccess("User deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete user."
      );
    }
  };

  // Role form handlers
  const openEditRole = (role) => {
    setEditingRole(role);

    setRoleForm({
      description: role.description || "",
      permissions: (role.permissions || []).join(", "),
    });

    setError("");
    setSuccess("");
    setShowRoleModal(true);
  };

  const handleRoleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      const permissions = roleForm.permissions
        .split(",")
        .map((permission) => permission.trim())
        .filter(Boolean);

      await API.put(`/roles/${editingRole._id}`, {
        description: roleForm.description,
        permissions,
      });

      setShowRoleModal(false);
      setSuccess("Role permissions updated successfully.");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update role."
      );
    }
  };

  // Search and filters
  const filteredUsers = users.filter((user) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      user.name?.toLowerCase().includes(searchText) ||
      user.email?.toLowerCase().includes(searchText) ||
      user.role?.name?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" ||
      (statusFilter === "Active" && user.isActive) ||
      (statusFilter === "Inactive" && !user.isActive);

    return matchesSearch && matchesStatus;
  });

  const activeUsers = users.filter((user) => user.isActive).length;
  const inactiveUsers = users.length - activeUsers;

  return (
    <div className="users-roles-page">
      {/* Page Header */}
      <div className="users-roles-header">
        <div>
          <div className="users-roles-eyebrow">
            ADMINISTRATION
          </div>

          <h2>Users & Roles</h2>

          <p>
            Manage system users, access levels and permissions.
          </p>
        </div>

        <button
          className="users-refresh-btn"
          onClick={loadData}
          type="button"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="users-alert users-alert-error">
          <XCircle size={18} />
          <span>{error}</span>
          <button onClick={() => setError("")} type="button">
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="users-alert users-alert-success">
          <CheckCircle size={18} />
          <span>{success}</span>
          <button onClick={() => setSuccess("")} type="button">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="users-stats-grid">
        <div className="users-stat-card">
          <div className="users-stat-icon blue">
            <Users size={22} />
          </div>
          <div>
            <span>Total Users</span>
            <h3>{users.length}</h3>
          </div>
        </div>

        <div className="users-stat-card">
          <div className="users-stat-icon green">
            <UserCheck size={22} />
          </div>
          <div>
            <span>Active Users</span>
            <h3>{activeUsers}</h3>
          </div>
        </div>

        <div className="users-stat-card">
          <div className="users-stat-icon orange">
            <UserX size={22} />
          </div>
          <div>
            <span>Inactive Users</span>
            <h3>{inactiveUsers}</h3>
          </div>
        </div>

        <div className="users-stat-card">
          <div className="users-stat-icon purple">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span>Total Roles</span>
            <h3>{roles.length}</h3>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="users-tabs">
        <button
          className={activeTab === "users" ? "active" : ""}
          onClick={() => setActiveTab("users")}
          type="button"
        >
          <Users size={18} />
          User Management
          <span>{users.length}</span>
        </button>

        <button
          className={activeTab === "roles" ? "active" : ""}
          onClick={() => setActiveTab("roles")}
          type="button"
        >
          <ShieldCheck size={18} />
          Role Management
          <span>{roles.length}</span>
        </button>
      </div>

      {loading ? (
        <div className="users-loading">
          <RefreshCw className="users-spinner" size={28} />
          <p>Loading management data...</p>
        </div>
      ) : (
        <>
          {/* USERS TAB */}
          {activeTab === "users" && (
            <div className="users-directory-card">
              <div className="users-directory-header">
                <div>
                  <h3>System Users</h3>
                  <p>Manage registered users and their access.</p>
                </div>

                <button
                  className="users-primary-btn"
                  onClick={openAddUser}
                  type="button"
                >
                  <UserPlus size={17} />
                  Add User
                </button>
              </div>

              <div className="users-toolbar">
                <div className="users-search">
                  <Search size={18} />
                  <input
                    type="text"
                    placeholder="Search name, email or role..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="users-table-wrapper">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Assigned Role</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user._id}>
                        <td>
                          <div className="users-user-cell">
                            <div className="users-avatar">
                              {user.name?.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <strong>{user.name}</strong>
                              <span>{user.email}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="users-role-badge">
                            <ShieldCheck size={14} />
                            {user.role?.name || "Unassigned"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`users-status ${
                              user.isActive ? "active" : "inactive"
                            }`}
                          >
                            {user.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString()
                            : "—"}
                        </td>

                        <td>
                          <div className="users-action-buttons">
                            <button
                              title="Edit user"
                              onClick={() => openEditUser(user)}
                              type="button"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              title={
                                user.isActive
                                  ? "Deactivate user"
                                  : "Activate user"
                              }
                              onClick={() => toggleUserStatus(user)}
                              type="button"
                            >
                              {user.isActive ? (
                                <UserX size={16} />
                              ) : (
                                <UserCheck size={16} />
                              )}
                            </button>

                            <button
                              className="delete"
                              title="Delete user"
                              onClick={() => handleDeleteUser(user)}
                              type="button"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan="5">
                          <div className="users-empty">
                            <Users size={32} />
                            <strong>No users found</strong>
                            <span>
                              Try changing your search or filters.
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="users-table-footer">
                Showing {filteredUsers.length} of {users.length} users
              </div>
            </div>
          )}

          {/* ROLES TAB */}
          {activeTab === "roles" && (
            <div className="roles-directory-card">
              <div className="users-directory-header">
                <div>
                  <h3>System Roles</h3>
                  <p>
                    Review roles and configure their permissions.
                  </p>
                </div>
              </div>

              <div className="roles-grid">
                {roles.map((role) => (
                  <div className="role-card" key={role._id}>
                    <div className="role-card-top">
                      <div className="role-icon">
                        <ShieldCheck size={22} />
                      </div>

                      <button
                        onClick={() => openEditRole(role)}
                        title="Edit role permissions"
                        type="button"
                      >
                        <Pencil size={16} />
                      </button>
                    </div>

                    <h3>{role.name}</h3>

                    <p>
                      {role.description || "No description available."}
                    </p>

                    <div className="role-card-meta">
                      <span>
                        <Users size={15} />
                        {role.userCount || 0} Users
                      </span>

                      <span>
                        <KeyRound size={15} />
                        {(role.permissions || []).length} Permissions
                      </span>
                    </div>

                    <div className="role-permissions">
                      {(role.permissions || []).length > 0 ? (
                        role.permissions.slice(0, 4).map((permission) => (
                          <span key={permission}>{permission}</span>
                        ))
                      ) : (
                        <span>No permissions configured</span>
                      )}

                      {role.permissions?.length > 4 && (
                        <span>
                          +{role.permissions.length - 4} more
                        </span>
                      )}
                    </div>

                    <button
                      className="role-edit-btn"
                      onClick={() => openEditRole(role)}
                      type="button"
                    >
                      Manage Permissions
                      <Pencil size={15} />
                    </button>
                  </div>
                ))}

                {roles.length === 0 && (
                  <div className="users-empty">
                    No roles found.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* ADD / EDIT USER MODAL */}
      {showUserModal && (
        <div
          className="users-modal-overlay"
          onClick={() => setShowUserModal(false)}
        >
          <div
            className="users-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="users-modal-header">
              <div>
                <h3>
                  {editingUser ? "Edit User" : "Create New User"}
                </h3>
                <p>
                  {editingUser
                    ? "Update user account details."
                    : "Add a new member to your organization."}
                </p>
              </div>

              <button
                onClick={() => setShowUserModal(false)}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUserSubmit}>
              <div className="users-form-group">
                <label>Full Name *</label>
                <input
                  name="name"
                  value={userForm.name}
                  onChange={handleUserChange}
                  placeholder="Enter full name"
                  required
                />
              </div>

              <div className="users-form-group">
                <label>Email Address *</label>
                <input
                  name="email"
                  type="email"
                  value={userForm.email}
                  onChange={handleUserChange}
                  placeholder="Enter email address"
                  required
                />
              </div>

              <div className="users-form-group">
                <label>
                  Password {editingUser ? "(Leave blank to keep current)" : "*"}
                </label>
                <input
                  name="password"
                  type="password"
                  value={userForm.password}
                  onChange={handleUserChange}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required={!editingUser}
                />
              </div>

              <div className="users-form-group">
                <label>Assign Role *</label>
                <select
                  name="role"
                  value={userForm.role}
                  onChange={handleUserChange}
                  required
                >
                  <option value="">Select a role</option>
                  {roles.map((role) => (
                    <option key={role._id} value={role._id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="users-modal-actions">
                <button
                  type="button"
                  className="users-cancel-btn"
                  onClick={() => setShowUserModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="users-primary-btn">
                  <Save size={17} />
                  {editingUser ? "Save Changes" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ROLE MODAL */}
      {showRoleModal && editingRole && (
        <div
          className="users-modal-overlay"
          onClick={() => setShowRoleModal(false)}
        >
          <div
            className="users-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="users-modal-header">
              <div>
                <h3>Edit {editingRole.name}</h3>
                <p>Configure this role's description and permissions.</p>
              </div>

              <button
                onClick={() => setShowRoleModal(false)}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleRoleSubmit}>
              <div className="users-form-group">
                <label>Role Name</label>
                <input value={editingRole.name} disabled />
              </div>

              <div className="users-form-group">
                <label>Description</label>
                <textarea
                  value={roleForm.description}
                  onChange={(e) =>
                    setRoleForm({
                      ...roleForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe this role..."
                  rows={3}
                />
              </div>

              <div className="users-form-group">
                <label>Permissions</label>
                <textarea
                  value={roleForm.permissions}
                  onChange={(e) =>
                    setRoleForm({
                      ...roleForm,
                      permissions: e.target.value,
                    })
                  }
                  placeholder="Example: view_inventory, manage_inventory, view_shipments"
                  rows={5}
                />
                <small>
                  Separate each permission with a comma.
                </small>
              </div>

              <div className="users-modal-actions">
                <button
                  type="button"
                  className="users-cancel-btn"
                  onClick={() => setShowRoleModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="users-primary-btn">
                  <Save size={17} />
                  Save Permissions
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default UsersRoles;
