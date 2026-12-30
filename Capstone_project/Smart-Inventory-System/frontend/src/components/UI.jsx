import { X } from "lucide-react";

export function Modal({ open, onClose, title, size = "md", children, footer }) {
  if (!open) return null;
  const sizeClass = size === "sm" ? "modal-sm" : size === "lg" ? "modal-lg" : "";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal ${sizeClass}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = "Delete", loading = false }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title || "Confirm Action"}
      size="sm"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? "Processing..." : confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ color: "var(--text-muted)", lineHeight: 1.6 }}>{message}</p>
    </Modal>
  );
}

export function Loader({ text = "Loading..." }) {
  return (
    <div className="state-box">
      <div className="spinner" />
      <span>{text}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="state-box">
      {Icon && <Icon size={36} color="#9aa4b8" />}
      <h4>{title}</h4>
      {description && <p style={{ fontSize: 13, maxWidth: 380 }}>{description}</p>}
      {action}
    </div>
  );
}

export function StockStatusBadge({ quantity, minStockLevel }) {
  if (quantity === 0) return <span className="badge badge-danger">Out of Stock</span>;
  if (quantity <= minStockLevel) return <span className="badge badge-warning">Low Stock</span>;
  return <span className="badge badge-success">Available</span>;
}

export function OrderStatusBadge({ status }) {
  const s = (status || "").toUpperCase();
  const map = {
    PENDING: "badge-warning",
    APPROVED: "badge-info",
    RECEIVED: "badge-success",
    CANCELLED: "badge-danger",
  };
  return <span className={`badge ${map[s] || "badge-neutral"}`}>{s}</span>;
}
