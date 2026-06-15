const EMPLOYEES_KEY = 'smartattend_employees';
const ATTENDANCE_KEY = 'smartattend_attendance';

export function getEmployees() {
  try {
    const data = localStorage.getItem(EMPLOYEES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveEmployees(employees) {
  localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
}

export function getAttendance() {
  try {
    const data = localStorage.getItem(ATTENDANCE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveAttendance(attendance) {
  localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(attendance));
}

export function clearAll() {
  localStorage.removeItem(EMPLOYEES_KEY);
  localStorage.removeItem(ATTENDANCE_KEY);
}
