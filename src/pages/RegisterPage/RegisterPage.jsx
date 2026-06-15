import React, { useState, useEffect, useCallback } from 'react';
import { useAttendance } from '../../context/AttendanceContext';
import FaceCapture from '../../components/FaceCapture/FaceCapture';
import EmployeeCard from '../../components/EmployeeCard/EmployeeCard';
import { loadModels, areModelsLoaded } from '../../utils/faceRecognition';
import { getTodayString } from '../../utils/dateHelpers';
import './RegisterPage.css';

const DEPARTMENTS = ['Engineering', 'Marketing', 'Finance', 'HR', 'Operations', 'Design', 'Sales'];

const EMPTY_FORM = { id: '', name: '', department: 'Engineering', role: '' };

export default function RegisterPage() {
  const { employees, addEmployee, removeEmployee } = useAttendance();
  const [form, setForm] = useState(EMPTY_FORM);
  const [descriptors, setDescriptors] = useState(null);
  const [modelsReady, setModelsReady] = useState(areModelsLoaded());
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelError, setModelError] = useState('');
  const [status, setStatus] = useState({ msg: '', type: '' });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [search, setSearch] = useState('');

  const loadFaceModels = useCallback(async () => {
    setLoadingModels(true);
    setModelError('');
    const success = await loadModels();
    if (success) {
      setModelsReady(true);
      setStatus({ msg: 'Models loaded. You can now capture faces.', type: 'success' });
    } else {
      setModelError('Failed to load face recognition models. Ensure model files are in public/models/.');
    }
    setLoadingModels(false);
  }, []);

  // Auto-load models on mount
  useEffect(() => {
    if (!areModelsLoaded()) {
      loadFaceModels();
    }
  }, [loadFaceModels]);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = e => {
    e.preventDefault();
    if (!form.id.trim() || !form.name.trim() || !form.role.trim()) {
      setStatus({ msg: 'Please fill in all fields.', type: 'error' });
      return;
    }
    if (employees.some(emp => emp.id === form.id.trim())) {
      setStatus({ msg: `Employee ID "${form.id}" already exists.`, type: 'error' });
      return;
    }
    if (!descriptors || descriptors.length < 5) {
      setStatus({ msg: 'Please complete all 5 face captures.', type: 'error' });
      return;
    }

    addEmployee({
      id: form.id.trim(),
      name: form.name.trim(),
      department: form.department,
      role: form.role.trim(),
      descriptors,
      registeredAt: getTodayString()
    });

    setStatus({ msg: `${form.name} registered successfully!`, type: 'success' });
    setForm(EMPTY_FORM);
    setDescriptors(null);
  };

  const handleDelete = (id) => {
    removeEmployee(id);
    setConfirmDelete(null);
  };

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.id.toLowerCase().includes(search.toLowerCase()) ||
    e.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="register-page">
      <div className="page-header">
        <h1>Register Employee</h1>
        <p>Add new employees with face recognition data</p>
      </div>

      {!modelsReady && (
        <div className="models-banner">
          <div className="models-banner-text">
            <strong>{loadingModels ? 'Loading face recognition models...' : 'Face recognition models not loaded'}</strong>
            <span>{loadingModels ? 'Please wait, this may take a moment.' : (modelError || 'Load models to enable face capture for registration.')}</span>
          </div>
          {!loadingModels && (
            <button className="btn btn-primary" onClick={loadFaceModels} disabled={loadingModels}>
              {modelError ? 'Retry' : 'Load Face Models'}
            </button>
          )}
          {modelError && <div className="model-error">{modelError}</div>}
        </div>
      )}

      <div className="register-layout">
        <div className="register-form-col">
          <div className="card">
            <h2 className="section-title-sm">Employee Details</h2>
            <form onSubmit={handleSubmit} className="register-form">
              <div className="form-group">
                <label>Employee ID</label>
                <input
                  name="id"
                  value={form.id}
                  onChange={handleChange}
                  placeholder="e.g. EMP001"
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. John Smith"
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label>Department</label>
                <select name="department" value={form.department} onChange={handleChange}>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Job Role</label>
                <input
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  placeholder="e.g. Software Engineer"
                  autoComplete="off"
                />
              </div>

              {status.msg && (
                <div className={`register-status ${status.type}`}>{status.msg}</div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={!modelsReady || !descriptors}
                style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
              >
                Register Employee
              </button>
            </form>
          </div>
        </div>

        <div className="register-face-col">
          <div className="card">
            <h2 className="section-title-sm">Face Capture</h2>
            <p className="face-instructions">
              Capture 5 photos from different angles for accurate recognition.
            </p>
            {modelsReady ? (
              <FaceCapture
                onComplete={d => {
                  setDescriptors(d);
                  setStatus({ msg: 'Face captured. Now click Register Employee.', type: 'success' });
                }}
              />
            ) : (
              <div className="face-placeholder">
                <div style={{ fontSize: 40, opacity: 0.3 }}>📷</div>
                <p>Load face models to enable camera</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="registered-employees">
        <div className="registered-header">
          <h2 className="section-title-sm">
            Registered Employees
            <span className="count-badge">{employees.length}</span>
          </h2>
          <input
            className="search-input"
            placeholder="Search by name, ID or department..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="card no-employees">
            <span style={{ fontSize: 36, opacity: 0.3 }}>👥</span>
            <p>{employees.length === 0 ? 'No employees registered yet.' : 'No results found.'}</p>
          </div>
        ) : (
          <div className="employees-grid">
            {filtered.map(emp => (
              <EmployeeCard
                key={emp.id}
                employee={emp}
                onDelete={id => setConfirmDelete(id)}
              />
            ))}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3>Remove Employee</h3>
            <p>Are you sure you want to remove <strong>{employees.find(e => e.id === confirmDelete)?.name}</strong>?<br />
            This will also delete their attendance records.</p>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(confirmDelete)}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
