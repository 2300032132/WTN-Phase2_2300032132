import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Warehouse,
  Truck,
  ShoppingCart,
  ArrowDownUp,
  AlertTriangle,
  BarChart3,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  Boxes,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getNotificationCounts, getNotifications, markNotificationRead } from "../api";
import { formatDateTime } from "../utils/format";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/products", label: "Products", icon: Package },
  { to: "/warehouses", label: "Warehouses", icon: Warehouse },
  { to: "/suppliers", label: "Suppliers", icon: Truck },
  { to: "/stock-movements", label: "Stock Movements", icon: ArrowDownUp },
  { to: "/purchase-orders", label: "Purchase Orders", icon: ShoppingCart },
  { to: "/alerts", label: "Low Stock Alerts", icon: AlertTriangle, badgeKey: "activeAlerts" },
  { to: "/reports", label: "Reports & Analytics", icon: BarChart3 },
];

const PAGE_TITLES = {
  "/": { title: "Dashboard", subtitle: "Real-time overview of inventory, orders, and alerts" },
  "/products": { title: "Products & Categories", subtitle: "Manage your product catalog, SKUs, and stock thresholds" },
  "/warehouses": { title: "Warehouses", subtitle: "Track storage locations, managers, and stock balances" },
  "/suppliers": { title: "Suppliers", subtitle: "Manage vendor contacts and procurement relationships" },
  "/stock-movements": { title: "Stock Movements", subtitle: "Record inward/outward transactions and audit history" },
  "/purchase-orders": { title: "Purchase Orders", subtitle: "Create, approve, cancel, and receive supplier orders" },
  "/alerts": { title: "Low Stock Alerts", subtitle: "Monitor threshold alerts and replenish stock directly" },
  "/reports": { title: "Reports & Analytics", subtitle: "Inventory valuation, trends, and downloadable reports" },
  "/settings": { title: "Settings", subtitle: "Manage your account, password, and system users" },
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState({ unread: 0, activeAlerts: 0 });
  const [bellOpen, setBellOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState([]);

  const meta = PAGE_TITLES[location.pathname] || PAGE_TITLES["/"];

  const loadCounts = () => {
    getNotificationCounts()
      .then((res) => setCounts(res.data))
      .catch(() => {});
  };

  useEffect(() => {
    loadCounts();
    const timer = setInterval(loadCounts, 30000);
    const onRefresh = () => loadCounts();
    window.addEventListener("stockflow:refresh-badges", onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("stockflow:refresh-badges", onRefresh);
    };
  }, [location.pathname]);

  const toggleBell = async () => {
    const next = !bellOpen;
    setBellOpen(next);
    if (next) {
      try {
        const res = await getNotifications();
        setRecentNotifs(res.data.slice(0, 8));
      } catch {
        setRecentNotifs([]);
      }
    }
  };

  const handleNotifClick = async (n) => {
    try {
      if (!n.read) {
        await markNotificationRead(n.id);
        loadCounts();
      }
    } catch {
      // ignore
    }
    setBellOpen(false);
    navigate(n.purchaseOrderId ? "/purchase-orders" : "/alerts");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-mark">
              <Boxes size={19} />
            </div>
            <div className="brand-name">
              Stock<span>Flow</span>
            </div>
          </div>
          <button className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
            <X size={20} />
          </button>
        </div>

        <p className="nav-section-label">MAIN MENU</p>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badge = item.badgeKey ? counts[item.badgeKey] : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {badge > 0 && <span className="nav-badge">{badge}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            <Settings size={18} />
            <span>Settings</span>
          </NavLink>
          <button className="nav-link logout-btn" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-toggle" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu size={19} />
            </button>
            <div>
              <h1 className="topbar-title">{meta.title}</h1>
              <p className="topbar-subtitle">{meta.subtitle}</p>
            </div>
          </div>

          <div className="topbar-right">
            <div style={{ position: "relative" }}>
              <button className="icon-btn" onClick={toggleBell} aria-label="Notifications">
                <Bell size={18} />
                {counts.unread > 0 && <span className="dot-badge">{counts.unread > 9 ? "9+" : counts.unread}</span>}
              </button>

              {bellOpen && (
                <div className="notif-popover">
                  <div className="notif-popover-header">
                    <span>Notifications</span>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setBellOpen(false);
                        navigate("/alerts");
                      }}
                    >
                      View all
                    </button>
                  </div>
                  <div className="notif-popover-list">
                    {recentNotifs.length === 0 ? (
                      <div style={{ padding: 20, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>
                        No notifications yet
                      </div>
                    ) : (
                      recentNotifs.map((n) => (
                        <div
                          key={n.id}
                          className="notif-popover-item"
                          style={{ background: n.read ? "#fff" : "#f7f5ff" }}
                          onClick={() => handleNotifClick(n)}
                        >
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{n.title}</div>
                          <p>{n.message}</p>
                          <p style={{ fontSize: 11, marginTop: 4 }}>{formatDateTime(n.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="user-chip" onClick={() => navigate("/settings")} title="Account settings">
              <div className="avatar">{(user?.fullName || "U").charAt(0).toUpperCase()}</div>
              <div className="user-meta">
                <span className="user-name">{user?.fullName || "User"}</span>
                <span className="user-role">{user?.role || "EMPLOYEE"}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
