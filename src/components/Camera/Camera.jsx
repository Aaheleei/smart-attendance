import React, { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import './Camera.css';

const Camera = forwardRef(function Camera({ onStream, onError, mirror = true, className = '' }, ref) {
  const videoRef = useRef(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState(null);
  const streamRef = useRef(null);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setActive(true);
          onStream && onStream(videoRef.current);
        };
      }
    } catch (err) {
      console.error('Camera error:', err);
      const msg = err.name === 'NotAllowedError'
        ? 'Camera permission denied. Please allow camera access in your browser settings.'
        : err.name === 'NotFoundError'
        ? 'No camera found. Please connect a camera and try again.'
        : 'Could not start camera: ' + err.message;
      setError(msg);
      onError && onError(msg);
    }
  }, [onStream, onError]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActive(false);
  }, []);

  useImperativeHandle(ref, () => ({
    getVideo: () => videoRef.current,
    isActive: () => active,
    start: startCamera,
    stop: stopCamera
  }), [active, startCamera, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  if (error) {
    return (
      <div className={`camera-error ${className}`}>
        <div className="camera-error-icon">📷</div>
        <p>{error}</p>
        <button className="btn btn-secondary" onClick={startCamera}>Retry</button>
      </div>
    );
  }

  return (
    <div className={`camera-container ${className}`}>
      <video
        ref={videoRef}
        className={`camera-video ${mirror ? 'mirror' : ''}`}
        autoPlay
        muted
        playsInline
      />
      {!active && (
        <div className="camera-loading">
          <div className="camera-spinner" />
          <p>Starting camera...</p>
        </div>
      )}
    </div>
  );
});

export default Camera;
