import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, Eye, Tag, Package, ChevronLeft, ChevronRight } from "lucide-react";
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  extractErrorMessage,
  getCategories,
  getProductsPaged,
  getStockMovementsByProduct,
  getWarehouses,
  updateProduct,
} from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  ConfirmDialog,
  EmptyState,
  Loader,
  Modal,
  StockStatusBadge,
} from "../components/UI";
import { formatCurrency, formatDateTime } from "../utils/format";

const EMPTY_FORM = {
  name: "",
  sku: "",
  category: "",
  price: "",
  quantity: 0,
  minStockLevel: 5,
  defaultWarehouseId: "",
  description: "",
};

export default function ProductsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [pageData, setPageData] = useState({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0 });
  const [categories, setCategories] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("id");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);
  const [detailMovements, setDetailMovements] = useState([]);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCat, setNewCat] = useState({ name: "", description: "" });

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getProductsPaged({
        page,
        size: 10,
        sortBy,
        sortDir,
        search: search.trim() || undefined,
        category: categoryFilter !== "ALL" ? categoryFilter : undefined,
      });
      setPageData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to load products"));
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortDir, search, categoryFilter, toast]);

  const loadRefs = useCallback(async () => {
    try {
      const [catRes, whRes] = await Promise.all([getCategories(), getWarehouses()]);
      setCategories(catRes.data);
      setWarehouses(whRes.data);
    } catch {
      // ignore non-fatal ref load
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRefs();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadRefs]);

  useEffect(() => {
    const t = setTimeout(loadProducts, 200);
    return () => clearTimeout(t);
  }, [loadProducts]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name || "",
      sku: p.sku || "",
      category: p.category || "",
      price: p.price ?? "",
      quantity: p.quantity ?? 0,
      minStockLevel: p.minStockLevel ?? 0,
      defaultWarehouseId: p.defaultWarehouseId || "",
      description: p.description || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        quantity: Number(form.quantity),
        minStockLevel: Number(form.minStockLevel),
        defaultWarehouseId: form.defaultWarehouseId ? Number(form.defaultWarehouseId) : null,
      };
      if (editing) {
        await updateProduct(editing.id, payload);
        toast.success("Product updated successfully");
      } else {
        await createProduct(payload);
        toast.success("Product added successfully");
      }
      setModalOpen(false);
      loadProducts();
      loadRefs();
      window.dispatchEvent(new Event("stockflow:refresh-badges"));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct(deleteTarget.id);
      toast.success("Product deleted");
      setDeleteTarget(null);
      loadProducts();
      window.dispatchEvent(new Event("stockflow:refresh-badges"));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openDetails = async (p) => {
    setDetailProduct(p);
    try {
      const res = await getStockMovementsByProduct(p.id);
      setDetailMovements(res.data);
    } catch {
      setDetailMovements([]);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCat.name.trim()) return;
    try {
      await createCategory(newCat);
      toast.success("Category created");
      setNewCat({ name: "", description: "" });
      loadRefs();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await deleteCategory(id);
      toast.success("Category deleted");
      loadRefs();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Product Catalog</h2>
          <p>{pageData.totalElements} product(s) managed in inventory</p>
        </div>
        <div className="header-actions">
          {isAdmin && (
            <>
              <button className="btn btn-secondary" onClick={() => setCatModalOpen(true)}>
                <Tag size={15} /> Categories
              </button>
              <button className="btn btn-primary" onClick={openAdd}>
                <Plus size={16} /> Add Product
              </button>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search by product name or SKU..."
            />
          </div>
          <select
            className="select-inline"
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }}
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
          <select
            className="select-inline"
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(":");
              setSortBy(field);
              setSortDir(dir);
            }}
          >
            <option value="id:desc">Newest First</option>
            <option value="name:asc">Name (A–Z)</option>
            <option value="quantity:asc">Lowest Stock</option>
            <option value="quantity:desc">Highest Stock</option>
            <option value="price:desc">Highest Price</option>
          </select>
        </div>

        {loading ? (
          <Loader text="Loading products..." />
        ) : pageData.content.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products found"
            description="Try adjusting your filters or add a new product."
            action={isAdmin && <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Product</button>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Unit Price</th>
                    <th>Stock</th>
                    <th>Min Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageData.content.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="td-strong">{p.name}</div>
                        {p.description && <div className="td-muted">{p.description.slice(0, 46)}{p.description.length > 46 ? "…" : ""}</div>}
                      </td>
                      <td className="mono">{p.sku}</td>
                      <td>{p.category ? <span className="badge badge-purple">{p.category}</span> : "—"}</td>
                      <td>{formatCurrency(p.price)}</td>
                      <td className="td-strong">{p.quantity}</td>
                      <td className="td-muted">{p.minStockLevel}</td>
                      <td><StockStatusBadge quantity={p.quantity} minStockLevel={p.minStockLevel} /></td>
                      <td>
                        <div className="row-actions">
                          <button className="btn-icon" title="View details" onClick={() => openDetails(p)}>
                            <Eye size={15} />
                          </button>
                          {isAdmin && (
                            <>
                              <button className="btn-icon" title="Edit product" onClick={() => openEdit(p)}>
                                <Pencil size={15} />
                              </button>
                              <button className="btn-icon danger" title="Delete product" onClick={() => setDeleteTarget(p)}>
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

            <div className="pagination">
              <span>
                Page {pageData.page + 1} of {Math.max(pageData.totalPages, 1)} ({pageData.totalElements} items)
              </span>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={pageData.first}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={pageData.last}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Product" : "Add New Product"}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" form="product-form" type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Update Product" : "Create Product"}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSave} className="form-grid">
          <div className="form-group">
            <label>Product Name *</label>
            <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>SKU *</label>
            <input className="form-control" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="e.g. ELEC-001" />
          </div>
          <div className="form-group">
            <label>Category</label>
            <input
              list="category-options"
              className="form-control"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Select or type category"
            />
            <datalist id="category-options">
              {categories.map((c) => <option key={c.id} value={c.name} />)}
            </datalist>
          </div>
          <div className="form-group">
            <label>Default Warehouse</label>
            <select
              className="form-control"
              value={form.defaultWarehouseId}
              onChange={(e) => setForm({ ...form, defaultWarehouseId: e.target.value })}
            >
              <option value="">None specified</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.location})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Unit Price (INR) *</label>
            <input type="number" step="0.01" min="0" required className="form-control" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Current Quantity *</label>
            <input type="number" min="0" required className="form-control" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Minimum Stock Threshold *</label>
            <input type="number" min="0" required className="form-control" value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })} />
            <span className="form-hint">Alerts trigger when stock ≤ minimum threshold.</span>
          </div>
          <div className="form-group full">
            <label>Description</label>
            <textarea rows={3} className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </form>
      </Modal>

      {/* Product Detail Modal */}
      <Modal open={!!detailProduct} onClose={() => setDetailProduct(null)} title={detailProduct?.name || "Product Details"} size="lg">
        {detailProduct && (
          <>
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">SKU</div><div className="detail-value mono">{detailProduct.sku}</div></div>
              <div className="detail-item"><div className="detail-label">Category</div><div className="detail-value">{detailProduct.category || "—"}</div></div>
              <div className="detail-item"><div className="detail-label">Unit Price</div><div className="detail-value">{formatCurrency(detailProduct.price)}</div></div>
              <div className="detail-item"><div className="detail-label">Stock Value</div><div className="detail-value">{formatCurrency(detailProduct.price * detailProduct.quantity)}</div></div>
              <div className="detail-item"><div className="detail-label">Available Stock</div><div className="detail-value">{detailProduct.quantity} units</div></div>
              <div className="detail-item"><div className="detail-label">Min Threshold</div><div className="detail-value">{detailProduct.minStockLevel} units</div></div>
            </div>
            {detailProduct.description && (
              <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>{detailProduct.description}</p>
            )}
            <h4 style={{ marginBottom: 10 }}>Stock Movement History</h4>
            {detailMovements.length === 0 ? (
              <p className="td-muted">No stock movements recorded for this product yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Type</th><th>Qty</th><th>Before → After</th><th>Reference</th><th>Date</th></tr></thead>
                  <tbody>
                    {detailMovements.map((m) => (
                      <tr key={m.id}>
                        <td><span className={`badge ${m.movementType === "INWARD" ? "badge-success" : "badge-warning"}`}>{m.movementType}</span></td>
                        <td className="td-strong">{m.quantity}</td>
                        <td>{m.previousQuantity ?? "—"} → {m.newQuantity ?? "—"}</td>
                        <td className="mono">{m.referenceNumber || m.remarks || "—"}</td>
                        <td className="td-muted">{formatDateTime(m.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Modal>

      {/* Categories Manager Modal */}
      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title="Manage Categories">
        <form onSubmit={handleAddCategory} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input
            className="form-control"
            placeholder="New category name"
            value={newCat.name}
            onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
            required
          />
          <button className="btn btn-primary" type="submit">Add</button>
        </form>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th>Action</th></tr></thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="td-strong">{c.name}</td>
                  <td className="td-muted">{c.description || "—"}</td>
                  <td>
                    <button className="btn-icon danger" onClick={() => handleDeleteCategory(c.id)} title="Delete category">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.sku})? This action cannot be undone.`}
      />
    </div>
  );
}
