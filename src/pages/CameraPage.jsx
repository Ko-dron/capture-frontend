import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  RefreshCw,
  Camera as CameraIcon,
  Upload,
  RotateCcw,
  Check,
  AlertCircle,
  CameraOff,
  X,
} from 'lucide-react';
import { LogoIcon } from '../components/brand/Logo';
import useCamera from '../hooks/useCamera';
import api from '../services/api';

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// Error screen for invalid token or camera issues
function ErrorScreen({ icon: Icon, title, subtitle }) {
  return (
    <div className="min-h-screen bg-primary flex flex-col items-center justify-center px-6 text-center">
      <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center mb-6">
        <Icon size={36} className="text-white/60" />
      </div>
      <h1 className="text-xl font-bold text-white mb-2">{title}</h1>
      <p className="text-white/50 text-sm max-w-sm leading-relaxed">{subtitle}</p>
    </div>
  );
}

export default function CameraPage() {
  const { eventToken } = useParams();
  const [eventData, setEventData] = useState(null);
  const [validating, setValidating] = useState(true);
  const [invalidToken, setInvalidToken] = useState(false);

  const [mode, setMode] = useState('photo'); // 'photo' | 'video'
  const [uploadState, setUploadState] = useState('idle'); // 'idle' | 'uploading' | 'success' | 'error'
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [captureCount, setCaptureCount] = useState(0);
  const [flashVisible, setFlashVisible] = useState(false);
  const [sessionThumbs, setSessionThumbs] = useState([]);

  const {
    videoRef,
    isReady,
    error: cameraError,
    facingMode,
    isRecording,
    recordingDuration,
    maxDuration,
    capturedBlob,
    capturedType,
    previewUrl,
    startCamera,
    toggleCamera,
    capturePhoto,
    startRecording,
    stopRecording,
    retake,
  } = useCamera();

  // Validate event token on mount
  useEffect(() => {
    async function validate() {
      try {
        const res = await api.get(`/media/validate/${eventToken}`);
        setEventData(res.data);
        setInvalidToken(false);
        document.title = `${res.data.event_name} — Capture`;
      } catch {
        setInvalidToken(true);
        document.title = 'Capture';
      } finally {
        setValidating(false);
      }
    }
    validate();
  }, [eventToken]);

  // Start camera once event is validated
  const cameraStartedRef = useRef(false);
  useEffect(() => {
    if (eventData && !invalidToken && !cameraStartedRef.current) {
      cameraStartedRef.current = true;
      startCamera();
    }
  }, [eventData, invalidToken, startCamera]);

  // Handle photo capture with flash effect
  const handleCapture = useCallback(() => {
    if (mode === 'photo') {
      setFlashVisible(true);
      setTimeout(() => setFlashVisible(false), 150);
      capturePhoto();
    } else {
      if (isRecording) {
        stopRecording();
      } else {
        startRecording();
      }
    }
  }, [mode, isRecording, capturePhoto, startRecording, stopRecording]);

  // Upload captured media
  const handleUpload = useCallback(async () => {
    if (!capturedBlob || !eventToken) return;

    setUploadState('uploading');
    setUploadProgress(0);
    setUploadError('');

    const formData = new FormData();
    const ext = capturedType === 'photo' ? 'jpg' : 'webm';
    formData.append('file', capturedBlob, `capture.${ext}`);

    try {
      const res = await api.post(`/media/upload/${eventToken}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) {
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      });

      setUploadState('success');
      setCaptureCount((c) => c + 1);
      if (res.data.thumbnail_url || res.data.cloudinary_url) {
        setSessionThumbs((prev) => [
          res.data.thumbnail_url || res.data.cloudinary_url,
          ...prev,
        ].slice(0, 8));
      }
    } catch (err) {
      setUploadState('error');
      setUploadError(err.response?.data?.detail || 'Upload failed. Please try again.');
    }
  }, [capturedBlob, capturedType, eventToken]);

  // Return to camera after successful upload or rejection
  const handleCaptureAnother = useCallback(() => {
    retake();
    setUploadState('idle');
    setUploadProgress(0);
    setUploadError('');
  }, [retake]);

  // Loading state
  if (validating) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  // Invalid token
  if (invalidToken) {
    return (
      <ErrorScreen
        icon={AlertCircle}
        title="This event link is invalid or has expired"
        subtitle="Please ask the event host for a new QR code or link."
      />
    );
  }

  // Camera permission denied
  if (cameraError === 'camera_denied') {
    return (
      <ErrorScreen
        icon={CameraOff}
        title="Camera access required"
        subtitle="Please allow camera access in your browser settings to capture photos and videos."
      />
    );
  }

  // No camera
  if (cameraError === 'no_camera') {
    return (
      <ErrorScreen
        icon={CameraOff}
        title="No camera found"
        subtitle="This device doesn't appear to have a camera. Please try on a device with a camera."
      />
    );
  }

  // Camera in use
  if (cameraError === 'camera_in_use') {
    return (
      <ErrorScreen
        icon={CameraOff}
        title="Camera is in use"
        subtitle="Another app is using your camera. Please close it and try again."
      />
    );
  }

  // Generic camera error
  if (cameraError) {
    return (
      <ErrorScreen
        icon={AlertCircle}
        title="Camera error"
        subtitle="Something went wrong accessing the camera. Please refresh and try again."
      />
    );
  }

  const hasCaptured = capturedBlob !== null;
  const showPreview = hasCaptured && uploadState !== 'success';
  const showSuccess = uploadState === 'success';

  return (
    <div className="fixed inset-0 bg-black select-none">
      {/* Camera Viewfinder */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 w-full h-full object-cover ${
          hasCaptured ? 'hidden' : ''
        }`}
        style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
      />

      {/* Flash Effect */}
      {flashVisible && (
        <div className="absolute inset-0 bg-white z-50 animate-flash pointer-events-none" />
      )}

      {/* === LIVE CAMERA VIEW === */}
      {!hasCaptured && !showSuccess && (
        <>
          {/* Top Bar */}
          <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-5 pt-safe-top">
            <div className="flex items-center gap-2.5 bg-black/40 backdrop-blur-md rounded-xl px-4 py-2.5 mt-4">
              <LogoIcon size={20} variant="light" className="opacity-80 shrink-0" />
              <p className="text-white text-sm font-semibold truncate max-w-[200px]">
                {eventData?.event_name}
              </p>
            </div>

            <div className="flex items-center gap-2 mt-4">
              {captureCount > 0 && (
                <div className="bg-accent/80 backdrop-blur-md rounded-xl px-3 py-2">
                  <p className="text-white text-xs font-medium">{captureCount} captured</p>
                </div>
              )}
              <button
                onClick={toggleCamera}
                className="w-11 h-11 bg-black/40 backdrop-blur-md rounded-xl flex items-center justify-center
                  active:scale-90 transition-transform duration-150"
              >
                <RefreshCw size={18} className="text-white" />
              </button>
            </div>
          </div>

          {/* Recording Indicator */}
          {isRecording && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-10
              bg-black/50 backdrop-blur-md rounded-full px-4 py-2 flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
              <span className="text-white text-sm font-mono font-medium">
                {formatDuration(recordingDuration)}
              </span>
              <span className="text-white/50 text-xs">/ {formatDuration(maxDuration)}</span>
            </div>
          )}

          {/* Bottom Controls */}
          <div className="absolute bottom-0 left-0 right-0 z-10 pb-safe-bottom">
            {/* Mode Toggle */}
            <div className="flex justify-center mb-6">
              <div className="bg-black/40 backdrop-blur-md rounded-full p-1 flex">
                <button
                  onClick={() => !isRecording && setMode('photo')}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                    mode === 'photo'
                      ? 'bg-white text-black'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Photo
                </button>
                <button
                  onClick={() => !isRecording && setMode('video')}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                    mode === 'video'
                      ? 'bg-white text-black'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Video
                </button>
              </div>
            </div>

            {/* Capture Button */}
            <div className="flex justify-center mb-4">
              <button
                onClick={handleCapture}
                disabled={!isReady}
                aria-label={mode === 'photo' ? 'Take photo' : isRecording ? 'Stop recording' : 'Start recording'}
                className="relative active:scale-90 transition-transform duration-150 disabled:opacity-40"
              >
                {/* Idle pulse ring */}
                {!isRecording && isReady && (
                  <div className="absolute inset-0 w-20 h-20 rounded-full border-2 border-white/40 animate-pulse-ring" />
                )}

                {/* Outer ring */}
                <div className={`w-20 h-20 rounded-full border-4 flex items-center justify-center
                  transition-colors duration-200 ${
                    mode === 'video' && isRecording
                      ? 'border-red-500'
                      : 'border-white'
                  }`}>
                  {/* Inner circle */}
                  <div className={`rounded-full transition-all duration-200 ${
                    mode === 'video' && isRecording
                      ? 'w-7 h-7 bg-red-500 rounded-md'
                      : mode === 'video'
                        ? 'w-14 h-14 bg-red-500'
                        : 'w-14 h-14 bg-white'
                  }`} />
                </div>

                {/* Recording progress ring */}
                {isRecording && (
                  <svg className="absolute inset-0 w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40" cy="40" r="37"
                      fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3"
                    />
                    <circle
                      cx="40" cy="40" r="37"
                      fill="none" stroke="#EF4444" strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 37}`}
                      strokeDashoffset={`${2 * Math.PI * 37 * (1 - recordingDuration / maxDuration)}`}
                      className="transition-all duration-200"
                    />
                  </svg>
                )}
              </button>
            </div>

            {/* Session thumbnail strip */}
            {sessionThumbs.length > 0 && (
              <div className="flex justify-center gap-1.5 mb-8 px-6">
                {sessionThumbs.map((url, i) => (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-lg overflow-hidden border-2 border-white/30 shrink-0"
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
            {sessionThumbs.length === 0 && <div className="mb-8" />}
          </div>
        </>
      )}

      {/* === PREVIEW OVERLAY === */}
      {showPreview && (
        <div className="absolute inset-0 z-20 bg-black flex flex-col overflow-hidden">
          {/* Upload Progress */}
          {uploadState === 'uploading' && (
            <div className="shrink-0 z-30">
              <div className="h-1 bg-white/10">
                <div
                  className="h-full bg-accent transition-all duration-300 ease-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <div className="text-center mt-4">
                <p className="text-white text-sm font-medium">Uploading... {uploadProgress}%</p>
              </div>
            </div>
          )}

          {/* Upload Error */}
          {uploadState === 'error' && (
            <div className="shrink-0 mx-4 mt-4 z-30
              bg-red-500/90 backdrop-blur-md rounded-xl px-4 py-3 flex items-center gap-2">
              <AlertCircle size={16} className="text-white shrink-0" />
              <p className="text-white text-sm">{uploadError}</p>
              <button
                onClick={() => setUploadState('idle')}
                className="ml-auto text-white/70 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Preview Media */}
          <div className="flex-1 min-h-0 flex items-center justify-center">
            {capturedType === 'photo' ? (
              <img
                src={previewUrl}
                alt="Captured"
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <video
                src={previewUrl}
                controls
                autoPlay
                playsInline
                className="max-w-full max-h-full object-contain"
              />
            )}
          </div>

          {/* Action Buttons */}
          <div className="shrink-0 px-6 py-4 pb-safe-bottom flex items-center justify-center gap-4">
            <button
              onClick={() => { retake(); setUploadState('idle'); setUploadError(''); }}
              disabled={uploadState === 'uploading'}
              className="flex items-center gap-2 px-6 py-3 bg-white/10 backdrop-blur-md text-white
                rounded-xl text-sm font-medium active:scale-95 transition-all duration-150
                disabled:opacity-40"
            >
              <RotateCcw size={18} />
              Retake
            </button>
            <button
              onClick={handleUpload}
              disabled={uploadState === 'uploading'}
              className="flex items-center gap-2 px-8 py-3 bg-accent text-white
                rounded-xl text-sm font-semibold active:scale-95 transition-all duration-150
                disabled:opacity-60 shadow-lg shadow-accent/30"
            >
              {uploadState === 'uploading' ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Uploading
                </>
              ) : (
                <>
                  <Upload size={18} />
                  Upload
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* === SUCCESS OVERLAY === */}
      {showSuccess && (
        <div className="absolute inset-0 z-30 bg-black/90 flex flex-col items-center justify-center px-6 animate-fade-in">
          {/* Checkmark Animation */}
          <div className="w-24 h-24 bg-success rounded-full flex items-center justify-center mb-6
            animate-success-pop shadow-lg shadow-success/30">
            <Check size={48} className="text-white" strokeWidth={3} />
          </div>

          <h2 className="text-white text-2xl font-bold mb-2">Looking great!</h2>
          <p className="text-white/50 text-sm mb-8">
            Your {capturedType} has been uploaded successfully
          </p>

          <button
            onClick={handleCaptureAnother}
            className="flex items-center gap-2 px-8 py-3.5 bg-accent text-white
              rounded-xl text-sm font-semibold active:scale-95 transition-all duration-150
              shadow-lg shadow-accent/30"
          >
            <CameraIcon size={18} />
            Capture Another
          </button>

          {captureCount > 1 && (
            <p className="text-white/30 text-xs mt-4">
              {captureCount} moments captured in this session
            </p>
          )}
        </div>
      )}

    </div>
  );
}
