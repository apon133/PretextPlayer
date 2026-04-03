import React from 'react';
import { RecordIcon, CameraIcon } from './Icons';
import { RESOLUTIONS } from '../hooks/useVideoRecorder';

export const ExportSection = ({
  isRecording,
  recordSeconds,
  recordResolution,
  setRecordResolution,
  startRecording,
  stopRecording,
  downloadSnapshot,
}) => {
  return (
    <div className="sidebar-section">
      <p className="section-label">⬇️ Export ASCII</p>
      <div className="download-group">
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
  );
};
