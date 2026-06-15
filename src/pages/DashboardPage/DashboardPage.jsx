import React, { useState, useMemo } from 'react';
import { useAttendance } from '../../context/AttendanceContext';
import { getTodayString, formatDate, isLate } from '../../utils/dateHelpers';
import './DashboardPage.css';

const DEPARTMENTS = ['All', 'Engineering', 'Marketing', 'Finance', 'HR', 'Operations', 'Design', 'Sales'];

export default function DashboardPage() {
  const { employees, getAttendanceByDate } = useAttendance();
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const dayRecords = useMemo(
    () => getAttendanceByDate(selectedDate),
    [selectedDate, getAttendanceByDate]
  );

  const stats = useMemo(() => {
    const presentIds = new Set(dayRecords.map(r => r.employeeId));
    const present = employees.filter(e => presentIds.has(e.id)).length;
    const absent = employees.length - present;
    const late = dayRecords.filter(r => isLate(r.time)).length;
    const rate = employees.length > 0 ? Math.round((present / employees.length) * 100) : 0;
    return { total: employees.length, present, absent, late, rate, presentIds };
  }, [employees, dayRecords]);

  const tableData = useMemo(() => {
    let filtered = employees;

    if (deptFilter !== 'All') {
      filtered = filtered.filter(e => e.department === deptFilter);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(e =>
        e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)
      );
    }

    return filtered.map(emp => {
      const record = dayRecords.find(r => r.employeeId === emp.id);
      let status = 'Absent';
      if (record) status = isLate(record.time) ? 'Late' : 'Present';
      return { emp, record, status };
    }).filter(row => {
      if (statusFilter === 'All') return true;
      return row.status === statusFilter;
    });
  }, [employees, dayRecords, deptFilter, searchQuery, statusFilter]);

  const isToday = selectedDate === getTodayString();

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>View attendance status for any date</p>
      </div>

      <div className="dashboard-top">
        <div className="date-picker-row">
          <label className="date-label">Viewing attendance for:</label>
          <input
            type="date"
            className="date-input"
            value={selectedDate}
            max={getTodayString()}
            onChange={e => setSelectedDate(e.target.value)}
          />
          {!isToday && (
            <button className="btn btn-outline" onClick={() => setSelectedDate(getTodayString())}>
              Back to Today
            </button>
          )}
          <span className="date-display-text">{formatDate(selectedDate)}</span>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card primary">
          <div className="stat-label">Total Employees</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-sub">Registered in system</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Present</div>
          <div className="stat-value">{stats.present}</div>
          <div className="stat-sub">{stats.rate}% attendance rate</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Absent</div>
          <div className="stat-value">{stats.absent}</div>
          <div className="stat-sub">Did not check in</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Late Arrivals</div>
          <div className="stat-value">{stats.late}</div>
          <div className="stat-sub">After 9:30 AM</div>
        </div>
      </div>

      <div className="card">
        <div className="dashboard-filters">
          <input
            className="search-input"
            placeholder="Search employee..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          <select
            className="filter-select"
            value={deptFilter}
            onChange={e => setDeptFilter(e.target.value)}
          >
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            {['All', 'Present', 'Late', 'Absent'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="dashboard-table-title">
          {tableData.length} employee{tableData.length !== 1 ? 's' : ''} shown
        </div>

        {tableData.length === 0 ? (
          <div className="dash-empty">
            <span style={{ fontSize: 36, opacity: 0.3 }}>📋</span>
            <p>No results match your filters</p>
          </div>
        ) : (
          <div className="dashboard-table-wrapper">
            <table className="att-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>ID</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Time In</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tableData.map(({ emp, record, status }) => (
                  <tr key={emp.id}>
                    <td>
                      <div className="att-employee-cell">
                        <div className={`att-avatar status-${status.toLowerCase()}`}>
                          {emp.name.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase()}
                        </div>
                        <span>{emp.name}</span>
                      </div>
                    </td>
                    <td className="att-id">{emp.id}</td>
                    <td>{emp.department}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{emp.role}</td>
                    <td className="att-time">
                      {record ? `${record.time.split(':')[0]}:${record.time.split(':')[1]}` : '—'}
                    </td>
                    <td>
                      <span className={`badge ${
                        status === 'Present' ? 'badge-success' :
                        status === 'Late' ? 'badge-warning' :
                        'badge-danger'
                      }`}>
                        {status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
