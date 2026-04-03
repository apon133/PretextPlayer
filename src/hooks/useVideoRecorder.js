import { useState, useRef, useCallback, useEffect } from 'react';

export const RESOLUTIONS = {
  '720p':  { w: 1280,  h: 720,  label: '720p' },
  '1080p': { w: 1920,  h: 1080, label: '1080p' },
  '1440p': { w: 2560,  h: 1440, label: '1440p' },
  '4k':    { w: 3840,  h: 2160, label: '4K' },
};

export const useVideoRecorder = ({ videoRef, drawToCanvas, fileName }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordResolution, setRecordResolution] = useState('1080p');

  const mediaRecorderRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordRafRef = useRef(null);
  const isRecordingRef = useRef(false);
  const audioCtxRef = useRef(null);
  const audioDestRef = useRef(null);

  const startRecording = useCallback(() => {
    const video = videoRef.current;
    if (!video || isRecording) return;

    recordChunksRef.current = [];
    isRecordingRef.current = true;

    const res = RESOLUTIONS[recordResolution] ?? RESOLUTIONS['1080p'];
    const recCanvas = document.createElement('canvas');
    recCanvas.width = res.w;
    recCanvas.height = res.h;

    const renderLoop = () => {
      if (!isRecordingRef.current) return;
      drawToCanvas(recCanvas);
      recordRafRef.current = requestAnimationFrame(renderLoop);
    };
    recordRafRef.current = requestAnimationFrame(renderLoop);

    let audioTracks = [];
    try {
      if (!audioCtxRef.current) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const dest = ctx.createMediaStreamDestination();
        const src = ctx.createMediaElementSource(video);
        src.connect(dest);
        src.connect(ctx.destination);
        audioCtxRef.current = ctx;
        audioDestRef.current = dest;
      }
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume();
      audioTracks = audioDestRef.current.stream.getAudioTracks();
    } catch (err) {
      console.warn('[ASCII Player] Audio capture unavailable, video-only:', err);
    }

    const combined = new MediaStream([
      ...recCanvas.captureStream(30).getVideoTracks(),
      ...audioTracks,
    ]);

    const mimeType = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ].find(MediaRecorder.isTypeSupported.bind(MediaRecorder)) ?? '';

    const mr = new MediaRecorder(combined, mimeType ? { mimeType } : {});
    mr.ondataavailable = (e) => { if (e.data.size > 0) recordChunksRef.current.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(recordChunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName.replace(/\.[^.]+$/, '') || 'ascii-art'}-${recordResolution}-ascii.webm`;
      a.click();
      URL.revokeObjectURL(url);
      recordChunksRef.current = [];
    };

    mr.start(100);
    mediaRecorderRef.current = mr;
    setIsRecording(true);
    setRecordSeconds(0);
    recordTimerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
  }, [videoRef, isRecording, drawToCanvas, fileName, recordResolution]);

  const stopRecording = useCallback(() => {
    isRecordingRef.current = false;
    if (recordRafRef.current) cancelAnimationFrame(recordRafRef.current);
    clearInterval(recordTimerRef.current);
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    setRecordSeconds(0);
  }, []);

  return {
    isRecording,
    recordSeconds,
    recordResolution,
    setRecordResolution,
    startRecording,
    stopRecording,
  };
};
