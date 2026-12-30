import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Warehouse,
  Truck,
  AlertTriangle,
  ShoppingCart,
  IndianRupee,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { extractErrorMessage, getDashboardSummary } from "../api";
import { EmptyState, Loader, StockStatusBadge } from "../components/UI";
import { formatCurrency, formatDateTime } from "../utils/format";

const PIE_COLORS = ["#f59e0b", "#3b82f6", "#16a36a", "#dc3545"];

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getDashboardSummary();
      setSummary(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load dashboard data. Please check backend connection."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getDashboardSummary()
      .then((res) => {
        if (active) {
          setSummary(res.data);
          setError("");
        }
      })
      .catch((err) => {
        if (active) {
          setError(extractErrorMessage(err, "Unable to load dashboard data. Please check backend connection."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (loading) return <Loader text="Loading live dashboard data..." />;

  if (error) {
    return (
      <div className="card">
        <div className="alert-banner error" style={{ marginBottom: 14 }}>
          <AlertTriangle size={18} />
          <div>
            <strong>Dashboard Connection Error</strong>
            <div style={{ marginTop: 2 }}>{error}</div>
          </div>
        </div>
        <button className="btn btn-primary" onClick={loadData}>
          <RefreshCw size={15} /> Retry Connection
        </button>
      </div>
    );
  }

  const orderPieData = (summary?.orderStatusBreakdown || []).filter((o) => o.count > 0);
  const categoryData = summary?.categoryBreakdown || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Inventory Overview</h2>
          <p>Live metrics fetched directly from the MySQL inventory database</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary btn-sm" onClick={loadData}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate("/purchase-orders")}>
            <ShoppingCart size={14} /> New Purchase Order
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Products</span>
            <div className="stat-icon purple"><Package size={19} /></div>
          </div>
          <div className="stat-value">{summary.totalProducts}</div>
          <span className="stat-hint">{summary.totalStockUnits.toLocaleString()} total units in stock</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Inventory Value</span>
            <div className="stat-icon blue"><IndianRupee size={19} /></div>
          </div>
          <div className="stat-value" style={{ fontSize: 22 }}>{formatCurrency(summary.totalInventoryValue)}</div>
          <span className="stat-hint">{summary.totalCategories} active categories</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Warehouses</span>
            <div className="stat-icon blue"><Warehouse size={19} /></div>
          </div>
          <div className="stat-value">{summary.totalWarehouses}</div>
          <span className="stat-hint">{summary.totalSuppliers} registered suppliers</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Low Stock Items</span>
            <div className="stat-icon orange"><AlertTriangle size={19} /></div>
          </div>
          <div className="stat-value">{summary.lowStockCount}</div>
          <span className="stat-hint">{summary.outOfStockCount} out of stock</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Purchase Orders</span>
            <div className="stat-icon green"><ShoppingCart size={19} /></div>
          </div>
          <div className="stat-value">{summary.totalPurchaseOrders}</div>
          <span className="stat-hint">{summary.pendingOrdersCount} pending approval</span>
        </div>
      </div>

      <div className="grid-3-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Stock Units by Category</h3>
              <p className="card-subtitle">Total units across registered product categories</p>
            </div>
          </div>
          {categoryData.length === 0 ? (
            <EmptyState icon={Package} title="No category data yet" description="Add products to see category distribution." />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: "#64708a" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64708a" }} />
                  <Tooltip />
                  <Bar dataKey="totalQuantity" name="Units" fill="#6355d8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Purchase Order Status</h3>
              <p className="card-subtitle">Breakdown across workflow stages</p>
            </div>
          </div>
          {orderPieData.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="No purchase orders" description="Create a purchase order to view status metrics." />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orderPieData}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={55}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {orderPieData.map((entry, idx) => (
                      <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Low Stock Alerts</h3>
              <p className="card-subtitle">Products at or below minimum threshold</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/alerts")}>
              Manage Alerts
            </button>
          </div>
          {summary.lowStockProducts.length === 0 ? (
            <EmptyState icon={AlertTriangle} title="All stock levels healthy" description="No products are below their minimum stock threshold." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Stock / Min</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.lowStockProducts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="td-strong">{p.name}</div>
                        <div className="td-muted mono">{p.sku}</div>
                      </td>
                      <td>
                        <strong>{p.quantity}</strong> / {p.minStockLevel}
                      </td>
                      <td><StockStatusBadge quantity={p.quantity} minStockLevel={p.minStockLevel} /></td>
                      <td>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/purchase-orders?productId=${p.id}&qty=${Math.max(10, p.minStockLevel * 2 - p.quantity)}`)}
                        >
                          Order
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Stock Movements</h3>
              <p className="card-subtitle">
                Inward: {summary.totalInwardUnits} • Outward: {summary.totalOutwardUnits}
              </p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/stock-movements")}>
              View All
            </button>
          </div>
          {summary.recentMovements.length === 0 ? (
            <EmptyState icon={Truck} title="No movements recorded" description="Record inward or outward stock to build the audit trail." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Type</th>
                    <th>Qty</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recentMovements.slice(0, 6).map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="td-strong">{m.productName}</div>
                        <div className="td-muted">{m.warehouseName || "General"}</div>
                      </td>
                      <td>
                        <span className={`badge ${m.movementType === "INWARD" ? "badge-success" : "badge-warning"}`}>
                          {m.movementType === "INWARD" ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                          {m.movementType}
                        </span>
                      </td>
                      <td className="td-strong">{m.quantity}</td>
                      <td className="td-muted">{formatDateTime(m.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Recent Products</h3>
            <p className="card-subtitle">Latest products stored in the inventory database</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate("/products")}>
            View All Products
          </button>
        </div>
        {summary.recentProducts.length === 0 ? (
          <EmptyState icon={Package} title="No products found" description="Start by adding products from the Products page." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Min Level</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.recentProducts.map((product) => (
                  <tr key={product.id}>
                    <td className="td-strong">{product.name}</td>
                    <td className="mono">{product.sku}</td>
                    <td>{product.category || "—"}</td>
                    <td>{formatCurrency(product.price)}</td>
                    <td className="td-strong">{product.quantity}</td>
                    <td className="td-muted">{product.minStockLevel}</td>
                    <td>
                      <StockStatusBadge quantity={product.quantity} minStockLevel={product.minStockLevel} />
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
