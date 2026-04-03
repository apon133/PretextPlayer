import React from 'react';
import FpsBadge from './FpsBadge';

export const StatsGrid = ({ cols, rows, videoSize, fontSize, getFps }) => {
  return (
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
  );
};
