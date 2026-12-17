import React from 'react';
import { getStatusBadgeClass } from '../utils/formatters';

const StatusBadge = ({ status }) => {
  const badgeClass = getStatusBadgeClass(status);
  return (
    <span className={`badge ${badgeClass}`}>
      <span className="badge-dot" />
      {status || 'UNKNOWN'}
    </span>
  );
};

export default StatusBadge;
