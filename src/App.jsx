import { useState, useRef, useEffect, useCallback } from 'react';
import './App.css';
import { useAsciiRenderer, CHARSETS, COLOR_MODES } from './useAsciiRenderer';

// ── Icon helpers (inline SVG to keep zero-dep) ──────────────────────
const PlayIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5,3 19,12 5,21" />
  </svg>
);
const PauseIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16"/>
    <rect x="14" y="4" width="4" height="16"/>
  </svg>
);
const SkipBackIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="19,20 9,12 19,4"/>
    <rect x="5" y="4" width="2" height="16"/>
  </svg>
);
const SkipFwdIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5,4 15,12 5,20"/>
    <rect x="17" y="4" width="2" height="16"/>
  </svg>
);
const VolumeIcon = ({ muted }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    {muted
      ? <><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15" stroke="currentColor" strokeWidth="2"/><line x1="17" y1="9" x2="23" y2="15" stroke="currentColor" strokeWidth="2"/></>
      : <><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></>
    }
  </svg>
);
const UploadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="17 8 12 3 7 8"/>
    <line x1="12" y1="3" x2="12" y2="15"/>
  </svg>
);
const RecordIcon = ({ active }) => (
  <svg width="14" height="14" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="10" stroke={active ? '#f87171' : 'currentColor'} strokeWidth="2" fill="none"/>
    <circle cx="12" cy="12" r="5" fill={active ? '#f87171' : 'currentColor'}/>
  </svg>
);
const CameraIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
    <circle cx="12" cy="13" r="4"/>
  </svg>
);
const GithubIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.042-1.416-4.042-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
  </svg>
);

function formatTime(secs) {
  if (!isFinite(secs)) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ── FPS badge (re-renders ~1/s, isolated component) ──────────────────
function FpsBadge({ getFps }) {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setFps(getFps()), 800);
    return () => clearInterval(id);
  }, [getFps]);

  const cls = fps >= 28 ? 'good' : fps >= 15 ? 'warn' : 'poor';
  return (
    <div className="perf-bar">
      <div className={`perf-dot ${cls}`} />
      <span className="perf-label">Render FPS</span>
      <span className="perf-value">{fps}</span>
    </div>
  );
}

