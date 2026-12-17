import React from 'react';
import { ArrowUpRight, ClipboardList } from 'lucide-react';

export const StatCard = ({ label, value, subtitle, variant = 'default', onClick }) => {
  const isHero = variant === 'hero';
  return (
    <div
      className={`stat-card ${isHero ? 'stat-card--hero' : ''}`}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className="stat-card-top">
        <div className="stat-label">{label}</div>
        <span className="stat-arrow-btn" aria-hidden="true">
          <ArrowUpRight size={16} />
        </span>
      </div>
      <div className="stat-value">{value ?? '-'}</div>
      {subtitle && (
        <div className="stat-meta">
          <span className="stat-pill">{subtitle}</span>
        </div>
      )}
    </div>
  );
};

export const AnalyticsBarChart = ({ items = [] }) => {
  const maxVal = Math.max(...items.map((d) => d.value), 1);

  return (
    <div className="bar-chart-wrap">
      {items.map((item) => {
        const pct = item.value > 0 ? Math.max(18, Math.round((item.value / maxVal) * 100)) : 26;
        return (
          <div key={item.label} className="bar-col" title={`${item.label}: ${item.value}`}>
            <span className="bar-value-label">{item.value}</span>
            <div
              className={`bar-pill ${item.value > 0 ? 'bar-pill--active' : 'bar-pill--muted'}`}
              style={{ height: `${pct}%` }}
            />
            <span className="bar-day-label">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
};

export const CompletionGauge = ({ percentage = 0, centerLabel = 'Rate', legend = [] }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = 78;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="gauge-wrap">
      <svg viewBox="0 0 200 118" style={{ width: '100%', maxWidth: '240px', overflow: 'visible' }}>
        <path
          d="M 22 100 A 78 78 0 0 1 178 100"
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M 22 100 A 78 78 0 0 1 178 100"
          fill="none"
          stroke="url(#sgimsEmeraldGrad)"
          strokeWidth="18"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
        <defs>
          <linearGradient id="sgimsEmeraldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14532d" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <text x="100" y="84" textAnchor="middle" fontSize="28" fontWeight="800" fill="#111827">
          {clamped}%
        </text>
        <text x="100" y="104" textAnchor="middle" fontSize="11" fontWeight="600" fill="#6b7280">
          {centerLabel}
        </text>
      </svg>

      {legend.length > 0 && (
        <div className="gauge-legend">
          {legend.map((item) => (
            <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center' }}>
              <span className="gauge-dot" style={{ background: item.color }} />
              {item.label}: <strong style={{ marginLeft: '4px', color: '#111827' }}>{item.value}</strong>
            </span>
          ))}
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
