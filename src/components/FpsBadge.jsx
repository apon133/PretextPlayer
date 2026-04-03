import React, { useState, useEffect } from 'react';

export default function FpsBadge({ getFps }) {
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
