import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ArrowDownUp } from "lucide-react";
import {
  extractErrorMessage,
  getProducts,
  getStockMovementViews,
  getWarehouses,
  recordStockMovement,
} from "../api";
import { useToast } from "../context/ToastContext";
import { EmptyState, Loader } from "../components/UI";
import { formatDateTime } from "../utils/format";

export default function StockMovementsPage() {
  const toast = useToast();

  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [movementType, setMovementType] = useState("INWARD");
  const [form, setForm] = useState({
    productId: "",
    warehouseId: "",
    quantity: "",
    referenceNumber: "",
    remarks: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [movRes, prodRes, whRes] = await Promise.all([
        getStockMovementViews(),
        getProducts(),
        getWarehouses(),
      ]);
      setMovements(movRes.data);
      setProducts(prodRes.data);
      setWarehouses(whRes.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load stock movements"));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => { loadData(); }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const selectedProduct = products.find((p) => String(p.id) === String(form.productId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const qty = Number(form.quantity);
    if (!form.productId || qty <= 0) {
      toast.error("Please select a product and enter a valid quantity greater than zero.");
      return;
    }
    setSubmitting(true);
    try {
      await recordStockMovement({
        productId: Number(form.productId),
        warehouseId: form.warehouseId ? Number(form.warehouseId) : null,
        movementType,
        quantity: qty,
        referenceNumber: form.referenceNumber.trim() || null,
        remarks: form.remarks.trim() || null,
      });
      toast.success(`Stock ${movementType.toLowerCase()} recorded successfully.`);
      setForm({ productId: "", warehouseId: "", quantity: "", referenceNumber: "", remarks: "" });
      loadData();
      window.dispatchEvent(new Event("stockflow:refresh-badges"));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = movements.filter((m) => typeFilter === "ALL" || m.movementType === typeFilter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Stock Inward &amp; Outward</h2>
          <p>Transactional inventory adjustments with automatic low-stock threshold alerts</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Record Stock Movement</h3>
            <p className="card-subtitle">All updates execute atomically; outward stock cannot exceed available quantity</p>
          </div>
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${movementType === "INWARD" ? "active" : ""}`}
              onClick={() => setMovementType("INWARD")}
            >
              Stock Inward (+)
            </button>
            <button
              type="button"
              className={`tab-btn ${movementType === "OUTWARD" ? "active" : ""}`}
              onClick={() => setMovementType("OUTWARD")}
            >
              Stock Outward (−)
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label>Product *</label>
            <select
              className="form-control"
              required
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
            >
              <option value="">Select a product</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — Available: {p.quantity}
                </option>
              ))}
            </select>
            {selectedProduct && (
              <span className="form-hint">
                Current stock: <strong>{selectedProduct.quantity}</strong> • Min threshold:{" "}
                <strong>{selectedProduct.minStockLevel}</strong>
              </span>
            )}
          </div>

          <div className="form-group">
            <label>Warehouse (Optional)</label>
            <select
              className="form-control"
              value={form.warehouseId}
              onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}
            >
              <option value="">General Inventory</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name} — {w.location}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Quantity *</label>
            <input
              type="number"
              min="1"
              required
              className="form-control"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              placeholder="Enter units"
            />
          </div>

          <div className="form-group">
            <label>Reference Number</label>
            <input
              className="form-control"
              value={form.referenceNumber}
              onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
              placeholder="e.g. INV-1024 or DISP-08"
            />
          </div>

          <div className="form-group full">
            <label>Remarks</label>
            <input
              className="form-control"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Reason or delivery notes"
            />
          </div>

          <div className="form-group full" style={{ flexDirection: "row", justifyContent: "flex-end" }}>
            <button
              type="submit"
              className={`btn ${movementType === "INWARD" ? "btn-success" : "btn-primary"}`}
              disabled={submitting}
            >
              {movementType === "INWARD" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
              {submitting ? "Recording..." : `Record ${movementType === "INWARD" ? "Inward" : "Outward"}`}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Movement History</h3>
            <p className="card-subtitle">{filtered.length} transaction(s)</p>
          </div>
          <div className="tabs">
            {["ALL", "INWARD", "OUTWARD"].map((t) => (
              <button
                key={t}
                className={`tab-btn ${typeFilter === t ? "active" : ""}`}
                onClick={() => setTypeFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Loader text="Loading movement history..." />
        ) : filtered.length === 0 ? (
          <EmptyState icon={ArrowDownUp} title="No stock movements found" description="Record an inward or outward adjustment above." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Warehouse</th>
                  <th>Type</th>
                  <th>Quantity</th>
                  <th>Before → After</th>
                  <th>Reference / Remarks</th>
                  <th>Recorded By</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div className="td-strong">{m.productName}</div>
                      <div className="td-muted mono">{m.productSku}</div>
                    </td>
                    <td>{m.warehouseName || "General"}</td>
                    <td>
                      <span className={`badge ${m.movementType === "INWARD" ? "badge-success" : "badge-warning"}`}>
                        {m.movementType === "INWARD" ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                        {m.movementType}
                      </span>
                    </td>
                    <td className="td-strong">{m.quantity}</td>
                    <td>{m.previousQuantity ?? "—"} → <strong>{m.newQuantity ?? "—"}</strong></td>
                    <td>
                      {m.referenceNumber && <div className="mono">{m.referenceNumber}</div>}
                      <div className="td-muted">{m.remarks || "—"}</div>
                    </td>
                    <td className="td-muted">{m.performedBy || "system"}</td>
                    <td className="td-muted">{formatDateTime(m.createdAt)}</td>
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
