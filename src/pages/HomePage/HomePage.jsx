import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAttendance } from '../../context/AttendanceContext';
import { getCurrentTimeDisplay, getCurrentDateDisplay, formatTime, isLate } from '../../utils/dateHelpers';
import './HomePage.css';

export default function HomePage() {
  const { getTodayStats, getRecentActivity } = useAttendance();
  const [time, setTime] = useState(getCurrentTimeDisplay());
  const stats = getTodayStats();
  const recent = getRecentActivity(8);

  useEffect(() => {
    const id = setInterval(() => setTime(getCurrentTimeDisplay()), 1000);
    return () => clearInterval(id);
  }, []);

  const quickLinks = [
    { to: '/register', label: 'Register Employee', desc: 'Add new employee with face data', icon: '👤', color: '#0F3460' },
    { to: '/attendance', label: 'Mark Attendance', desc: 'Face recognition attendance', icon: '◉', color: '#E94560' },
    { to: '/dashboard', label: 'Dashboard', desc: 'View present / absent status', icon: '▦', color: '#16213E' },
    { to: '/reports', label: 'Reports', desc: 'Attendance analytics & export', icon: '📊', color: '#1A5276' },
  ];

  return (
    <div className="home-page">
      <div className="home-hero">
        <div className="home-hero-left">
          <div className="home-title-tag">AI-Powered Attendance</div>
          <h1 className="home-title">SmartAttend</h1>
          <p className="home-subtitle">
            Automated face recognition attendance system. Register once, attend instantly.
          </p>
          <div className="home-actions">
            <Link to="/attendance" className="btn btn-primary home-btn">
              Start Attendance
            </Link>
            <Link to="/register" className="btn btn-outline home-btn">
              Register Employee
            </Link>
          </div>
        </div>
        <div className="home-hero-right">
          <div className="home-clock-card">
            <div className="home-clock">{time}</div>
            <div className="home-date">{getCurrentDateDisplay()}</div>
          </div>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 28 }}>
        <div className="stat-card primary">
          <div className="stat-label">Total Employees</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-sub">Registered in system</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Present Today</div>
          <div className="stat-value">{stats.present}</div>
          <div className="stat-sub">Attendance marked</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Absent Today</div>
          <div className="stat-value">{stats.absent}</div>
          <div className="stat-sub">Not yet checked in</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Late Arrivals</div>
          <div className="stat-value">{stats.late}</div>
          <div className="stat-sub">After 9:30 AM</div>
        </div>
      </div>

      <div className="home-bottom">
        <div className="home-quick-links card">
          <h2 className="section-title">Quick Navigation</h2>
          <div className="quick-links-grid">
            {quickLinks.map(link => (
              <Link to={link.to} key={link.to} className="quick-link-card" style={{ '--card-accent': link.color }}>
                <div className="quick-link-icon">{link.icon}</div>
                <div>
                  <div className="quick-link-label">{link.label}</div>
                  <div className="quick-link-desc">{link.desc}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="home-activity card">
          <h2 className="section-title">Recent Activity</h2>
          {recent.length === 0 ? (
            <div className="activity-empty">
              <span style={{ fontSize: 32, opacity: 0.3 }}>🕐</span>
              <p>No attendance records yet</p>
              <Link to="/attendance" className="btn btn-secondary" style={{ marginTop: 8 }}>
                Mark First Attendance
              </Link>
            </div>
          ) : (
            <ul className="activity-list">
              {recent.map(record => (
                <li key={record.id} className="activity-item">
                  <div className="activity-avatar">
                    {record.employeeName.split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase()}
                  </div>
                  <div className="activity-info">
                    <span className="activity-name">{record.employeeName}</span>
                    <span className="activity-detail">{record.employeeId} · {record.date}</span>
                  </div>
                  <div className="activity-right">
                    <span className="activity-time">{formatTime(record.time)}</span>
                    <span className={`badge ${isLate(record.time) ? 'badge-warning' : 'badge-success'}`}>
                      {isLate(record.time) ? 'Late' : 'On time'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
