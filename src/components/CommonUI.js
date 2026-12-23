import React from "react";
import logoBrand from "../img/logo-web-large2.png";

const STATUS_CLASS_MAP = {
  Present: "hr-badge-success",
  Approved: "hr-badge-success",
  Paid: "hr-badge-success",
  Active: "hr-badge-success",
  Inside: "hr-badge-success",
  Settled: "hr-badge-success",
  Completed: "hr-badge-success",
  Pending: "hr-badge-warning",
  Draft: "hr-badge-warning",
  Preview: "hr-badge-warning",
  Partial: "hr-badge-warning",
  PartiallyPaid: "hr-badge-warning",
  Late: "hr-badge-warning",
  HalfDay: "hr-badge-warning",
  "Half Day": "hr-badge-warning",
  Recovering: "hr-badge-info",
  Disbursed: "hr-badge-info",
  WFH: "hr-badge-info",
  OnLeave: "hr-badge-info",
  "On Leave": "hr-badge-info",
  Superseded: "hr-badge-muted",
  Inactive: "hr-badge-muted",
  Cancelled: "hr-badge-muted",
  NotApplicable: "hr-badge-muted",
  None: "hr-badge-muted",
  Rejected: "hr-badge-danger",
  Absent: "hr-badge-danger",
  MissedPunch: "hr-badge-danger",
  Outside: "hr-badge-danger",
};

export function StatusBadge({ status }) {
  if (!status) return <span className="hr-badge hr-badge-muted">-</span>;
  const cls = STATUS_CLASS_MAP[status] || "hr-badge-primary";
  return <span className={`hr-badge ${cls}`}>{status}</span>;
}

export function Modal({ open, onClose, title, children, footer, large = false }) {
  if (!open) return null;
  return (
    <div className="hr-modal-backdrop" onClick={onClose}>
      <div
        className={`hr-modal-dialog${large ? " hr-modal-lg" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hr-modal-header">
          <h5>{title}</h5>
          <button
            type="button"
            className="btn btn-sm btn-light"
            onClick={onClose}
            aria-label="Close"
          >
            <i className="fa fa-times" />
          </button>
        </div>
        <div className="hr-modal-body">{children}</div>
        {footer ? <div className="hr-modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Pagination({ page = 1, totalPages = 1, total = 0, onPageChange }) {
  if (!totalPages || totalPages <= 1) {
    return total > 0 ? (
      <div className="hr-pagination">
        <small className="text-muted">Total records: {total}</small>
      </div>
    ) : null;
  }

  return (
    <div className="hr-pagination">
      <small className="text-muted">
        Page {page} of {totalPages} ({total} total)
      </small>
      <div className="d-flex gap-2">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function LoadingSpinner({
  text = "Loading workspace, please wait...",
  fullPage = false,
}) {
  return (
    <div
      className={`hr-workspace-loader${
        fullPage ? " hr-workspace-loader-full" : ""
      }`}
      role="status"
      aria-live="polite"
    >
      <img
        src={logoBrand}
        alt="OMCA"
        className="hr-workspace-loader-logo"
      />
      <p className="hr-workspace-loader-text">{text}</p>
      <div className="hr-workspace-loader-bar">
        <div className="hr-workspace-loader-bar-fill" />
      </div>
    </div>
  );
}
