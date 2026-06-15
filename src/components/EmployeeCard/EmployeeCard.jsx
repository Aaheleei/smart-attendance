import React from 'react';
import { formatDate } from '../../utils/dateHelpers';
import './EmployeeCard.css';

const DEPT_COLORS = {
  Engineering: '#0F3460',
  Marketing: '#6A0572',
  Finance: '#1A5276',
  HR: '#145A32',
  Operations: '#784212',
  Design: '#1A237E',
  Sales: '#7B241C',
};

export default function EmployeeCard({ employee, onDelete }) {
  const color = DEPT_COLORS[employee.department] || '#1A1A2E';
  const initials = employee.name
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="employee-card">
      <div className="employee-card-header" style={{ background: color }}>
        <div className="employee-avatar">{initials}</div>
        <div className="employee-face-count">
          {employee.descriptors?.length || 0} face{employee.descriptors?.length !== 1 ? 's' : ''} registered
        </div>
      </div>
      <div className="employee-card-body">
        <div className="employee-name">{employee.name}</div>
        <div className="employee-id">{employee.id}</div>
        <div className="employee-meta">
          <span className="employee-dept">{employee.department}</span>
          <span className="employee-role">{employee.role}</span>
        </div>
        <div className="employee-registered">Registered {formatDate(employee.registeredAt)}</div>
      </div>
      {onDelete && (
        <div className="employee-card-footer">
          <button className="btn btn-danger btn-sm" onClick={() => onDelete(employee.id)}>
            Remove Employee
          </button>
        </div>
      )}
    </div>
  );
}
