import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Boxes, ShieldCheck, BarChart3, BellRing, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { extractErrorMessage } from "../api";

export default function LoginPage() {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    department: "Warehouse Operations",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      if (mode === "login") {
        const user = await login(form.email, form.password);
        toast.success(`Welcome back, ${user.fullName}!`);
      } else {
        const user = await register(form);
        toast.success(`Account created! Signed in as ${user.fullName}.`);
      }
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Authentication failed."));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode("login");
    setForm((prev) => ({ ...prev, email, password }));
    setError("");
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div>
          <div className="brand">
            <div className="brand-mark">
              <Boxes size={20} />
            </div>
            <div className="brand-name" style={{ fontSize: 22 }}>
              Stock<span>Flow</span>
            </div>
          </div>

          <h1>Smart Inventory &amp; Warehouse Management</h1>
          <p>
            Track stock levels across warehouses, automate low-stock alerts, manage supplier purchase orders, and gain
            live operational analytics in one secure platform.
          </p>

          <div className="auth-features">
            <div className="auth-feature">
              <ShieldCheck size={20} color="#9e91ff" />
              <span>Role-based JWT authentication for Admins &amp; Warehouse Staff</span>
            </div>
            <div className="auth-feature">
              <BellRing size={20} color="#9e91ff" />
              <span>Event-driven low-stock threshold alerts &amp; auto-resolution</span>
            </div>
            <div className="auth-feature">
              <BarChart3 size={20} color="#9e91ff" />
              <span>Atomic inward/outward stock ledger &amp; purchase order workflow</span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: 12.5, color: "#7f8aa8" }}>
          College Capstone Project • Spring Boot 4 • React 19 • MySQL
        </p>
      </section>

      <section className="auth-form-side">
        <div className="auth-card">
          <div className="tabs" style={{ width: "100%", marginBottom: 22 }}>
            <button
              type="button"
              className={`tab-btn ${mode === "login" ? "active" : ""}`}
              style={{ flex: 1 }}
              onClick={() => { setMode("login"); setError(""); }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === "register" ? "active" : ""}`}
              style={{ flex: 1 }}
              onClick={() => { setMode("register"); setError(""); }}
            >
              Employee Sign Up
            </button>
          </div>

          <h2>{mode === "login" ? "Sign in to StockFlow" : "Create employee account"}</h2>
          <p className="subtitle">
            {mode === "login"
              ? "Enter your credentials to access your inventory workspace."
              : "Self-registered accounts are created with the EMPLOYEE role."}
          </p>

          {error && <div className="alert-banner error">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
            {mode === "register" && (
              <div className="form-group">
                <label htmlFor="fullName">Full Name</label>
                <input
                  id="fullName"
                  name="fullName"
                  className="form-control"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                className="form-control"
                value={form.email}
                onChange={handleChange}
                placeholder="name@company.com"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                className="form-control"
                value={form.password}
                onChange={handleChange}
                placeholder={mode === "register" ? "At least 6 characters" : "Enter your password"}
                minLength={mode === "register" ? 6 : undefined}
                required
              />
            </div>

            {mode === "register" && (
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="phone">Phone</label>
                  <input
                    id="phone"
                    name="phone"
                    className="form-control"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Optional"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="department">Department</label>
                  <input
                    id="department"
                    name="department"
                    className="form-control"
                    value={form.department}
                    onChange={handleChange}
                    placeholder="Warehouse Operations"
                  />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4, padding: "11px 16px" }} disabled={submitting}>
              {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          {mode === "login" && (
            <div className="demo-creds">
              <strong>Seeded Demo Accounts</strong>
              <div className="demo-creds-row">
                <span>Admin: <code>admin@stockflow.local</code></span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => fillDemo("admin@stockflow.local", "Admin@123")}
                >
                  Use
                </button>
              </div>
              <div className="demo-creds-row">
                <span>Employee: <code>employee@stockflow.local</code></span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => fillDemo("employee@stockflow.local", "Employee@123")}
                >
                  Use
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
