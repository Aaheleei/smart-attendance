import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useAttendance } from '../../context/AttendanceContext';
import { loadModels, detectAllFaces, areModelsLoaded } from '../../utils/faceRecognition';
import { getTodayString, getCurrentTime, formatTime, isLate, getCurrentTimeDisplay, getCurrentDateDisplay } from '../../utils/dateHelpers';
import './AttendancePage.css';

const HOLD_MS = 2000;
const DETECT_INTERVAL = 300;

export default function AttendancePage() {
  const { employees, markAttendance, hasAttendanceToday, getAttendanceByDate } = useAttendance();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const holdMapRef = useRef({});
  const autoStartedRef = useRef(false);

  const [modelsReady, setModelsReady] = useState(areModelsLoaded());
  const [cameraActive, setCameraActive] = useState(false);
  const [running, setRunning] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [modelError, setModelError] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [time, setTime] = useState(getCurrentTimeDisplay());

  const today = getTodayString();
  const todayRecords = getAttendanceByDate(today);
  const employeeMap = useMemo(() => {
    const map = {};
    employees.forEach(e => { map[e.id] = e; });
    return map;
  }, [employees]);

  useEffect(() => {
    const id = setInterval(() => setTime(getCurrentTimeDisplay()), 1000);
    return () => clearInterval(id);
  }, []);

  const addNotification = useCallback((msg, type) => {
    const id = Date.now() + Math.random();
    setNotifications(prev => [{ id, msg, type }, ...prev].slice(0, 5));
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 4000);
  }, []);

  const loadFaceModels = useCallback(async () => {
    setLoadingModels(true);
    setModelError('');
    const success = await loadModels();
    if (success) {
      setModelsReady(true);
      addNotification('Face recognition models loaded', 'success');
    } else {
      setModelError('Could not load models. Check public/models/ folder.');
    }
    setLoadingModels(false);
  }, [addNotification]);

  const startCamera = useCallback(async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.onloadedmetadata = () => {
          video.play();
          setCameraActive(true);
        };
      }
    } catch (err) {
      console.error('Camera error:', err);
      const msg = err.name === 'NotAllowedError'
        ? 'Camera permission denied. Please allow camera access in your browser settings.'
        : err.name === 'NotFoundError'
        ? 'No camera found. Please connect a camera and try again.'
        : 'Could not access camera: ' + err.message;
      setCameraError(msg);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
    setRunning(false);
    clearInterval(intervalRef.current);
  }, []);

  const drawBoxes = useCallback((faces, videoW, videoH) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = videoW;
    canvas.height = videoH;
    ctx.clearRect(0, 0, videoW, videoH);

    faces.forEach(face => {
      const { box, unknown, employeeId, holdProgress } = face;
      const x = box.x;
      const y = box.y;
      const w = box.width;
      const h = box.height;

      const color = unknown ? '#EF5350' : '#4CAF50';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = color;
      const label = unknown
        ? 'Unknown'
        : (employeeMap[employeeId]?.name || employeeId);
      const fontSize = Math.max(12, Math.min(16, w / 10));
      ctx.font = `${fontSize}px Inter, sans-serif`;
      const textW = ctx.measureText(label).width;
      ctx.fillRect(x, y - fontSize - 8, textW + 12, fontSize + 8);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, x + 6, y - 4);

      if (!unknown && holdProgress > 0) {
        const barW = w * holdProgress;
        ctx.fillStyle = 'rgba(76,175,80,0.3)';
        ctx.fillRect(x, y + h, w, 6);
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(x, y + h, barW, 6);
      }
    });
  }, [employeeMap]);

  const runDetection = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;

    try {
      const faces = await detectAllFaces(video, employees);
      const videoW = video.videoWidth || 640;
      const videoH = video.videoHeight || 480;
      const now = Date.now();

      const facesWithProgress = faces.map(face => {
        if (face.unknown || !face.employeeId) return { ...face, holdProgress: 0 };

        const key = face.employeeId;
        if (hasAttendanceToday(key)) return { ...face, holdProgress: 1, alreadyMarked: true };

        if (!holdMapRef.current[key]) holdMapRef.current[key] = now;
        const elapsed = now - holdMapRef.current[key];
        const progress = Math.min(1, elapsed / HOLD_MS);

        if (elapsed >= HOLD_MS) {
          holdMapRef.current[key] = null;
          const emp = employeeMap[key];
          if (emp) {
            const time = getCurrentTime();
            markAttendance({
              id: `ATT-${Date.now()}`,
              employeeId: emp.id,
              employeeName: emp.name,
              date: getTodayString(),
              time,
              status: isLate(time) ? 'Late' : 'Present'
            });
            addNotification(
              `Attendance marked for ${emp.name}${isLate(time) ? ' (Late)' : ''}`,
              isLate(time) ? 'warning' : 'success'
            );
          }
        }

        return { ...face, holdProgress: progress };
      });

      // Clear hold timers for faces no longer detected
      const detectedIds = new Set(faces.filter(f => !f.unknown).map(f => f.employeeId));
      Object.keys(holdMapRef.current).forEach(key => {
        if (!detectedIds.has(key)) holdMapRef.current[key] = null;
      });

      drawBoxes(facesWithProgress, videoW, videoH);
    } catch {
      // silently continue
    }
  }, [employees, hasAttendanceToday, employeeMap, markAttendance, addNotification, drawBoxes]);

  const startRecognition = useCallback(() => {
    holdMapRef.current = {};
    setRunning(true);
    intervalRef.current = setInterval(runDetection, DETECT_INTERVAL);
  }, [runDetection]);

  const stopRecognition = useCallback(() => {
    clearInterval(intervalRef.current);
    setRunning(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  useEffect(() => {
    if (running) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(runDetection, DETECT_INTERVAL);
    }
  }, [running, runDetection]);

  // Auto-load models on mount
  useEffect(() => {
    if (!areModelsLoaded()) {
      loadFaceModels();
    }
  }, [loadFaceModels]);

  // Auto-start camera on mount and stop on unmount
  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-start recognition once models and camera are both ready
  useEffect(() => {
    if (modelsReady && cameraActive && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startRecognition();
    }
  }, [modelsReady, cameraActive, startRecognition]);

  return (
    <div className="attendance-page">
      <div className="attendance-header">
        <div>
          <h1>Mark Attendance</h1>
          <p>Position face in front of camera — attendance marks automatically</p>
        </div>
        <div className="attendance-clock">
          <div className="att-time-display">{time}</div>
          <div className="att-date-display">{getCurrentDateDisplay()}</div>
        </div>
      </div>

      {!modelsReady && (
        <div className="models-banner att-banner">
          <div>
            <strong>{loadingModels ? 'Loading face recognition models...' : 'Face recognition models required'}</strong>
            <span>{loadingModels ? 'Please wait, this may take a moment.' : (modelError || 'Models must be loaded before attendance marking can begin.')}</span>
          </div>
          {!loadingModels && (
            <button className="btn btn-primary" onClick={loadFaceModels} disabled={loadingModels}>
              {modelError ? 'Retry' : 'Load Models'}
            </button>
          )}
          {modelError && <div className="model-error-text">{modelError}</div>}
        </div>
      )}

      <div className="attendance-main">
        <div className="attendance-camera-col">
          <div className="camera-wrapper card">
            <div className="camera-video-box">
              <video
                ref={videoRef}
                className="att-video"
                autoPlay
                muted
                playsInline
              />
              <canvas ref={canvasRef} className="att-canvas" />
              {!cameraActive && (
                <div className="att-camera-overlay">
                  {cameraError ? (
                    <div className="att-camera-msg error">
                      <span>📷</span>
                      <p>{cameraError}</p>
                      <button className="btn btn-secondary" onClick={startCamera}>Retry</button>
                    </div>
                  ) : (
                    <div className="att-camera-msg">
                      <span style={{ fontSize: 48, opacity: 0.3 }}>📷</span>
                      <p>Camera not started</p>
                    </div>
                  )}
                </div>
              )}

              {running && (
                <div className="att-live-badge">
                  <span className="live-dot" />
                  LIVE
                </div>
              )}
            </div>

            <div className="camera-controls">
              {!cameraActive ? (
                <button
                  className="btn btn-primary"
                  onClick={startCamera}
                >
                  Start Camera
                </button>
              ) : (
                <>
                  {!running ? (
                    <button className="btn btn-primary" onClick={startRecognition} disabled={!modelsReady}>
                      {modelsReady ? 'Start Recognition' : 'Loading models...'}
                    </button>
                  ) : (
                    <button className="btn btn-outline" onClick={stopRecognition}>
                      Pause
                    </button>
                  )}
                  <button className="btn btn-outline" onClick={stopCamera}>
                    Stop Camera
                  </button>
                </>
              )}
            </div>

            {employees.length === 0 && (
              <div className="att-warning">
                No employees registered. Register employees first.
              </div>
            )}

            <div className="att-instructions">
              <div className="inst-item"><span className="inst-dot green" />Recognised face (green box)</div>
              <div className="inst-item"><span className="inst-dot red" />Unknown face (red box)</div>
              <div className="inst-item"><span className="inst-dot yellow" />Hold still for 2 seconds to mark</div>
            </div>
          </div>
        </div>

        <div className="attendance-side-col">
          <div className="att-side-header">
            <h3>Today's Attendance</h3>
            <span className="count-badge">{todayRecords.length}</span>
          </div>

          {todayRecords.length === 0 ? (
            <div className="att-side-empty">
              <span style={{ fontSize: 32, opacity: 0.3 }}>📋</span>
              <p>No attendance marked yet today</p>
            </div>
          ) : (
            <ul className="att-side-list">
              {[...todayRecords].reverse().map(record => {
                const late = isLate(record.time);
                return (
                  <li key={record.id} className="att-side-item">
                    <div className={`att-side-dot ${late ? 'late' : 'present'}`} />
                    <div className="att-side-info">
                      <span className="att-side-name">{record.employeeName}</span>
                      <span className="att-side-meta">{record.employeeId}</span>
                    </div>
                    <div className="att-side-right">
                      <span className="att-side-time">{formatTime(record.time)}</span>
                      <span className={`badge ${late ? 'badge-warning' : 'badge-success'}`}>
                        {late ? 'Late' : 'On time'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="att-notifications">
        {notifications.map(n => (
          <div key={n.id} className={`att-notification ${n.type}`}>
            {n.type === 'success' ? '✓' : n.type === 'warning' ? '⚠' : 'ℹ'} {n.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
