import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCheck, CheckCircle2, ShoppingCart, Bell } from "lucide-react";
import {
  extractErrorMessage,
  getActiveAlerts,
  getLowStockProducts,
  getNotifications,
  getResolvedAlerts,
  markAllNotificationsRead,
  resolveAlert,
} from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { EmptyState, Loader, StockStatusBadge } from "../components/UI";
import { formatDateTime } from "../utils/format";

export default function AlertsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState("low-stock");
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [resolvedAlerts, setResolvedAlerts] = useState([]);
  const [allNotifs, setAllNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [lsRes, actRes, resRes, allRes] = await Promise.all([
        getLowStockProducts(),
        getActiveAlerts(),
        getResolvedAlerts(),
        getNotifications(),
      ]);
      setLowStockProducts(lsRes.data);
      setActiveAlerts(actRes.data);
      setResolvedAlerts(resRes.data);
      setAllNotifs(allRes.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load alerts"));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      toast.success("All notifications marked as read");
      loadData();
      window.dispatchEvent(new Event("stockflow:refresh-badges"));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleResolve = async (id) => {
    try {
      await resolveAlert(id);
      toast.success("Alert marked as resolved");
      loadData();
      window.dispatchEvent(new Event("stockflow:refresh-badges"));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Low Stock Alerts &amp; Notifications</h2>
          <p>
            {lowStockProducts.length} low-stock product(s) • {activeAlerts.length} active alert(s)
          </p>
        </div>
        <button className="btn btn-secondary" onClick={handleMarkAllRead}>
          <CheckCheck size={15} /> Mark All Read
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="tabs">
            <button className={`tab-btn ${tab === "low-stock" ? "active" : ""}`} onClick={() => setTab("low-stock")}>
              Low Stock Items ({lowStockProducts.length})
            </button>
            <button className={`tab-btn ${tab === "active" ? "active" : ""}`} onClick={() => setTab("active")}>
              Active Alerts ({activeAlerts.length})
            </button>
            <button className={`tab-btn ${tab === "resolved" ? "active" : ""}`} onClick={() => setTab("resolved")}>
              Resolved ({resolvedAlerts.length})
            </button>
            <button className={`tab-btn ${tab === "log" ? "active" : ""}`} onClick={() => setTab("log")}>
              All Notifications ({allNotifs.length})
            </button>
          </div>
        </div>

        {loading ? (
          <Loader text="Loading alerts..." />
        ) : tab === "low-stock" ? (
          lowStockProducts.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All products are well stocked"
              description="No product is currently at or below its minimum stock threshold."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Stock Health</th>
                    <th>Status</th>
                    <th>Suggested Qty</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockProducts.map((p) => {
                    const pct = p.minStockLevel > 0 ? Math.min(100, Math.round((p.quantity / p.minStockLevel) * 100)) : 0;
                    const suggested = Math.max(10, p.minStockLevel * 2 - p.quantity);
                    return (
                      <tr key={p.id}>
                        <td className="td-strong">{p.name}</td>
                        <td className="mono">{p.sku}</td>
                        <td style={{ minWidth: 180 }}>
                          <div style={{ fontSize: 12.5 }}>
                            <strong>{p.quantity}</strong> / {p.minStockLevel} min units
                          </div>
                          <div className="stock-bar">
                            <div
                              className="stock-bar-fill"
                              style={{
                                width: `${pct}%`,
                                background: p.quantity === 0 ? "var(--danger)" : "var(--warning)",
                              }}
                            />
                          </div>
                        </td>
                        <td><StockStatusBadge quantity={p.quantity} minStockLevel={p.minStockLevel} /></td>
                        <td className="td-strong">{suggested} units</td>
                        <td>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => navigate(`/purchase-orders?productId=${p.id}&qty=${suggested}`)}
                          >
                            <ShoppingCart size={13} /> Create PO
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          (() => {
            const list = tab === "active" ? activeAlerts : tab === "resolved" ? resolvedAlerts : allNotifs;
            if (list.length === 0) {
              return <EmptyState icon={Bell} title="No notifications here" description="Events will appear automatically as inventory and orders change." />;
            }
            return list.map((n) => (
              <div key={n.id} className={`alert-item ${!n.read ? "unread" : ""}`}>
                <div className="alert-item-left">
                  <div
                    className={`stat-icon ${
                      n.severity === "CRITICAL"
                        ? "red"
                        : n.severity === "WARNING"
                        ? "orange"
                        : n.severity === "SUCCESS"
                        ? "green"
                        : "blue"
                    }`}
                  >
                    {n.severity === "SUCCESS" ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{n.title}</div>
                    <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 2 }}>{n.message}</p>
                    <div className="alert-meta">
                      <span className="badge badge-neutral">{n.type}</span>
                      <span>{formatDateTime(n.createdAt)}</span>
                      {n.resolved && <span className="badge badge-success">Resolved</span>}
                    </div>
                  </div>
                </div>
                <div className="row-actions">
                  {n.productId && !n.resolved && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        navigate(`/purchase-orders?productId=${n.productId}&qty=${Math.max(10, (n.minStockLevel || 10) * 2 - (n.currentStock || 0))}`)
                      }
                    >
                      <ShoppingCart size={13} /> Order
                    </button>
                  )}
                  {isAdmin && !n.resolved && (
                    <button className="btn btn-secondary btn-sm" onClick={() => handleResolve(n.id)}>
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ));
          })()
        )}
      </div>
    </div>
  );
}
