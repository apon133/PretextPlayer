import React from 'react';
import { PlayIcon, PauseIcon, SkipBackIcon, SkipFwdIcon, VolumeIcon } from './Icons';
import { formatTime } from '../utils/formatTime';

export const PlaybackBar = ({
  isPlaying,
  currentTime,
  duration,
  muted,
  volume,
  togglePlay,
  skipBack,
  skipFwd,
  seekTo,
  toggleMute,
  onVolumeChange,
  onTimelineClick,
}) => {
  const progress = duration ? currentTime / duration : 0;

  return (
    <div className="canvas-bar" role="toolbar" aria-label="Playback controls">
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

      <div
        className="timeline-track"
        role="slider"
        aria-label="Video timeline"
        aria-valuenow={Math.round(currentTime)}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        tabIndex={0}
        onClick={onTimelineClick}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft')  seekTo(Math.max(0, currentTime - 2));
          if (e.key === 'ArrowRight') seekTo(Math.min(duration, currentTime + 2));
        }}
        id="timeline-slider"
      >
        <div className="timeline-fill" style={{ width: `${progress * 100}%` }} />
        <div className="timeline-thumb" style={{ left: `${progress * 100}%` }} />
      </div>

      <div className="time-display" aria-live="polite">
        {formatTime(currentTime)} / {formatTime(duration)}
      </div>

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
          style={{ width: 72 }}
          aria-label="Volume"
          id="volume-slider"
        />
      </div>
    </div>
  );
};
