
import { useEffect, useState } from "react";
import {
  UserRound,
  Bell,
  ShieldCheck,
  SlidersHorizontal,
  Save,
  RefreshCw,
  LockKeyhole,
  Mail,
  Package,
  Truck,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";

const defaultSettings = {
  name: "",
  email: "",
  phone: "",
  department: "Administration",
  emailNotifications: true,
  shipmentAlerts: true,
  inventoryAlerts: true,
  systemAlerts: true,
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  language: "English",
};

function Settings() {
  const [activeTab, setActiveTab] = useState("profile");
  const [settings, setSettings] = useState(defaultSettings);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  useEffect(() => {
    const savedSettings = localStorage.getItem("supplychainos_settings");

    if (savedSettings) {
      try {
        setSettings({
          ...defaultSettings,
          ...JSON.parse(savedSettings),
        });
      } catch {
        localStorage.removeItem("supplychainos_settings");
      }
    }
  }, []);

  const updateSetting = (field, value) => {
    setSettings((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  const saveSettings = () => {
    localStorage.setItem(
      "supplychainos_settings",
      JSON.stringify(settings)
    );

    showMessage("Settings saved successfully.");
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
    localStorage.removeItem("supplychainos_settings");
    showMessage("Settings have been reset.");
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();

    if (!passwordForm.currentPassword ||
        !passwordForm.newPassword ||
        !passwordForm.confirmPassword) {
      showMessage("Please complete all password fields.", "error");
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      showMessage("New password must contain at least 8 characters.", "error");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showMessage("New passwords do not match.", "error");
      return;
    }

    showMessage(
      "Password form validated. Connect a backend password-change endpoint to apply this change.",
      "error"
    );
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: UserRound },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: ShieldCheck },
    { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  ];

  return (
    <div className="settings-page">

      {/* HEADER */}
      <div className="settings-header">
        <div>
          <span className="settings-eyebrow">SYSTEM CONFIGURATION</span>
          <h1>Settings</h1>
          <p>Manage your account, notifications and application preferences.</p>
        </div>

        <button
          className="settings-reset-btn"
          onClick={resetSettings}
        >
          <RefreshCw size={16} />
          Reset Settings
        </button>
      </div>

      {/* ALERT */}
      {message && (
        <div className={`settings-message ${messageType}`}>
          {messageType === "success" ? (
            <CheckCircle size={18} />
          ) : (
            <AlertTriangle size={18} />
          )}
          <span>{message}</span>
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {/* SETTINGS LAYOUT */}
      <div className="settings-layout">

        {/* SIDEBAR */}
        <aside className="settings-sidebar">
          <div className="settings-sidebar-heading">
            SETTINGS MENU
          </div>

          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                className={`settings-nav-item ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMessage("");
                }}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* MAIN CONTENT */}
        <main className="settings-content">

          {/* PROFILE */}
          {activeTab === "profile" && (
            <section>
              <div className="settings-section-header">
                <div className="settings-section-icon">
                  <UserRound size={21} />
                </div>
                <div>
                  <h2>Profile Information</h2>
                  <p>Manage your personal and account information.</p>
                </div>
              </div>

              <div className="settings-profile-avatar">
                <div className="settings-avatar">
                  <UserRound size={30} />
                </div>
                <div>
                  <h3>Account Profile</h3>
                  <p>Update the information displayed in your account.</p>
                </div>
              </div>

              <div className="settings-form-grid">
                <div className="settings-form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={settings.name}
                    onChange={(e) =>
                      updateSetting("name", e.target.value)
                    }
                  />
                </div>

                <div className="settings-form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={settings.email}
                    onChange={(e) =>
                      updateSetting("email", e.target.value)
                    }
                  />
                </div>

                <div className="settings-form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    placeholder="Enter phone number"
                    value={settings.phone}
                    onChange={(e) =>
                      updateSetting("phone", e.target.value)
                    }
                  />
                </div>

                <div className="settings-form-group">
                  <label>Department</label>
                  <input
                    type="text"
                    value={settings.department}
                    onChange={(e) =>
                      updateSetting("department", e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="settings-form-footer">
                <button
                  className="settings-save-btn"
                  onClick={saveSettings}
                >
                  <Save size={16} />
                  Save Profile
                </button>
              </div>
            </section>
          )}

          {/* NOTIFICATIONS */}
          {activeTab === "notifications" && (
            <section>
              <div className="settings-section-header">
                <div className="settings-section-icon">
                  <Bell size={21} />
                </div>
                <div>
                  <h2>Notification Settings</h2>
                  <p>Choose which notifications you want to receive.</p>
                </div>
              </div>

              <div className="settings-option-list">

                <div className="settings-option">
                  <div className="settings-option-icon">
                    <Mail size={19} />
                  </div>
                  <div className="settings-option-info">
                    <h3>Email Notifications</h3>
                    <p>Receive important updates through email.</p>
                  </div>
                  <label className="settings-switch">
                    <input
                      type="checkbox"
                      checked={settings.emailNotifications}
                      onChange={(e) =>
                        updateSetting("emailNotifications", e.target.checked)
                      }
                    />
                    <span></span>
                  </label>
                </div>

                <div className="settings-option">
                  <div className="settings-option-icon">
                    <Truck size={19} />
                  </div>
                  <div className="settings-option-info">
                    <h3>Shipment Alerts</h3>
                    <p>Get notified about shipment status and delivery updates.</p>
                  </div>
                  <label className="settings-switch">
                    <input
                      type="checkbox"
                      checked={settings.shipmentAlerts}
                      onChange={(e) =>
                        updateSetting("shipmentAlerts", e.target.checked)
                      }
                    />
                    <span></span>
                  </label>
                </div>

                <div className="settings-option">
                  <div className="settings-option-icon">
                    <Package size={19} />
                  </div>
                  <div className="settings-option-info">
                    <h3>Inventory Alerts</h3>
                    <p>Receive low-stock and inventory update notifications.</p>
                  </div>
                  <label className="settings-switch">
                    <input
                      type="checkbox"
                      checked={settings.inventoryAlerts}
                      onChange={(e) =>
                        updateSetting("inventoryAlerts", e.target.checked)
                      }
                    />
                    <span></span>
                  </label>
                </div>

                <div className="settings-option">
                  <div className="settings-option-icon">
                    <AlertTriangle size={19} />
                  </div>
                  <div className="settings-option-info">
                    <h3>System Alerts</h3>
                    <p>Receive important system and security announcements.</p>
                  </div>
                  <label className="settings-switch">
                    <input
                      type="checkbox"
                      checked={settings.systemAlerts}
                      onChange={(e) =>
                        updateSetting("systemAlerts", e.target.checked)
                      }
                    />
                    <span></span>
                  </label>
                </div>

              </div>

              <div className="settings-form-footer">
                <button
                  className="settings-save-btn"
                  onClick={saveSettings}
                >
                  <Save size={16} />
                  Save Notifications
                </button>
              </div>
            </section>
          )}

          {/* SECURITY */}
          {activeTab === "security" && (
            <section>
              <div className="settings-section-header">
                <div className="settings-section-icon">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <h2>Security Settings</h2>
                  <p>Manage your account password and security.</p>
                </div>
              </div>

              <div className="settings-security-notice">
                <LockKeyhole size={21} />
                <div>
                  <h3>Password Security</h3>
                  <p>
                    Use a strong password with at least 8 characters.
                    Avoid reusing passwords from other services.
                  </p>
                </div>
              </div>

              <form onSubmit={handlePasswordChange}>
                <div className="settings-form-group">
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        currentPassword: e.target.value,
                      })
                    }
                    placeholder="Enter current password"
                  />
                </div>

                <div className="settings-form-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        newPassword: e.target.value,
                      })
                    }
                    placeholder="Enter new password"
                  />
                </div>

                <div className="settings-form-group">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm({
                        ...passwordForm,
                        confirmPassword: e.target.value,
                      })
                    }
                    placeholder="Confirm new password"
                  />
                </div>

                <div className="settings-form-footer">
                  <button type="submit" className="settings-save-btn">
                    <LockKeyhole size={16} />
                    Update Password
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* PREFERENCES */}
          {activeTab === "preferences" && (
            <section>
              <div className="settings-section-header">
                <div className="settings-section-icon">
                  <SlidersHorizontal size={21} />
                </div>
                <div>
                  <h2>System Preferences</h2>
                  <p>Configure your application display preferences.</p>
                </div>
              </div>

              <div className="settings-form-group">
                <label>Language</label>
                <select
                  value={settings.language}
                  onChange={(e) =>
                    updateSetting("language", e.target.value)
                  }
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>

              <div className="settings-form-group">
                <label>Timezone</label>
                <select
                  value={settings.timezone}
                  onChange={(e) =>
                    updateSetting("timezone", e.target.value)
                  }
                >
                  <option value="Asia/Kolkata">India Standard Time (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="Asia/Dubai">Gulf Standard Time (GST)</option>
                  <option value="Europe/London">Greenwich Mean Time (GMT)</option>
                  <option value="America/New_York">Eastern Time (ET)</option>
                </select>
              </div>

              <div className="settings-form-group">
                <label>Date Format</label>
                <select
                  value={settings.dateFormat}
                  onChange={(e) =>
                    updateSetting("dateFormat", e.target.value)
                  }
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>

              <div className="settings-form-footer">
                <button
                  className="settings-save-btn"
                  onClick={saveSettings}
                >
                  <Save size={16} />
                  Save Preferences
                </button>
              </div>
            </section>
          )}

        </main>
      </div>
    </div>
  );
}

export default Settings;
