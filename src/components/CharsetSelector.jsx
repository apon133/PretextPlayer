import React from 'react';

export const CharsetSelector = ({
  charsets,
  charsetKey,
  setCharsetKey,
  customChars,
  setCustomChars,
  onUpdateOnce,
}) => {
  return (
    <div className="sidebar-section">
      <p className="section-label">🔤 Character Set</p>
      <div className="charset-grid">
        {Object.entries(charsets).map(([key, { label, chars }]) => (
          <button
            key={key}
            type="button"
            className={`charset-btn ${charsetKey === key ? 'active' : ''}`}
            onClick={() => {
              setCharsetKey(key);
              onUpdateOnce();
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
                onUpdateOnce();
              }}
              aria-label="Custom character set — type characters from sparse to dense"
            />
            <button
              type="button"
              className="custom-charset-reset"
              title="Reset to default"
              onClick={() => {
                setCustomChars(' .:-=+*#%@');
                onUpdateOnce();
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
  );
};
