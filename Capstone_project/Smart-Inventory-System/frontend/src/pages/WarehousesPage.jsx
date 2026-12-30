import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, Eye, Warehouse as WarehouseIcon, MapPin } from "lucide-react";
import {
  createWarehouse,
  deleteWarehouse,
  extractErrorMessage,
  getInventoryByWarehouse,
  getProducts,
  getWarehouses,
  updateWarehouse,
} from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ConfirmDialog, EmptyState, Loader, Modal } from "../components/UI";

const EMPTY_FORM = { name: "", location: "", managerName: "", contactNumber: "", capacity: "", active: true };

export default function WarehousesPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailWh, setDetailWh] = useState(null);
  const [whInventory, setWhInventory] = useState([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [whRes, prodRes] = await Promise.all([getWarehouses(), getProducts()]);
      setWarehouses(whRes.data);
      setProducts(prodRes.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load warehouses"));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => { loadData(); }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const filtered = warehouses.filter((w) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return w.name?.toLowerCase().includes(q) || w.location?.toLowerCase().includes(q);
  });

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (w) => {
    setEditing(w);
    setForm({
      name: w.name || "",
      location: w.location || "",
      managerName: w.managerName || "",
      contactNumber: w.contactNumber || "",
      capacity: w.capacity ?? "",
      active: w.active !== false,
    });
    setModalOpen(true);
  };

  const openDetails = async (w) => {
    setDetailWh(w);
    try {
      const res = await getInventoryByWarehouse(w.id);
      setWhInventory(res.data);
    } catch {
      setWhInventory([]);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, capacity: form.capacity !== "" ? Number(form.capacity) : null };
      if (editing) {
        await updateWarehouse(editing.id, payload);
        toast.success("Warehouse updated successfully");
      } else {
        await createWarehouse(payload);
        toast.success("Warehouse added successfully");
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteWarehouse(deleteTarget.id);
      toast.success("Warehouse deleted");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const getProductName = (id) => products.find((p) => p.id === id)?.name || `Product #${id}`;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Warehouses</h2>
          <p>{warehouses.length} storage facility(s) registered</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Warehouse
          </button>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by warehouse name or location..." />
          </div>
        </div>

        {loading ? (
          <Loader text="Loading warehouses..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={WarehouseIcon}
            title="No warehouses found"
            description="Add your warehouse locations to track stock movements and balances."
            action={isAdmin && <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Warehouse</button>}
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Warehouse</th>
                  <th>Location</th>
                  <th>Manager</th>
                  <th>Contact</th>
                  <th>Capacity</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => (
                  <tr key={w.id}>
                    <td className="td-strong">{w.name}</td>
                    <td><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><MapPin size={14} color="#6355d8" /> {w.location}</span></td>
                    <td>{w.managerName || "—"}</td>
                    <td>{w.contactNumber || "—"}</td>
                    <td>{w.capacity ? `${w.capacity.toLocaleString()} units` : "—"}</td>
                    <td>
                      <span className={`badge ${w.active !== false ? "badge-success" : "badge-neutral"}`}>
                        {w.active !== false ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="btn-icon" onClick={() => openDetails(w)} title="View warehouse inventory"><Eye size={15} /></button>
                        {isAdmin && (
                          <>
                            <button className="btn-icon" onClick={() => openEdit(w)} title="Edit warehouse"><Pencil size={15} /></button>
                            <button className="btn-icon danger" onClick={() => setDeleteTarget(w)} title="Delete warehouse"><Trash2 size={15} /></button>
                          </>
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
        title={editing ? "Edit Warehouse" : "Add Warehouse"}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" type="submit" form="wh-form" disabled={saving}>
              {saving ? "Saving..." : editing ? "Update Warehouse" : "Create Warehouse"}
            </button>
          </>
        }
      >
        <form id="wh-form" onSubmit={handleSave} className="form-grid">
          <div className="form-group">
            <label>Warehouse Name *</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Location *</label>
            <input className="form-control" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City, State" />
          </div>
          <div className="form-group">
            <label>Manager Name</label>
            <input className="form-control" value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Contact Number</label>
            <input className="form-control" value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Capacity (units)</label>
            <input type="number" min="0" className="form-control" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </div>
          <div className="form-group" style={{ justifyContent: "center" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 18 }}>
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Warehouse is Active
            </label>
          </div>
        </form>
      </Modal>

      <Modal open={!!detailWh} onClose={() => setDetailWh(null)} title={detailWh?.name || "Warehouse Details"} size="lg">
        {detailWh && (
          <>
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Location</div><div className="detail-value">{detailWh.location}</div></div>
              <div className="detail-item"><div className="detail-label">Manager</div><div className="detail-value">{detailWh.managerName || "—"}</div></div>
              <div className="detail-item"><div className="detail-label">Contact</div><div className="detail-value">{detailWh.contactNumber || "—"}</div></div>
              <div className="detail-item"><div className="detail-label">Capacity</div><div className="detail-value">{detailWh.capacity ? `${detailWh.capacity} units` : "—"}</div></div>
            </div>
            <h4 style={{ marginBottom: 10 }}>Stored Inventory Balances</h4>
            {whInventory.length === 0 ? (
              <p className="td-muted">No warehouse-specific stock movements recorded here yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Product</th><th>Quantity</th><th>Bin</th></tr></thead>
                  <tbody>
                    {whInventory.map((item) => (
                      <tr key={item.id}>
                        <td className="td-strong">{getProductName(item.productId)}</td>
                        <td className="td-strong">{item.quantity}</td>
                        <td className="td-muted">{item.binLocation || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Warehouse"
        message={`Delete warehouse "${deleteTarget?.name}" at ${deleteTarget?.location}?`}
      />
    </div>
  );
}
