import { useState, useRef, useCallback, useEffect } from 'react';

const MAX_VIDEO_DURATION = 30; // seconds

export default function useCamera({ onCapture } = {}) {
  // When onCapture is given, captures are handed straight to it instead of
  // being held in state for a preview/retake step.
  const onCaptureRef = useRef(onCapture);
  useEffect(() => { onCaptureRef.current = onCapture; });

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(document.createElement('canvas'));
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(null);
  const [facingMode, setFacingMode] = useState('environment'); // 'user' | 'environment'
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [capturedType, setCapturedType] = useState(null); // 'photo' | 'video'
  const [previewUrl, setPreviewUrl] = useState(null);

  // Start camera stream
  const startCamera = useCallback(async (facing) => {
    // Stop existing stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }

    const mode = facing || facingMode;

    try {
      const constraints = {
        video: {
          facingMode: mode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          // AbortError from play() is harmless — the video will autoplay via the attribute
          if (playErr.name !== 'AbortError') throw playErr;
        }
      }

      setIsReady(true);
      setError(null);
    } catch (err) {
      console.error('Camera error:', err.name, err.message);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('camera_denied');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setError('no_camera');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setError('camera_in_use');
      } else if (err.name === 'TypeError' || !navigator.mediaDevices) {
        setError('camera_denied');
      } else {
        setError('camera_error');
      }
      setIsReady(false);
    }
  }, [facingMode]);

  // Toggle front/back camera
  const toggleCamera = useCallback(async () => {
    const newMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(newMode);
    await startCamera(newMode);
  }, [facingMode, startCamera]);

  // Capture photo
  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');

    // Mirror if front camera
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0);

    // Reset transform
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (blob && onCaptureRef.current) {
          onCaptureRef.current(blob, URL.createObjectURL(blob), 'photo');
        } else if (blob) {
          setCapturedBlob(blob);
          setCapturedType('photo');
          setPreviewUrl(URL.createObjectURL(blob));
        }
      },
      'image/jpeg',
      0.92
    );
  }, [facingMode]);

  // Start video recording
  const startRecording = useCallback(() => {
    if (!streamRef.current) return;

    // Need audio for video — get a new stream with audio
    const startRec = async () => {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const combinedStream = new MediaStream([
          ...streamRef.current.getVideoTracks(),
          ...audioStream.getAudioTracks(),
        ]);

        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : MediaRecorder.isTypeSupported('video/webm')
            ? 'video/webm'
            : 'video/mp4';

        const recorder = new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: 2500000,
        });

        chunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            chunksRef.current.push(e.data);
          }
        };

        recorder.onstop = () => {
          // Stop audio tracks
          audioStream.getTracks().forEach((t) => t.stop());

          const blob = new Blob(chunksRef.current, { type: mimeType.split(';')[0] });
          if (onCaptureRef.current) onCaptureRef.current(blob, URL.createObjectURL(blob), 'video');
          else {
            setCapturedBlob(blob);
            setCapturedType('video');
            setPreviewUrl(URL.createObjectURL(blob));
          }
          setIsRecording(false);
          setRecordingDuration(0);
          clearInterval(timerRef.current);
        };

        mediaRecorderRef.current = recorder;
        recorder.start(1000); // collect data every second
        setIsRecording(true);
        setRecordingDuration(0);

        // Duration timer
        const startTime = Date.now();
        timerRef.current = setInterval(() => {
          const elapsed = Math.floor((Date.now() - startTime) / 1000);
          setRecordingDuration(elapsed);

          if (elapsed >= MAX_VIDEO_DURATION) {
            recorder.stop();
          }
        }, 200);
      } catch {
        // No microphone — record without audio
        const mimeType = MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : 'video/mp4';

        const recorder = new MediaRecorder(streamRef.current, {
          mimeType,
          videoBitsPerSecond: 2500000,
        });

        chunksRef.current = [];

        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: mimeType });
          if (onCaptureRef.current) onCaptureRef.current(blob, URL.createObjectURL(blob), 'video');
          else {
            setCapturedBlob(blob);
            setCapturedType('video');
            setPreviewUrl(URL.createObjectURL(blob));
          }
          setIsRecording(false);
          setRecordingDuration(0);
          clearInterval(timerRef.current);
        };

        mediaRecorderRef.current = recorder;
        recorder.start(1000);
        setIsRecording(true);
        setRecordingDuration(0);

        const startTime = Date.now();
        timerRef.current = setInterval(() => {
          const elapsed = Math.floor((Date.now() - startTime) / 1000);
          setRecordingDuration(elapsed);
          if (elapsed >= MAX_VIDEO_DURATION) recorder.stop();
        }, 200);
      }
    };

    startRec();
  }, []);

  // Stop video recording
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  // Discard captured media
  const retake = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setCapturedBlob(null);
    setCapturedType(null);
    setPreviewUrl(null);
  }, [previewUrl]);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
    setIsReady(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  return {
    videoRef,
    isReady,
    error,
    facingMode,
    isRecording,
    recordingDuration,
    maxDuration: MAX_VIDEO_DURATION,
    capturedBlob,
    capturedType,
    previewUrl,
    startCamera,
    toggleCamera,
    capturePhoto,
    startRecording,
    stopRecording,
    retake,
    stopCamera,
  };
}
