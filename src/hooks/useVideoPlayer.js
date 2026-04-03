import { useState, useRef, useEffect, useCallback } from 'react';

export const useVideoPlayer = ({ drawOnce }) => {
  const [videoSrc, setVideoSrc] = useState(null);
  const [fileName, setFileName] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [videoSize, setVideoSize] = useState({ w: 0, h: 0 });
  const [hasVideo, setHasVideo] = useState(false);

  const videoRef = useRef(null);
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);

  const loadFile = useCallback((file) => {
    if (!file || !file.type.startsWith('video/')) return;
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setFileName(file.name);
    setIsPlaying(false);
    setCurrentTime(0);
    setHasVideo(false);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || !hasVideo) return;
    if (isPlaying) { v.pause(); setIsPlaying(false); }
    else { v.play(); setIsPlaying(true); }
  }, [isPlaying, hasVideo]);

  const seekTo = useCallback((time) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = time;
    setCurrentTime(time);
    if (!isPlaying) setTimeout(drawOnce, 50);
  }, [isPlaying, drawOnce]);

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    const next = !muted;
    setMuted(next);
    videoRef.current.muted = next;
  }, [muted]);

  const onVolumeChange = useCallback((e) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (videoRef.current) videoRef.current.volume = v;
    setMuted(v === 0);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onLoaded = () => {
      setDuration(video.duration);
      setVideoSize({ w: video.videoWidth, h: video.videoHeight });
      setHasVideo(true);
      const wrapper = wrapperRef.current;
      if (wrapper && canvasRef.current) {
        canvasRef.current.width = wrapper.clientWidth;
        canvasRef.current.height = wrapper.clientHeight;
      }
      drawOnce();
    };
    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onEnded = () => setIsPlaying(false);

    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('ended', onEnded);
    return () => {
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('ended', onEnded);
    };
  }, [videoSrc, drawOnce]);

  return {
    videoRef,
    wrapperRef,
    canvasRef,
    videoSrc,
    fileName,
    isPlaying,
    setIsPlaying,
    duration,
    currentTime,
    muted,
    volume,
    videoSize,
    hasVideo,
    loadFile,
    togglePlay,
    seekTo,
    toggleMute,
    onVolumeChange,
  };
};
