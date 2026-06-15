import React, { useState, useMemo } from 'react';
import { useAttendance } from '../../context/AttendanceContext';
import { getTodayString, getDateRange, getLast7Days, getDayLabel, formatDate, isLate } from '../../utils/dateHelpers';
import './ReportsPage.css';

function getSevenDaysAgo() {
  const d = new Date();
  d.setDate(d.getDate() - 6);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ReportsPage() {
  const { employees, getAttendanceByDateRange } = useAttendance();
  const [startDate, setStartDate] = useState(getSevenDaysAgo());
  const [endDate, setEndDate] = useState(getTodayString());
  const [deptFilter, setDeptFilter] = useState('All');
  const [sortField, setSortField] = useState('name');
  const [sortDir, setSortDir] = useState('asc');

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(employees.map(e => e.department)))],
    [employees]
  );
  const dateRange = useMemo(() => getDateRange(startDate, endDate), [startDate, endDate]);
  const rangeRecords = useMemo(() => getAttendanceByDateRange(startDate, endDate), [startDate, endDate, getAttendanceByDateRange]);

  const employeeStats = useMemo(() => {
    let emps = employees;
    if (deptFilter !== 'All') emps = emps.filter(e => e.department === deptFilter);

    return emps.map(emp => {
      const empRecords = rangeRecords.filter(r => r.employeeId === emp.id);
      const presentDays = empRecords.length;
      const lateDays = empRecords.filter(r => isLate(r.time)).length;
      const totalDays = dateRange.length;
      const pct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;
      return { emp, presentDays, lateDays, absentDays: totalDays - presentDays, totalDays, pct };
    });
  }, [employees, rangeRecords, dateRange, deptFilter]);

  const sortedStats = useMemo(() => {
    return [...employeeStats].sort((a, b) => {
      let va, vb;
      if (sortField === 'name') { va = a.emp.name; vb = b.emp.name; }
      else if (sortField === 'pct') { va = a.pct; vb = b.pct; }
      else if (sortField === 'present') { va = a.presentDays; vb = b.presentDays; }
      else if (sortField === 'absent') { va = a.absentDays; vb = b.absentDays; }
      else { va = a.emp.department; vb = b.emp.department; }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [employeeStats, sortField, sortDir]);

  const deptSummary = useMemo(() => {
    const map = {};
    employees.forEach(e => {
      if (!map[e.department]) map[e.department] = { dept: e.department, total: 0, present: 0 };
      map[e.department].total++;
    });
    rangeRecords.forEach(r => {
      const emp = employees.find(e => e.id === r.employeeId);
      if (emp && map[emp.department]) map[emp.department].present++;
    });
    return Object.values(map).map(d => ({
      ...d,
      pct: d.total > 0 && dateRange.length > 0
        ? Math.round((d.present / (d.total * dateRange.length)) * 100) : 0
    }));
  }, [employees, rangeRecords, dateRange]);

  const weeklyData = useMemo(() => {
    const days = getLast7Days();
    return days.map(date => {
      const count = rangeRecords.filter(r => r.date === date).length;
      return { date, count, label: getDayLabel(date) };
    });
  }, [rangeRecords]);

  const maxCount = Math.max(...weeklyData.map(d => d.count), 1);

  const handleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const exportCSV = () => {
    const rows = [
      ['Employee ID', 'Name', 'Department', 'Role', 'Present Days', 'Absent Days', 'Late Days', 'Attendance %'],
      ...sortedStats.map(({ emp, presentDays, absentDays, lateDays, pct }) =>
        [emp.id, emp.name, emp.department, emp.role, presentDays, absentDays, lateDays, `${pct}%`]
      )
    ];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${startDate}_to_${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ field }) => (
    <span className="sort-icon">
      {sortField === field ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ' ↕'}
    </span>
  );

  return (
    <div className="reports-page">
      <div className="page-header">
        <h1>Reports</h1>
        <p>Attendance analytics and data export</p>
      </div>

      <div className="reports-filters card">
        <div className="reports-filter-row">
          <div className="form-group">
            <label>Start Date</label>
            <input
              type="date"
              className="date-input"
              value={startDate}
              max={endDate}
              onChange={e => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>End Date</label>
            <input
              type="date"
              className="date-input"
              value={endDate}
              min={startDate}
              max={getTodayString()}
              onChange={e => setEndDate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Department</label>
            <select className="filter-select" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <button className="btn btn-success export-btn" onClick={exportCSV}>
            Export CSV
          </button>
        </div>
        <div className="reports-range-info">
          Showing {dateRange.length} day{dateRange.length !== 1 ? 's' : ''}: {formatDate(startDate)} — {formatDate(endDate)}
        </div>
      </div>

      <div className="reports-bottom">
        <div className="reports-left">
          <div className="card">
            <h2 className="section-title-sm">Weekly Attendance Chart</h2>
            <div className="bar-chart">
              {weeklyData.map(({ date, count, label }) => {
                const height = maxCount > 0 ? Math.max(4, (count / maxCount) * 180) : 4;
                return (
                  <div key={date} className="bar-col">
                    <div className="bar-value">{count}</div>
                    <div className="bar-wrap">
                      <div className="bar-fill" style={{ height }} />
                    </div>
                    <div className="bar-label">{label.split(',')[0]}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card" style={{ marginTop: 20 }}>
            <h2 className="section-title-sm">Department Summary</h2>
            <div className="dept-summary">
              {deptSummary.map(d => (
                <div key={d.dept} className="dept-row">
                  <div className="dept-name">{d.dept}</div>
                  <div className="dept-bar-wrap">
                    <div className="dept-bar-fill" style={{ width: `${d.pct}%` }} />
                  </div>
                  <div className="dept-pct">{d.pct}%</div>
                  <div className="dept-count">{d.total} emp</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="reports-right">
          <div className="card">
            <h2 className="section-title-sm">
              Employee Attendance
              <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 13, marginLeft: 8 }}>
                {sortedStats.length} employees
              </span>
            </h2>
            <div className="reports-table-wrapper">
              <table className="att-table">
                <thead>
                  <tr>
                    <th className="sortable" onClick={() => handleSort('name')}>
                      Employee <SortIcon field="name" />
                    </th>
                    <th className="sortable" onClick={() => handleSort('dept')}>
                      Dept <SortIcon field="dept" />
                    </th>
                    <th className="sortable" onClick={() => handleSort('present')}>
                      Present <SortIcon field="present" />
                    </th>
                    <th className="sortable" onClick={() => handleSort('absent')}>
                      Absent <SortIcon field="absent" />
                    </th>
                    <th>Late</th>
                    <th className="sortable" onClick={() => handleSort('pct')}>
                      Rate <SortIcon field="pct" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedStats.map(({ emp, presentDays, absentDays, lateDays, pct }) => (
                    <tr key={emp.id}>
                      <td>
                        <div className="att-employee-cell">
                          <div className="att-avatar">
                            {emp.name.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase()}
                          </div>
                          <div>
                            <div>{emp.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{emp.id}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{emp.department}</td>
                      <td>
                        <span className="badge badge-success">{presentDays}</span>
                      </td>
                      <td>
                        <span className="badge badge-danger">{absentDays}</span>
                      </td>
                      <td>
                        <span className="badge badge-warning">{lateDays}</span>
                      </td>
                      <td>
                        <div className="pct-cell">
                          <div className="pct-bar-wrap">
                            <div
                              className="pct-bar-fill"
                              style={{
                                width: `${pct}%`,
                                background: pct >= 80 ? '#4CAF50' : pct >= 60 ? '#FF9800' : '#EF5350'
                              }}
                            />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
