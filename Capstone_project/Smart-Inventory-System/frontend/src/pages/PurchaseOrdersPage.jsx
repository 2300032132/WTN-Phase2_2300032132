import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, CheckCircle2, XCircle, PackageCheck, Trash2, ShoppingCart, Info } from "lucide-react";
import {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  createPurchaseOrder,
  deletePurchaseOrder,
  extractErrorMessage,
  getProducts,
  getPurchaseOrderViews,
  getSuppliers,
  getWarehouses,
  receivePurchaseOrder,
} from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  ConfirmDialog,
  EmptyState,
  Loader,
  Modal,
  OrderStatusBadge,
} from "../components/UI";
import { formatCurrency, formatDateTime } from "../utils/format";

const STATUS_TABS = ["ALL", "PENDING", "APPROVED", "RECEIVED", "CANCELLED"];

export default function PurchaseOrdersPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    supplierId: "",
    productId: "",
    warehouseId: "",
    quantity: 10,
    unitPrice: "",
    remarks: "",
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actingId, setActingId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [poRes, prodRes, supRes, whRes] = await Promise.all([
        getPurchaseOrderViews(),
        getProducts(),
        getSuppliers(),
        getWarehouses(),
      ]);
      setOrders(poRes.data);
      setProducts(prodRes.data);
      setSuppliers(supRes.data);
      setWarehouses(whRes.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load purchase orders"));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => { loadData(); }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  // Pre-fill modal when redirected from Low Stock Alert / Dashboard
  useEffect(() => {
    const pid = searchParams.get("productId");
    const qty = searchParams.get("qty");
    if (pid && products.length > 0) {
      const prod = products.find((p) => String(p.id) === String(pid));
      const timer = setTimeout(() => {
        setForm((prev) => ({
          ...prev,
          productId: pid,
          warehouseId: prod?.defaultWarehouseId ? String(prod.defaultWarehouseId) : "",
          quantity: qty ? Number(qty) : 10,
          unitPrice: prod?.price ?? "",
          remarks: prod ? `Replenishment order for low-stock item ${prod.name}` : "",
        }));
        setModalOpen(true);
        setSearchParams({}, { replace: true });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [searchParams, products, setSearchParams]);

  const handleProductSelect = (productId) => {
    const prod = products.find((p) => String(p.id) === String(productId));
    setForm((prev) => ({
      ...prev,
      productId,
      unitPrice: prod ? prod.price : "",
      warehouseId: prod?.defaultWarehouseId ? String(prod.defaultWarehouseId) : prev.warehouseId,
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createPurchaseOrder({
        supplierId: Number(form.supplierId),
        productId: Number(form.productId),
        warehouseId: form.warehouseId ? Number(form.warehouseId) : null,
        quantity: Number(form.quantity),
        unitPrice: form.unitPrice !== "" ? Number(form.unitPrice) : null,
        remarks: form.remarks.trim() || null,
      });
      toast.success("Purchase order created in PENDING status. Inventory is unchanged until goods are received.");
      setModalOpen(false);
      setForm({ supplierId: "", productId: "", warehouseId: "", quantity: 10, unitPrice: "", remarks: "" });
      loadData();
      window.dispatchEvent(new Event("stockflow:refresh-badges"));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (id, action, successMsg) => {
    setActingId(id);
    try {
      await action(id);
      toast.success(successMsg);
      loadData();
      window.dispatchEvent(new Event("stockflow:refresh-badges"));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActingId(null);
    }
  };

  const handleDelete = async () => {
    try {
      await deletePurchaseOrder(deleteTarget.id);
      toast.success("Purchase order deleted");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const filtered = orders.filter((o) => statusFilter === "ALL" || o.status === statusFilter);
  const estTotal = (Number(form.quantity || 0) * Number(form.unitPrice || 0)) || 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Purchase Orders</h2>
          <p>{orders.length} order(s) across all workflow stages</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Create Purchase Order
        </button>
      </div>

      <div className="alert-banner info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Inventory Integrity Rule:</strong> Creating or approving a purchase order does{" "}
          <strong>not</strong> change product stock. Stock increases atomically only when goods are marked{" "}
          <strong>Received</strong>, which records an INWARD stock movement and auto-resolves low-stock alerts.
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="tabs">
            {STATUS_TABS.map((s) => (
              <button key={s} className={`tab-btn ${statusFilter === s ? "active" : ""}`} onClick={() => setStatusFilter(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <Loader text="Loading purchase orders..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No purchase orders found"
            description="Create a purchase order to restock low-stock items from your suppliers."
            action={<button className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={15} /> Create Order</button>}
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Product</th>
                  <th>Supplier</th>
                  <th>Qty</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Order Date</th>
                  <th>Workflow Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <div className="td-strong mono">{o.orderNumber}</div>
                      {o.warehouseName && <div className="td-muted">{o.warehouseName}</div>}
                    </td>
                    <td>
                      <div className="td-strong">{o.productName}</div>
                      <div className="td-muted mono">{o.productSku}</div>
                    </td>
                    <td>{o.supplierName}</td>
                    <td className="td-strong">{o.quantity}</td>
                    <td>{formatCurrency(o.totalAmount)}</td>
                    <td><OrderStatusBadge status={o.status} /></td>
                    <td className="td-muted">{formatDateTime(o.orderDate)}</td>
                    <td>
                      <div className="row-actions">
                        {o.status === "PENDING" && isAdmin && (
                          <>
                            <button
                              className="btn btn-primary btn-sm"
                              disabled={actingId === o.id}
                              onClick={() => runAction(o.id, approvePurchaseOrder, `Order ${o.orderNumber} approved.`)}
                            >
                              <CheckCircle2 size={13} /> Approve
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              disabled={actingId === o.id}
                              onClick={() => runAction(o.id, cancelPurchaseOrder, `Order ${o.orderNumber} cancelled.`)}
                            >
                              <XCircle size={13} /> Cancel
                            </button>
                          </>
                        )}
                        {o.status === "APPROVED" && (
                          <>
                            <button
                              className="btn btn-success btn-sm"
                              disabled={actingId === o.id}
                              onClick={() =>
                                runAction(
                                  o.id,
                                  receivePurchaseOrder,
                                  `Goods received for ${o.orderNumber}. Stock replenished via INWARD movement!`
                                )
                              }
                            >
                              <PackageCheck size={13} /> Mark Received
                            </button>
                            {isAdmin && (
                              <button
                                className="btn btn-secondary btn-sm"
                                disabled={actingId === o.id}
                                onClick={() => runAction(o.id, cancelPurchaseOrder, `Order ${o.orderNumber} cancelled.`)}
                              >
                                <XCircle size={13} /> Cancel
                              </button>
                            )}
                          </>
                        )}
                        {o.status !== "RECEIVED" && isAdmin && (
                          <button className="btn-icon danger" title="Delete order" onClick={() => setDeleteTarget(o)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                        {o.status === "RECEIVED" && (
                          <span className="td-muted">Received {o.receivedDate ? formatDateTime(o.receivedDate) : ""}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Purchase Order"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" type="submit" form="po-form" disabled={saving}>
              {saving ? "Creating..." : "Submit Order (PENDING)"}
            </button>
          </>
        }
      >
        <form id="po-form" onSubmit={handleCreate} className="form-grid">
          <div className="form-group">
            <label>Supplier *</label>
            <select className="form-control" required value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
              <option value="">Select supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Product *</label>
            <select className="form-control" required value={form.productId} onChange={(e) => handleProductSelect(e.target.value)}>
              <option value="">Select product</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.sku}) — Stock: {p.quantity}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Destination Warehouse</label>
            <select className="form-control" value={form.warehouseId} onChange={(e) => setForm({ ...form, warehouseId: e.target.value })}>
              <option value="">General Inventory</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.location})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Order Quantity *</label>
            <input type="number" min="1" required className="form-control" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Unit Price (INR)</label>
            <input type="number" min="0" step="0.01" className="form-control" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
          </div>
          <div className="form-group" style={{ justifyContent: "center" }}>
            <div className="detail-item">
              <div className="detail-label">Estimated Total</div>
              <div className="detail-value">{formatCurrency(estTotal)}</div>
            </div>
          </div>
          <div className="form-group full">
            <label>Remarks</label>
            <textarea rows={2} className="form-control" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Delivery instructions or notes" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Purchase Order"
        message={`Delete purchase order ${deleteTarget?.orderNumber}?`}
      />
    </div>
  );
}
