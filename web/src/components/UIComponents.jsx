import React from 'react';
import { ClipboardList } from 'lucide-react';

export const StatCard = ({ label, value, icon, onClick }) => {
  return (
    <div className="stat-card" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value ?? '-'}</div>
      </div>
      {icon && (
        <div style={{ color: 'var(--primary)', opacity: 0.85, display: 'flex', alignItems: 'center' }}>
          {icon}
        </div>
      )}
    </div>
  );
};

export const LoadingSpinner = ({ message = 'Loading...' }) => {
  return (
    <div className="spinner-container">
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 12px' }}></div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{message}</p>
      </div>
    </div>
  );
};

export const EmptyState = ({ title = 'No records found', message = 'There are no items to display at this time.' }) => {
  return (
    <div className="empty-state">
      <div style={{ marginBottom: '10px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'center' }}>
        <ClipboardList size={36} strokeWidth={1.5} />
      </div>
      <div className="empty-state-title">{title}</div>
      <p>{message}</p>
    </div>
  );
};

export const Modal = ({ isOpen, title, onClose, children }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="modal-close" onClick={onClose}>
            &times;
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
