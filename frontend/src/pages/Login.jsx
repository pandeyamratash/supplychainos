
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Boxes,
  Mail,
  LockKeyhole,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Truck,
  Warehouse,
  Package,
  UserRound,
  UserPlus,
  ArrowLeft,
  CheckCircle
} from "lucide-react";

import API from "../services/api";

function Login() {
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const switchMode = (registerMode) => {
    setIsRegister(registerMode);
    setError("");
    setSuccess("");
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await API.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password
      });

      if (!response.data.success || !response.data.token) {
        setError("Invalid login response. Please try again.");
        return;
      }

      localStorage.setItem("token", response.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      navigate("/dashboard");

    } catch (err) {
      console.error("Login error:", err.response?.data || err.message);

      setError(
        err.response?.data?.message ||
        "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.post("/auth/register", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password
      });

      if (!response.data.success || !response.data.token) {
        setError("Account creation failed. Please try again.");
        return;
      }

      localStorage.setItem("token", response.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      setSuccess("Account created successfully!");

      navigate("/dashboard");

    } catch (err) {
      console.error(
        "Registration error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      {/* LEFT BRAND PANEL */}
      <section className="login-brand-panel">

        <div className="login-brand">
          <div className="login-brand-icon">
            <Boxes size={25} />
          </div>
          <span>SupplyChainOS</span>
        </div>

        <div className="login-brand-content">

          <span className="login-eyebrow">
            ENTERPRISE OPERATIONS PLATFORM
          </span>

          <h1>
            Take control of
            <br />
            your <span>supply chain.</span>
          </h1>

          <p>
            A centralized platform to manage warehouses,
            inventory, shipments and logistics operations
            with confidence.
          </p>

          <div className="login-feature-list">

            <div>
              <Warehouse size={19} />
              <span>Smart warehouse management</span>
            </div>

            <div>
              <Package size={19} />
              <span>Centralized inventory tracking</span>
            </div>

            <div>
              <Truck size={19} />
              <span>End-to-end logistics visibility</span>
            </div>

          </div>
        </div>

        <div className="login-brand-footer">
          <span>SUPPLYCHAINOS</span>
          <span>Built for smarter operations.</span>
        </div>

        <div className="login-decoration login-decoration-one"></div>
        <div className="login-decoration login-decoration-two"></div>

      </section>

      {/* RIGHT FORM PANEL */}
      <section className="login-form-panel">

        <div className="login-form-wrapper">

          <div className="login-mobile-brand">
            <div className="login-brand-icon">
              <Boxes size={22} />
            </div>
            <span>SupplyChainOS</span>
          </div>

          {/* FORM HEADING */}
          <div className="login-form-heading">

            <div className="login-secure-icon">
              {isRegister
                ? <UserPlus size={23} />
                : <ShieldCheck size={23} />
              }
            </div>

            <span className="login-form-eyebrow">
              {isRegister ? "JOIN SUPPLYCHAINOS" : "SECURE WORKSPACE ACCESS"}
            </span>

            <h2>
              {isRegister ? "Create your account" : "Welcome back"}
            </h2>

            <p>
              {isRegister
                ? "Create your account to get started."
                : "Sign in to access your operations dashboard."
              }
            </p>

          </div>

          {/* LOGIN FORM */}
          {!isRegister ? (

            <form className="login-form" onSubmit={handleLogin}>

              <div className="login-input-group">
                <label htmlFor="email">Email address</label>

                <div className="login-input-wrapper">
                  <Mail size={18} />

                  <input
                    id="email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label htmlFor="password">Password</label>

                <div className="login-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />
                    }
                  </button>
                </div>
              </div>

              {error && (
                <div className="login-error">
                  <ShieldCheck size={17} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="login-submit-button"
                disabled={loading}
              >
                <span>
                  {loading ? "Signing in..." : "Sign in to dashboard"}
                </span>

                {!loading && <ArrowRight size={18} />}
              </button>

              <div className="login-register-prompt">
                Don't have an account?

                <button
                  type="button"
                  onClick={() => switchMode(true)}
                >
                  Create Account
                </button>
              </div>

            </form>

          ) : (

            /* REGISTRATION FORM */
            <form className="login-form" onSubmit={handleRegister}>

              <div className="login-input-group">
                <label htmlFor="register-name">Full name</label>

                <div className="login-input-wrapper">
                  <UserRound size={18} />

                  <input
                    id="register-name"
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    minLength={2}
                    required
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label htmlFor="register-email">Email address</label>

                <div className="login-input-wrapper">
                  <Mail size={18} />

                  <input
                    id="register-email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label htmlFor="register-password">Password</label>

                <div className="login-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />
                    }
                  </button>
                </div>
              </div>

              <div className="login-input-group">
                <label htmlFor="confirm-password">Confirm password</label>

                <div className="login-input-wrapper">
                  <LockKeyhole size={18} />

                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />
                    }
                  </button>
                </div>
              </div>

              <div className="register-role-note">
                <ShieldCheck size={16} />
                <span>
                  New accounts are registered with the Employee role.
                </span>
              </div>

              {error && (
                <div className="login-error">
                  <ShieldCheck size={17} />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="register-success">
                  <CheckCircle size={17} />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                className="login-submit-button"
                disabled={loading}
              >
                <span>
                  {loading ? "Creating account..." : "Create Account"}
                </span>

                {!loading && <ArrowRight size={18} />}
              </button>

              <div className="login-register-prompt">
                Already have an account?

                <button
                  type="button"
                  onClick={() => switchMode(false)}
                >
                  <ArrowLeft size={15} />
                  Sign In
                </button>
              </div>

            </form>
          )}

          <div className="login-security-note">
            <ShieldCheck size={16} />
            <span>
              Secure authentication powered by SupplyChainOS
            </span>
          </div>

          <div className="login-copyright">
            © {new Date().getFullYear()} SupplyChainOS. All rights reserved.
          </div>

        </div>
      </section>
    </div>
  );
}

export default Login;
