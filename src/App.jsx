import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AttendanceProvider } from './context/AttendanceContext';
import Navbar from './components/Navbar/Navbar';
import HomePage from './pages/HomePage/HomePage';
import RegisterPage from './pages/RegisterPage/RegisterPage';
import AttendancePage from './pages/AttendancePage/AttendancePage';
import DashboardPage from './pages/DashboardPage/DashboardPage';
import ReportsPage from './pages/ReportsPage/ReportsPage';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <AttendanceProvider>
        <div className="app">
          <Navbar />
          <main className="page-content">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AttendanceProvider>
    </BrowserRouter>
  );
}
