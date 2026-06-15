import React from 'react';
import { formatTime, isLate } from '../../utils/dateHelpers';
import './AttendanceTable.css';

export default function AttendanceTable({ records, employees = [], showDate = false }) {
  if (!records || records.length === 0) {
    return (
      <div className="att-table-empty">
        <span className="att-table-empty-icon">📋</span>
        <p>No attendance records found</p>
      </div>
    );
  }

  const employeeMap = {};
  employees.forEach(e => { employeeMap[e.id] = e; });

  return (
    <div className="att-table-wrapper">
      <table className="att-table">
        <thead>
          <tr>
            <th>Employee</th>
            <th>ID</th>
            <th>Department</th>
            {showDate && <th>Date</th>}
            <th>Time In</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {records.map(record => {
            const emp = employeeMap[record.employeeId];
            const late = isLate(record.time);
            return (
              <tr key={record.id}>
                <td>
                  <div className="att-employee-cell">
                    <div className="att-avatar">
                      {record.employeeName.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase()}
                    </div>
                    <span>{record.employeeName}</span>
                  </div>
                </td>
                <td className="att-id">{record.employeeId}</td>
                <td>{emp?.department || '—'}</td>
                {showDate && <td>{record.date}</td>}
                <td className="att-time">{formatTime(record.time)}</td>
                <td>
                  <span className={`badge ${late ? 'badge-warning' : 'badge-success'}`}>
                    {late ? 'Late' : 'Present'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
