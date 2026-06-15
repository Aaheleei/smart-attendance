import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getEmployees, saveEmployees, getAttendance, saveAttendance } from '../utils/storage';
import { getTodayString, isLate } from '../utils/dateHelpers';

const AttendanceContext = createContext(null);

export function AttendanceProvider({ children }) {
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);

  useEffect(() => {
    setEmployees(getEmployees());
    setAttendance(getAttendance());
  }, []);

  const addEmployee = useCallback((employee) => {
    setEmployees(prev => {
      const updated = [...prev, employee];
      saveEmployees(updated);
      return updated;
    });
  }, []);

  const removeEmployee = useCallback((id) => {
    setEmployees(prev => {
      const updated = prev.filter(e => e.id !== id);
      saveEmployees(updated);
      return updated;
    });
    setAttendance(prev => {
      const updated = prev.filter(a => a.employeeId !== id);
      saveAttendance(updated);
      return updated;
    });
  }, []);

  const markAttendance = useCallback((record) => {
    setAttendance(prev => {
      const updated = [...prev, record];
      saveAttendance(updated);
      return updated;
    });
  }, []);

  const hasAttendanceToday = useCallback((employeeId) => {
    const today = getTodayString();
    return attendance.some(a => a.employeeId === employeeId && a.date === today);
  }, [attendance]);

  const getAttendanceByDate = useCallback((date) => {
    return attendance.filter(a => a.date === date);
  }, [attendance]);

  const getAttendanceByDateRange = useCallback((startDate, endDate) => {
    return attendance.filter(a => a.date >= startDate && a.date <= endDate);
  }, [attendance]);

  const getTodayStats = useCallback(() => {
    const today = getTodayString();
    const todayRecords = attendance.filter(a => a.date === today);
    const presentIds = new Set(todayRecords.map(a => a.employeeId));
    const present = employees.filter(e => presentIds.has(e.id)).length;
    const absent = employees.length - present;
    const late = todayRecords.filter(a => isLate(a.time)).length;
    return { total: employees.length, present, absent, late };
  }, [employees, attendance]);

  const getRecentActivity = useCallback((limit = 10) => {
    return [...attendance]
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.time.localeCompare(a.time);
      })
      .slice(0, limit);
  }, [attendance]);

  return (
    <AttendanceContext.Provider value={{
      employees,
      addEmployee,
      removeEmployee,
      attendance,
      markAttendance,
      hasAttendanceToday,
      getAttendanceByDate,
      getAttendanceByDateRange,
      getTodayStats,
      getRecentActivity
    }}>
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance() {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error('useAttendance must be used within AttendanceProvider');
  return ctx;
}
