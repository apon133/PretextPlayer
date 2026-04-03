import React, { useState, useCallback, useEffect } from 'react';
import './App.css';
import { useAsciiRenderer, CHARSETS, COLOR_MODES } from './useAsciiRenderer';
import { PlaybackBar } from './components/PlaybackBar';
import { StatsGrid } from './components/StatsGrid';
import { CharsetSelector } from './components/CharsetSelector';
import { ColorModeSelector } from './components/ColorModeSelector';
import { ExportSection } from './components/ExportSection';
import { UploadIcon } from './components/Icons';
import { useVideoPlayer } from './hooks/useVideoPlayer';
import { useVideoRecorder } from './hooks/useVideoRecorder';
import { useResizeCanvas } from './hooks/useResizeCanvas';

export default function App() {
  // ── Renderer State ──
  const [fontSize, setFontSize] = useState(9);
  const [charsetKey, setCharsetKey] = useState('standard');
  const [customChars, setCustomChars] = useState(' .:-=+*#%@');
  const [colorMode, setColorMode] = useState('green');
  const [isDragging, setIsDragging] = useState(false);

  // ── Core Hooks ──
  const {
    videoRef, wrapperRef, canvasRef,
    videoSrc, fileName, isPlaying, duration, currentTime,
    muted, volume, videoSize, hasVideo,
    loadFile, togglePlay, seekTo, toggleMute, onVolumeChange
  } = useVideoPlayer({ drawOnce: () => drawOnce?.() });

  const { getFps, drawOnce, drawToCanvas } = useAsciiRenderer({
    canvasRef,
    videoRef,
    fontSize,
    charsetKey,
    colorMode,
    isPlaying,
    customChars,
  });

  const {
    isRecording, recordSeconds, recordResolution, setRecordResolution,
    startRecording, stopRecording
  } = useVideoRecorder({ videoRef, drawToCanvas, fileName });

  useResizeCanvas({ wrapperRef, canvasRef, isPlaying, hasVideo, drawOnce });

  // ── Derived State ──
  const cols = Math.max(1, Math.floor((canvasRef.current?.width ?? 800) / (fontSize * 0.6)));
  const rows = Math.max(1, Math.floor((canvasRef.current?.height ?? 500) / (fontSize * 1.2)));

  // ── Event Handlers ──
  const onFileChange = (e) => {
    if (e.target.files?.[0]) loadFile(e.target.files[0]);
  };

  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    loadFile(e.dataTransfer.files[0]);
  };

  const onTimelineClick = (e) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    seekTo(ratio * duration);
  };

  const downloadSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${fileName.replace(/\.[^.]+$/, '') || 'ascii-frame'}-frame.png`;
    a.click();
  }, [canvasRef, fileName]);

  // Auto-stop recording if video finishes
  useEffect(() => {
    if (!isPlaying && isRecording) stopRecording();
  }, [isPlaying, isRecording, stopRecording]);

  const onUpdateOnce = () => {
    if (!isPlaying) setTimeout(drawOnce, 50);
  };

  return (
    <div className="app">
      <input
        type="file"
        accept="video/*"
        onChange={onFileChange}
        id="video-file-input"
        className="sr-only"
        aria-label="Upload a video file"
        style={{ display: 'none' }}
      />
      
      <video
        ref={videoRef}
        src={videoSrc}
        muted={muted}
        playsInline
        preload="auto"
        style={{ display: 'none' }}
      />

      <header className="header" role="banner">
        <div className="header-logo">
          <div className="logo-icon">Aa</div>
          <div>
            <span className="logo-text">ASCII Player</span>
            <span className="logo-sub">Pretext-Powered · Real-Time Text Art</span>
          </div>
        </div>
        <div className="header-badge" aria-label="Pretext library active">
          <div className="header-badge-dot" />
          @chenglou/pretext active
        </div>
      </header>

      <main className="main-layout" role="main">
        <div className="canvas-area">
          <div
            className={`canvas-wrapper ${!hasVideo ? 'drop-zone' : ''} ${isDragging ? 'drag-over' : ''}`}
            ref={wrapperRef}
            onDragOver={!hasVideo ? onDragOver : undefined}
            onDragLeave={!hasVideo ? onDragLeave : undefined}
            onDrop={!hasVideo ? onDrop : undefined}
            onClick={!hasVideo ? () => document.getElementById('video-file-input')?.click() : undefined}
            role={!hasVideo ? 'button' : undefined}
            tabIndex={!hasVideo ? 0 : undefined}
            onKeyDown={!hasVideo ? (e) => e.key === 'Enter' && document.getElementById('video-file-input')?.click() : undefined}
            aria-label={!hasVideo ? 'Drop a video here or click to upload' : undefined}
          >
            <div className="canvas-scanlines" aria-hidden="true" />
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

            {!hasVideo && (
              <>
                <div className="drop-zone-border" aria-hidden="true" />
                <div className="drop-zone-content">
                  <div className="drop-zone-icon" aria-hidden="true">🎬</div>
                  <h1 className="drop-zone-title">Drop your video here</h1>
                  <p className="drop-zone-sub">Drag &amp; drop a video file, or click to browse</p>
                  <div className="drop-zone-formats" aria-label="Supported formats">
                    {['MP4','WEBM','MOV','AVI','MKV'].map(f => (
                      <span key={f} className="format-badge">{f}</span>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="upload-btn"
                    onClick={(e) => { e.stopPropagation(); document.getElementById('video-file-input')?.click(); }}
                  >
                    <UploadIcon />
                    Browse files
                  </button>
                  <p className="empty-hint">or press Space to start after upload</p>
                </div>
              </>
            )}
          </div>

          {hasVideo && (
            <PlaybackBar
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              muted={muted}
              volume={volume}
              togglePlay={togglePlay}
              skipBack={() => seekTo(Math.max(0, currentTime - 5))}
              skipFwd={() => seekTo(Math.min(duration, currentTime + 5))}
              seekTo={seekTo}
              toggleMute={toggleMute}
              onVolumeChange={onVolumeChange}
              onTimelineClick={onTimelineClick}
            />
          )}
        </div>

        <aside className="sidebar" aria-label="Settings panel">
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
                onClick={() => document.getElementById('video-file-input')?.click()}
              >
                <UploadIcon />
                {fileName ? 'Change video' : 'Upload video'}
              </button>
            </div>
          </div>

          {hasVideo && (
            <StatsGrid
              cols={cols}
              rows={rows}
              videoSize={videoSize}
              fontSize={fontSize}
              getFps={getFps}
            />
          )}

          <div className="sidebar-section">
            <p className="section-label">🔡 Text Settings</p>
            <div className="slider-group">
              <div className="slider-item">
                <div className="slider-header">
                  <span className="slider-name">📐 Font size (density)</span>
                  <span className="slider-value">{fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={4} max={24} step={1}
                  value={fontSize}
                  onChange={(e) => {
                    setFontSize(Number(e.target.value));
                    onUpdateOnce();
                  }}
                  style={{ background: `linear-gradient(to right, #63d2ff ${((fontSize - 4) / 20) * 100}%, #1f2840 0%)` }}
                />
                <p className="info-chip">← smaller = denser art &nbsp;·&nbsp; larger = bolder →</p>
              </div>
            </div>
          </div>

          <CharsetSelector
            charsets={CHARSETS}
            charsetKey={charsetKey}
            setCharsetKey={setCharsetKey}
            customChars={customChars}
            setCustomChars={setCustomChars}
            onUpdateOnce={onUpdateOnce}
          />

          <ColorModeSelector
            colorModes={COLOR_MODES}
            colorMode={colorMode}
            setColorMode={setColorMode}
            onUpdateOnce={onUpdateOnce}
          />

          {hasVideo && (
            <ExportSection
              isRecording={isRecording}
              recordSeconds={recordSeconds}
              recordResolution={recordResolution}
              setRecordResolution={setRecordResolution}
              startRecording={startRecording}
              stopRecording={stopRecording}
              downloadSnapshot={downloadSnapshot}
            />
          )}

          <div className="sidebar-section">
            <p className="section-label">ℹ️ About</p>
            <p className="sidebar-hint">
              This player uses <strong>Pretext</strong> to render real-time ASCII by measuring text metrics via canvas benchmarks. 
              Zero layout thrashing, 60fps capable.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