export default function App() {
  // ── State ──────────────────────────────────────────────────────
  const [videoSrc, setVideoSrc]       = useState(null);
  const [fileName, setFileName]       = useState('');
  const [isPlaying, setIsPlaying]     = useState(false);
  const [duration, setDuration]       = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [fontSize, setFontSize]       = useState(9);
  const [charsetKey, setCharsetKey]   = useState('standard');
  const [customChars, setCustomChars] = useState(' .:-=+*#%@');
  const [colorMode, setColorMode]     = useState('green');
  const [muted, setMuted]             = useState(false);
  const [volume, setVolume]           = useState(1);
  const [isDragging, setIsDragging]   = useState(false);
  const [videoSize, setVideoSize]     = useState({ w: 0, h: 0 });
  const [hasVideo, setHasVideo]       = useState(false);

  // ── Recording/export state ────────────────────────────────────
  const [isRecording, setIsRecording]     = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordResolution, setRecordResolution] = useState('1080p');

  // Resolution presets for the high-res recording canvas
  const RESOLUTIONS = {
    '720p':  { w: 1280,  h: 720,  label: '720p' },
    '1080p': { w: 1920,  h: 1080, label: '1080p' },
    '1440p': { w: 2560,  h: 1440, label: '1440p' },
    '4k':    { w: 3840,  h: 2160, label: '4K' },
  };

  const mediaRecorderRef = useRef(null);
  const recordChunksRef  = useRef([]);
  const recordTimerRef   = useRef(null);
  const recordRafRef     = useRef(null);     // RAF for high-res render loop
  const isRecordingRef   = useRef(false);   // sync flag for the RAF loop
  // Web Audio — created once, reused across recordings
  const audioCtxRef  = useRef(null);
  const audioDestRef = useRef(null);

  const canvasRef    = useRef(null);
  const videoRef     = useRef(null);
  const wrapperRef   = useRef(null);
  const fileInputRef = useRef(null);

  // ── ASCII renderer (Pretext-powered) ───────────────────────────────
  const { getFps, drawOnce, drawToCanvas } = useAsciiRenderer({
    canvasRef,
    videoRef,
    fontSize,
    charsetKey,
    colorMode,
    isPlaying,
    customChars,
  });

  // ── Canvas resize observer ──────────────────────────────────────
  useEffect(() => {
    if (!wrapperRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width  = Math.floor(width);
        canvas.height = Math.floor(height);
      }
      if (!isPlaying && hasVideo) drawOnce();
    });
    ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, [wrapperRef, canvasRef, isPlaying, hasVideo, drawOnce]);

  // ── Video event wiring ──────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onLoaded  = () => {
      setDuration(video.duration);
      setVideoSize({ w: video.videoWidth, h: video.videoHeight });
      setHasVideo(true);
      // Size canvas to wrapper on first load
      const wrapper = wrapperRef.current;
      if (wrapper && canvasRef.current) {
        canvasRef.current.width  = wrapper.clientWidth;
        canvasRef.current.height = wrapper.clientHeight;
      }
      drawOnce();
    };
    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onEnded      = () => setIsPlaying(false);

    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('ended', onEnded);
    return () => {
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('ended', onEnded);
    };
  }, [videoSrc, drawOnce]);

  // ── File handling ───────────────────────────────────────────────
  const loadFile = useCallback((file) => {
    if (!file || !file.type.startsWith('video/')) return;
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setFileName(file.name);
    setIsPlaying(false);
    setCurrentTime(0);
    setHasVideo(false);
  }, []);

  const onFileChange = (e) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  };

  // Drag & drop
  const onDragOver  = (e) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = ()  => setIsDragging(false);
  const onDrop      = (e) => {
    e.preventDefault();
    setIsDragging(false);
    loadFile(e.dataTransfer.files[0]);
  };

  // ── Playback controls ───────────────────────────────────────────
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !hasVideo) return;
    if (isPlaying) { v.pause(); setIsPlaying(false); }
    else           { v.play();  setIsPlaying(true);  }
  };

  const seekTo = (time) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = time;
    setCurrentTime(time);
    if (!isPlaying) setTimeout(drawOnce, 50);
  };

  const onTimelineClick = (e) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  // Drag-scrub on the seek bar
  const seekBarRef = useRef(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverTime, setHoverTime]     = useState(null);
  const [hoverX, setHoverX]           = useState(0);

  const getTimeFromEvent = (e) => {
    const rect = seekBarRef.current?.getBoundingClientRect();
    if (!rect || !duration) return 0;
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * duration;
  };

  const onSeekMouseDown = (e) => {
    e.preventDefault();
    setIsScrubbing(true);
    seekTo(getTimeFromEvent(e));
  };

  const onSeekMouseMove = (e) => {
    const rect = seekBarRef.current?.getBoundingClientRect();
    if (rect && duration) {
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      setHoverX(ratio * 100);
      setHoverTime(ratio * duration);
    }
    if (isScrubbing) seekTo(getTimeFromEvent(e));
  };

  const onSeekMouseUp   = () => setIsScrubbing(false);
  const onSeekMouseLeave = () => { if (!isScrubbing) setHoverTime(null); };

  const skipBack = () => seekTo(Math.max(0, currentTime - 5));
  const skipFwd  = () => seekTo(Math.min(duration, currentTime + 5));

  const onVolumeChange = (e) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (videoRef.current) videoRef.current.volume = v;
    setMuted(v === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !muted;
    setMuted(next);
    videoRef.current.muted = next;
  };

  // ── Recording / Export ───────────────────────────────────────
  const startRecording = useCallback(() => {
    const video = videoRef.current;
    if (!video || isRecording) return;

    recordChunksRef.current = [];
    isRecordingRef.current  = true;

    // ── 1. Create a dedicated HIGH-RES canvas for recording ────────
    // We render ASCII art to this canvas separately from the display canvas,
    // so the output resolution is always the chosen preset (up to 4K),
    // regardless of how small the UI window is.
    const res = RESOLUTIONS[recordResolution] ?? RESOLUTIONS['1080p'];
    const recCanvas = document.createElement('canvas');
    recCanvas.width  = res.w;
    recCanvas.height = res.h;

    // ── 2. High-res render loop (draws to the recording canvas via drawToCanvas) ─
    const renderLoop = () => {
      if (!isRecordingRef.current) return;
      drawToCanvas(recCanvas); // zero DOM reflow, Pretext-measured character grid
      recordRafRef.current = requestAnimationFrame(renderLoop);
    };
    recordRafRef.current = requestAnimationFrame(renderLoop);

    // ── 3. Audio via Web Audio API ────────────────────────────────
    // blob: URLs are same-origin — no crossOrigin attr needed, so
    // captureStream() audio capture works without restriction.
    let audioTracks = [];
    try {
      if (!audioCtxRef.current) {
        const ctx  = new (window.AudioContext || window.webkitAudioContext)();
        const dest = ctx.createMediaStreamDestination();
        const src  = ctx.createMediaElementSource(video);
        src.connect(dest);            // route to recording
        src.connect(ctx.destination); // also route to speakers
        audioCtxRef.current  = ctx;
        audioDestRef.current = dest;
      }
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume();
      audioTracks = audioDestRef.current.stream.getAudioTracks();
    } catch (err) {
      console.warn('[ASCII Player] Audio capture unavailable, video-only:', err);
    }

    // ── 4. Merge high-res video track + audio track ──────────────────
    const combined = new MediaStream([
      ...recCanvas.captureStream(30).getVideoTracks(),
      ...audioTracks,
    ]);

    // ── 5. Best codec ────────────────────────────────────────────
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
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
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
  }, [videoRef, isRecording, drawToCanvas, fileName, recordResolution, RESOLUTIONS]);

  const stopRecording = useCallback(() => {
    isRecordingRef.current = false;                          // stop render loop
    if (recordRafRef.current) cancelAnimationFrame(recordRafRef.current);
    clearInterval(recordTimerRef.current);
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    setRecordSeconds(0);
  }, []);

  // Auto-stop when video finishes
  useEffect(() => {
    if (!isPlaying && isRecording) stopRecording();
  }, [isPlaying, isRecording, stopRecording]);

  const downloadSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a    = document.createElement('a');
    a.href     = canvas.toDataURL('image/png');
    a.download = `${fileName.replace(/\.[^.]+$/, '') || 'ascii-frame'}-frame.png`;
    a.click();
  }, [canvasRef, fileName]);

  // Grid: cols, rows
  const cols = Math.max(1, Math.floor((canvasRef.current?.width  ?? 800) / (fontSize * 0.6)));
  const rows = Math.max(1, Math.floor((canvasRef.current?.height ?? 500) / (fontSize * 1.2)));
  const progress = duration ? currentTime / duration : 0;

  return (
    <div className="app">
      {/* ── Hidden file input ── */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={onFileChange}
        id="video-file-input"
        className="sr-only"
        aria-label="Upload a video file"
      />
      {/* ── Hidden video element ── */}
      <video
        ref={videoRef}
        src={videoSrc}
        muted={muted}
        playsInline
        preload="auto"
        style={{ display: 'none' }}
      />

      {/* ══════════════════════════════════════════
          HEADER
          ══════════════════════════════════════════ */}
      <header className="header" role="banner">
        <div className="header-logo">
          <div className="logo-icon">Aa</div>
          <div>
            <span className="logo-text">ASCII Player</span>
            <span className="logo-sub">Pretext-Powered · Real-Time Text Art</span>
          </div>
        </div>
        <div className="header-right">
          <a
            href="https://github.com/apon133/PretextPlayer"
            className="github-link"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View source on GitHub"
          >
            <GithubIcon />
          </a>
          <div className="header-badge" aria-label="Pretext library active">
            <div className="header-badge-dot" />
            @chenglou/pretext active
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════════
          MAIN LAYOUT
          ══════════════════════════════════════════ */}
      <main className="main-layout" role="main">

        {/* ── Canvas Area ── */}
        <div className="canvas-area">
          <div
            className={`canvas-wrapper ${!hasVideo ? 'drop-zone' : ''} ${isDragging ? 'drag-over' : ''}`}
            ref={wrapperRef}
            onDragOver={!hasVideo ? onDragOver : undefined}
            onDragLeave={!hasVideo ? onDragLeave : undefined}
            onDrop={!hasVideo ? onDrop : undefined}
            onClick={!hasVideo ? () => fileInputRef.current?.click() : undefined}
            role={!hasVideo ? 'button' : undefined}
            tabIndex={!hasVideo ? 0 : undefined}
            onKeyDown={!hasVideo ? (e) => e.key === 'Enter' && fileInputRef.current?.click() : undefined}
            aria-label={!hasVideo ? 'Drop a video here or click to upload' : undefined}
          >
            {/* Scanlines overlay (CRT effect) */}
            <div className="canvas-scanlines" aria-hidden="true" />

            {/* ASCII canvas — always present, hidden when no video */}
            <canvas
              ref={canvasRef}
              className="ascii-canvas"
              id="ascii-output-canvas"
              aria-label="ASCII video output"
              style={{
                width: '100%',
                height: '100%',
                display: hasVideo ? 'block' : 'none',
              }}
            />

            {/* Drop zone overlay (shown when no video) */}
            {!hasVideo && (
              <>
                <div className="drop-zone-border" aria-hidden="true" />
                <div className="drop-zone-content">
                  <div className="drop-zone-icon" aria-hidden="true">🎬</div>
                  <h1 className="drop-zone-title">Drop your video here</h1>
                  <p className="drop-zone-sub">
                    Drag &amp; drop a video file, or click to browse
                  </p>
                  <div className="drop-zone-formats" aria-label="Supported formats">
                    {['MP4','WEBM','MOV','AVI','MKV'].map(f => (
                      <span key={f} className="format-badge">{f}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="upload-btn"
                    onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                    id="upload-video-btn"
                  >
                    <UploadIcon />
                    Browse files
                  </button>
                  <p className="empty-hint">or press Space to start after upload</p>
                </div>
              </>
            )}
          </div>

          {/* ── Playback bar ── */}
          {hasVideo && (
            <div className="canvas-bar" role="toolbar" aria-label="Playback controls">

              {/* ── ROW 1 : Seek / Position bar ── */}
              <div
                className={`seekbar-row${isScrubbing ? ' scrubbing' : ''}`}
                ref={seekBarRef}
                role="slider"
                aria-label="Video position"
                aria-valuenow={Math.round(currentTime)}
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                tabIndex={0}
                onMouseDown={onSeekMouseDown}
                onMouseMove={onSeekMouseMove}
                onMouseUp={onSeekMouseUp}
                onMouseLeave={onSeekMouseLeave}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft')  seekTo(Math.max(0, currentTime - 2));
                  if (e.key === 'ArrowRight') seekTo(Math.min(duration, currentTime + 2));
                }}
                id="timeline-slider"
              >
                {/* Hover time tooltip */}
                {hoverTime !== null && (
                  <div className="seekbar-tooltip" style={{ left: `${hoverX}%` }}>
                    {formatTime(hoverTime)}
                  </div>
                )}
                <div className="seekbar-track">
                  <div className="seekbar-fill" style={{ width: `${progress * 100}%` }} />
                  <div className="seekbar-thumb" style={{ left: `${progress * 100}%` }} />
                </div>
              </div>

              {/* ── ROW 2 : Controls + time + volume ── */}
              <div className="controls-row">
                {/* Playback buttons */}
                <div className="controls">
                  <button
                    type="button"
                    className="ctrl-btn"
                    onClick={skipBack}
                    aria-label="Skip back 5 seconds"
                    title="−5s"
                  >
                    <SkipBackIcon />
                  </button>

                  <button
                    type="button"
                    className="ctrl-btn primary"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    id="play-pause-btn"
                  >
                    {isPlaying ? <PauseIcon /> : <PlayIcon />}
                  </button>

                  <button
                    type="button"
                    className="ctrl-btn"
                    onClick={skipFwd}
                    aria-label="Skip forward 5 seconds"
                    title="+5s"
                  >
                    <SkipFwdIcon />
                  </button>
                </div>

                {/* Time display */}
                <div className="time-display" aria-live="polite">
                  {formatTime(currentTime)}
                  <span className="time-sep">/</span>
                  {formatTime(duration)}
                </div>

                {/* Volume */}
                <div className="volume-row">
                  <button
                    type="button"
                    className="volume-icon"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                  >
                    <VolumeIcon muted={muted} />
                  </button>
                  <input
                    type="range"
                    min={0} max={1} step={0.01}
                    value={muted ? 0 : volume}
                    onChange={onVolumeChange}
                    className="volume-slider"
                    aria-label="Volume"
                    id="volume-slider"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════
            SIDEBAR
            ══════════════════════════════════════════ */}
        <aside className="sidebar" aria-label="Settings panel">

          {/* ── Upload section ── */}
          <div className="sidebar-section">
            <p className="section-label">📁 Video Source</p>
            <div className="sidebar-upload">
              {fileName && (
                <div className="sidebar-filename">
                  <span className="file-icon">🎞</span>
                  <span title={fileName}>{fileName}</span>
                </div>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => fileInputRef.current?.click()}
                id="sidebar-upload-btn"
              >
                <UploadIcon />
                {fileName ? 'Change video' : 'Upload video'}
              </button>
            </div>
          </div>

          {/* ── Stats ── */}
          {hasVideo && (
            <div className="sidebar-section">
              <p className="section-label">📊 Live Stats</p>
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-value">{cols}×{rows}</div>
                  <div className="stat-label">Grid (cols×rows)</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{cols * rows > 999 ? `${(cols * rows / 1000).toFixed(1)}k` : cols * rows}</div>
                  <div className="stat-label">Total cells</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{videoSize.w}×{videoSize.h}</div>
                  <div className="stat-label">Source resolution</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{fontSize}px</div>
                  <div className="stat-label">Font size</div>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <FpsBadge getFps={getFps} />
              </div>
              <div className="info-chip">
                <span>⚡</span>
                <span>Text measured via Pretext — zero DOM reflow</span>
              </div>
            </div>
          )}

          {/* ── Text density / font size ── */}
          <div className="sidebar-section">
            <p className="section-label">🔡 Text Settings</p>
            <div className="slider-group">
              <div className="slider-item">
                <div className="slider-header">
                  <span className="slider-name">
                    <span className="slider-name-icon">📐</span>
                    Font size (density)
                  </span>
                  <span className="slider-value" aria-live="polite">{fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  step={1}
                  value={fontSize}
                  id="font-size-slider"
                  aria-label="Font size — smaller means denser ASCII grid"
                  onChange={(e) => {
                    setFontSize(Number(e.target.value));
                    if (!isPlaying) setTimeout(drawOnce, 50);
                  }}
                  style={{
                    background: `linear-gradient(to right, #63d2ff ${((fontSize - 4) / 20) * 100}%, #1f2840 0%)`
                  }}
                />
                <p className="info-chip">
                  ← smaller = denser art &nbsp;·&nbsp; larger = bolder →
                </p>
              </div>
            </div>
          </div>

          {/* ── Charset selector ── */}
          <div className="sidebar-section">
            <p className="section-label">🔤 Character Set</p>
            <div className="charset-grid">
              {Object.entries(CHARSETS).map(([key, { label, chars }]) => (
                <button
                  key={key}
                  type="button"
                  className={`charset-btn ${charsetKey === key ? 'active' : ''}`}
                  onClick={() => {
                    setCharsetKey(key);
                    if (!isPlaying) setTimeout(drawOnce, 50);
                  }}
                  aria-pressed={charsetKey === key}
                  aria-label={`Character set: ${label}`}
                  id={`charset-${key}-btn`}
                >
                  <span className="charset-label">{label}</span>
                  <span className="charset-preview">
                    {key === 'custom' ? (customChars || '—').slice(0, 12) : chars.slice(0, 12)}
                  </span>
                </button>
              ))}
            </div>

            {/* Custom charset input — shown only when Custom is selected */}
            {charsetKey === 'custom' && (
              <div className="custom-charset-wrap">
                <label className="custom-charset-label" htmlFor="custom-charset-input">
                  Your characters <span className="custom-charset-hint">(sparse → dense)</span>
                </label>
                <div className="custom-charset-row">
                  <input
                    id="custom-charset-input"
                    type="text"
                    className="custom-charset-input"
                    value={customChars}
                    placeholder=" .:-=+*#%@"
                    maxLength={80}
                    spellCheck={false}
                    autoComplete="off"
                    onChange={(e) => {
                      setCustomChars(e.target.value);
                      if (!isPlaying) setTimeout(drawOnce, 50);
                    }}
                    aria-label="Custom character set — type characters from sparse to dense"
                  />
                  <button
                    type="button"
                    className="custom-charset-reset"
                    title="Reset to default"
                    onClick={() => {
                      setCustomChars(' .:-=+*#%@');
                      if (!isPlaying) setTimeout(drawOnce, 50);
                    }}
                  >
                    ↺
                  </button>
                </div>
                <p className="custom-charset-tip">
                  {customChars.length} chars · first = empty/space, last = densest
                </p>
              </div>
            )}
          </div>

          {/* ── Color mode ── */}
          <div className="sidebar-section">
            <p className="section-label">🎨 Color Mode</p>
            <div className="color-mode-grid">
              {Object.entries(COLOR_MODES).map(([key, { label, icon }]) => (
                <button
                  key={key}
                  type="button"
                  className={`color-mode-btn ${colorMode === key ? 'active' : ''}`}
                  onClick={() => { setColorMode(key); if (!isPlaying) setTimeout(drawOnce, 50); }}
                  aria-pressed={colorMode === key}
                  aria-label={`Color mode: ${label}`}
                  id={`color-mode-${key}-btn`}
                >
                  <span className="color-mode-icon">{icon}</span>
                  <span className="color-mode-label">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── Export / Download ── */}
          {hasVideo && (
            <div className="sidebar-section">
              <p className="section-label">⬇️ Export ASCII</p>
              <div className="download-group">

                {/* Resolution selector */}
                <div className="resolution-grid">
                  {Object.entries(RESOLUTIONS).map(([key, { label }]) => (
                    <button
                      key={key}
                      type="button"
                      className={`res-btn ${recordResolution === key ? 'active' : ''}`}
                      onClick={() => !isRecording && setRecordResolution(key)}
                      disabled={isRecording}
                      aria-pressed={recordResolution === key}
                      title={`Record at ${label} resolution (${RESOLUTIONS[key].w}×${RESOLUTIONS[key].h})`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Record → WebM */}
                {!isRecording ? (
                  <button
                    type="button"
                    className="btn-download record"
                    onClick={startRecording}
                    id="record-ascii-btn"
                    title={`Record ASCII canvas at ${RESOLUTIONS[recordResolution]?.label} with audio`}
                  >
                    <RecordIcon active={false} />
                    Record {RESOLUTIONS[recordResolution]?.label} Video
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-download record recording"
                    onClick={stopRecording}
                    id="stop-record-btn"
                  >
                    <RecordIcon active />
                    Stop &amp; Save
                    <span className="rec-timer">
                      {String(Math.floor(recordSeconds / 60)).padStart(2, '0')}
                      :{String(recordSeconds % 60).padStart(2, '0')}
                    </span>
                  </button>
                )}

                {/* PNG snapshot of current frame */}
                <button
                  type="button"
                  className="btn-download snapshot"
                  onClick={downloadSnapshot}
                  id="download-snapshot-btn"
                  title="Save current ASCII frame as PNG"
                >
                  <CameraIcon />
                  Save Frame as PNG
                </button>

                <p className="info-chip" style={{ marginTop: 0 }}>
                  {isRecording
                    ? `🔴 Recording ${RESOLUTIONS[recordResolution]?.label}… play video to capture`
                    : '💡 Choose resolution, hit Record, then Play'}
                </p>
              </div>
            </div>
          )}

          {/* ── Pretext attribution ── */}
          <div className="sidebar-section">
            <div className="pretext-badge">
              <span>⚡ Powered by</span>
              <a href="https://pretextjs.dev" target="_blank" rel="noopener noreferrer">
                @chenglou/pretext
              </a>
              <span>— zero DOM reflow text layout</span>
            </div>
          </div>

        </aside>
      </main>
    </div>
  );
}
