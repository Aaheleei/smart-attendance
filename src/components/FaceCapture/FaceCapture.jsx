import React, { useRef, useState, useCallback } from 'react';
import Camera from '../Camera/Camera';
import { captureFaceDescriptor } from '../../utils/faceRecognition';
import './FaceCapture.css';

const CAPTURE_COUNT = 5;
const CAPTURE_HINTS = [
  'Look straight at the camera',
  'Turn slightly to the left',
  'Turn slightly to the right',
  'Tilt your head up slightly',
  'Tilt your head down slightly',
];

export default function FaceCapture({ onComplete, disabled }) {
  const cameraRef = useRef(null);
  const [descriptors, setDescriptors] = useState([]);
  const [capturing, setCapturing] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');

  const showMessage = (text, type = 'info') => {
    setMessage(text);
    setMessageType(type);
  };

  const handleCapture = useCallback(async () => {
    const video = cameraRef.current?.getVideo();
    if (!video) {
      showMessage('Camera not ready.', 'error');
      return;
    }
    if (capturing) return;

    setCapturing(true);
    showMessage('Detecting face...', 'info');

    try {
      const descriptor = await captureFaceDescriptor(video);
      if (!descriptor) {
        showMessage('No face detected. Ensure your face is visible.', 'error');
        setCapturing(false);
        return;
      }

      setDescriptors(prev => {
        const next = [...prev, descriptor];
        if (next.length >= CAPTURE_COUNT) {
          showMessage('All captures complete!', 'success');
          onComplete && onComplete(next);
        } else {
          showMessage(`Captured ${next.length}/${CAPTURE_COUNT}`, 'success');
        }
        return next;
      });
    } catch (err) {
      showMessage('Error detecting face. Try again.', 'error');
    } finally {
      setCapturing(false);
    }
  }, [capturing, onComplete]);

  const handleReset = () => {
    setDescriptors([]);
    showMessage('');
  };

  const done = descriptors.length >= CAPTURE_COUNT;

  return (
    <div className="face-capture">
      <div className="face-capture-camera">
        <Camera ref={cameraRef} />
        <div className="face-capture-overlay">
          <div className={`face-guide ${done ? 'done' : ''}`} />
        </div>
      </div>

      <div className="face-capture-controls">
        <div className="face-capture-progress">
          {Array.from({ length: CAPTURE_COUNT }).map((_, i) => (
            <div key={i} className={`progress-dot ${i < descriptors.length ? 'filled' : ''}`} />
          ))}
          <span className="progress-label">{descriptors.length}/{CAPTURE_COUNT} captures</span>
        </div>

        {!done && (
          <div className="face-capture-hint">
            <span className="hint-num">{descriptors.length + 1}</span>
            {CAPTURE_HINTS[descriptors.length]}
          </div>
        )}

        {message && (
          <div className={`face-capture-msg ${messageType}`}>{message}</div>
        )}

        <div className="face-capture-btns">
          {!done ? (
            <button
              className="btn btn-primary"
              onClick={handleCapture}
              disabled={disabled || capturing}
            >
              {capturing ? 'Detecting...' : `Capture (${descriptors.length + 1}/${CAPTURE_COUNT})`}
            </button>
          ) : (
            <div className="face-capture-done">
              <span className="done-icon">✓</span>
              Face registration complete
            </div>
          )}
          {descriptors.length > 0 && !done && (
            <button className="btn btn-outline" onClick={handleReset}>Reset</button>
          )}
        </div>
      </div>
    </div>
  );
}
