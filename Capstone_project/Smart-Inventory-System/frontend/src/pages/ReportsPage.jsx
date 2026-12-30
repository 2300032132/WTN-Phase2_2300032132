import { useEffect, useState } from "react";
import { Download, Package, IndianRupee, ArrowDownLeft, ArrowUpRight, AlertTriangle } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { extractErrorMessage, getReportsOverview } from "../api";
import { useToast } from "../context/ToastContext";
import { EmptyState, Loader, StockStatusBadge } from "../components/UI";
import { formatCurrency } from "../utils/format";

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    getReportsOverview()
      .then((res) => setReport(res.data))
      .catch((err) => toast.error(extractErrorMessage(err, "Failed to load reports")))
      .finally(() => setLoading(false));
  }, [toast]);

  const exportCsv = () => {
    if (!report?.productStockReport?.length) return;
    const headers = ["ID", "Name", "SKU", "Category", "Quantity", "Min Stock", "Unit Price", "Stock Value", "Status"];
    const rows = report.productStockReport.map((p) => [
      p.id,
      `"${String(p.name).replace(/"/g, '""')}"`,
      p.sku,
      `"${String(p.category).replace(/"/g, '""')}"`,
      p.quantity,
      p.minStockLevel,
      p.price,
      p.stockValue,
      p.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `stockflow-inventory-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Inventory report downloaded as CSV");
  };

  if (loading) return <Loader text="Generating live reports..." />;
  if (!report) return <EmptyState icon={Package} title="Report unavailable" description="Could not load analytics from the backend." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Reports &amp; Analytics</h2>
          <p>Computed live from products, stock movements, and purchase orders</p>
        </div>
        <button className="btn btn-primary" onClick={exportCsv} disabled={!report.productStockReport.length}>
          <Download size={15} /> Export CSV Report
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Inventory Value</span>
            <div className="stat-icon purple"><IndianRupee size={18} /></div>
          </div>
          <div className="stat-value" style={{ fontSize: 22 }}>{formatCurrency(report.totalInventoryValue)}</div>
          <span className="stat-hint">{report.totalUnits.toLocaleString()} units across {report.totalProducts} SKUs</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Stock Inward</span>
            <div className="stat-icon green"><ArrowDownLeft size={18} /></div>
          </div>
          <div className="stat-value">{report.totalInwardUnits.toLocaleString()}</div>
          <span className="stat-hint">Cumulative units received</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Stock Outward</span>
            <div className="stat-icon orange"><ArrowUpRight size={18} /></div>
          </div>
          <div className="stat-value">{report.totalOutwardUnits.toLocaleString()}</div>
          <span className="stat-hint">Cumulative units dispatched</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Purchase Order Spend</span>
            <div className="stat-icon blue"><IndianRupee size={18} /></div>
          </div>
          <div className="stat-value" style={{ fontSize: 22 }}>{formatCurrency(report.totalPurchaseOrderValue)}</div>
          <span className="stat-hint">{report.totalPurchaseOrders} total orders</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">14-Day Stock Movement Trend</h3>
              <p className="card-subtitle">Daily inward vs outward units</p>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.movementTrends} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11, fill: "#64708a" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64708a" }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="inward" name="Inward" stroke="#16a36a" fill="#d1fae5" strokeWidth={2} />
                <Area type="monotone" dataKey="outward" name="Outward" stroke="#d97706" fill="#fef3c7" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Inventory Value by Category</h3>
              <p className="card-subtitle">Monetary value of stock on hand (INR)</p>
            </div>
          </div>
          {report.categoryBreakdown.length === 0 ? (
            <EmptyState icon={Package} title="No category data" />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.categoryBreakdown} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: "#64708a" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64708a" }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Bar dataKey="totalValue" name="Stock Value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Purchase Order Summary</h3>
            <p className="card-subtitle">Order count, total units, and value by status</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Status</th><th>Orders</th><th>Total Quantity</th><th>Total Amount</th></tr></thead>
            <tbody>
              {report.orderStatusBreakdown.map((row) => (
                <tr key={row.status}>
                  <td className="td-strong">{row.status}</td>
                  <td>{row.count}</td>
                  <td>{row.totalQuantity}</td>
                  <td>{formatCurrency(row.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Product-Wise Stock Report</h3>
            <p className="card-subtitle">
              {report.lowStockCount} low stock • {report.outOfStockCount} out of stock
            </p>
          </div>
          {report.lowStockCount > 0 && (
            <span className="badge badge-warning"><AlertTriangle size={12} /> {report.lowStockCount} Need Restock</span>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Min Threshold</th>
                <th>Unit Price</th>
                <th>Stock Value</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {report.productStockReport.length === 0 ? (
                <tr><td colSpan="8" style={{ textAlign: "center", color: "var(--text-muted)" }}>No products available.</td></tr>
              ) : (
                report.productStockReport.map((p) => (
                  <tr key={p.id}>
                    <td className="td-strong">{p.name}</td>
                    <td className="mono">{p.sku}</td>
                    <td>{p.category}</td>
                    <td className="td-strong">{p.quantity}</td>
                    <td className="td-muted">{p.minStockLevel}</td>
                    <td>{formatCurrency(p.price)}</td>
                    <td className="td-strong">{formatCurrency(p.stockValue)}</td>
                    <td><StockStatusBadge quantity={p.quantity} minStockLevel={p.minStockLevel} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
