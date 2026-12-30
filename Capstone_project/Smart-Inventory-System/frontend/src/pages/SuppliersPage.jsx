import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, Eye, Truck } from "lucide-react";
import {
  createSupplier,
  deleteSupplier,
  extractErrorMessage,
  getPurchaseOrders,
  getSuppliers,
  updateSupplier,
} from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ConfirmDialog, EmptyState, Loader, Modal } from "../components/UI";

const EMPTY_FORM = { name: "", contactPerson: "", email: "", phone: "", address: "", notes: "" };

export default function SuppliersPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [suppliers, setSuppliers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailSupplier, setDetailSupplier] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [supRes, poRes] = await Promise.all([getSuppliers(), getPurchaseOrders()]);
      setSuppliers(supRes.data);
      setOrders(poRes.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load suppliers"));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => { loadData(); }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const filtered = suppliers.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name?.toLowerCase().includes(q) ||
      s.contactPerson?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q)
    );
  });

  const orderCountFor = (supplierId) => orders.filter((o) => o.supplierId === supplierId).length;

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (s) => {
    setEditing(s);
    setForm({
      name: s.name || "",
      contactPerson: s.contactPerson || "",
      email: s.email || "",
      phone: s.phone || "",
      address: s.address || "",
      notes: s.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateSupplier(editing.id, form);
        toast.success("Supplier updated successfully");
      } else {
        await createSupplier(form);
        toast.success("Supplier added successfully");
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
      await deleteSupplier(deleteTarget.id);
      toast.success("Supplier deleted");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Suppliers</h2>
          <p>{suppliers.length} supplier(s) registered</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Supplier
          </button>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by supplier, contact, or email..." />
          </div>
        </div>

        {loading ? (
          <Loader text="Loading suppliers..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No suppliers found"
            description="Register suppliers so you can create purchase orders and replenish inventory."
            action={isAdmin && <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Supplier</button>}
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Contact Person</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Purchase Orders</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="td-strong">{s.name}</div>
                      {s.address && <div className="td-muted">{s.address}</div>}
                    </td>
                    <td>{s.contactPerson || "—"}</td>
                    <td>{s.email || "—"}</td>
                    <td>{s.phone || "—"}</td>
                    <td><span className="badge badge-info">{orderCountFor(s.id)} order(s)</span></td>
                    <td>
                      <div className="row-actions">
                        <button className="btn-icon" onClick={() => setDetailSupplier(s)} title="View details">
                          <Eye size={15} />
                        </button>
                        {isAdmin && (
                          <>
                            <button className="btn-icon" onClick={() => openEdit(s)} title="Edit supplier">
                              <Pencil size={15} />
                            </button>
                            <button className="btn-icon danger" onClick={() => setDeleteTarget(s)} title="Delete supplier">
                              <Trash2 size={15} />
                            </button>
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
        title={editing ? "Edit Supplier" : "Add Supplier"}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" type="submit" form="supplier-form" disabled={saving}>
              {saving ? "Saving..." : editing ? "Update Supplier" : "Create Supplier"}
            </button>
          </>
        }
      >
        <form id="supplier-form" onSubmit={handleSave} className="form-grid">
          <div className="form-group">
            <label>Company Name *</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Contact Person</label>
            <input className="form-control" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="form-group full">
            <label>Address</label>
            <input className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="form-group full">
            <label>Notes</label>
            <textarea rows={2} className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </form>
      </Modal>

      <Modal open={!!detailSupplier} onClose={() => setDetailSupplier(null)} title={detailSupplier?.name || "Supplier Details"}>
        {detailSupplier && (
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Contact Person</div><div className="detail-value">{detailSupplier.contactPerson || "—"}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{detailSupplier.email || "—"}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{detailSupplier.phone || "—"}</div></div>
            <div className="detail-item"><div className="detail-label">Purchase Orders</div><div className="detail-value">{orderCountFor(detailSupplier.id)}</div></div>
            <div className="detail-item" style={{ gridColumn: "1 / -1" }}><div className="detail-label">Address</div><div className="detail-value">{detailSupplier.address || "—"}</div></div>
            {detailSupplier.notes && (
              <div className="detail-item" style={{ gridColumn: "1 / -1" }}><div className="detail-label">Notes</div><div className="detail-value">{detailSupplier.notes}</div></div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Supplier"
        message={`Delete supplier "${deleteTarget?.name}"? Suppliers linked to purchase orders cannot be deleted.`}
      />
    </div>
  );
}
