import React from 'react';

export const ColorModeSelector = ({
  colorModes,
  colorMode,
  setColorMode,
  onUpdateOnce,
}) => {
  return (
    <div className="sidebar-section">
      <p className="section-label">🎨 Color Mode</p>
      <div className="color-mode-grid">
        {Object.entries(colorModes).map(([key, { label, icon }]) => (
          <button
            key={key}
            type="button"
            className={`color-mode-btn ${colorMode === key ? 'active' : ''}`}
            onClick={() => {
              setColorMode(key);
              onUpdateOnce();
            }}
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
  );
};
