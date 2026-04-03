/**
 * useAsciiRenderer.js
 * Core ASCII video-to-text rendering engine using Pretext + Canvas.
 *
 * Pretext (@chenglou/pretext) measures character dimensions via its Canvas
 * font engine — zero DOM reflow, pure arithmetic layout.
 *
 * Exports `drawToCanvas(targetCanvas)` so the recording path can render
 * to a dedicated high-resolution offscreen canvas independently of the
 * display canvas, giving true 1080p / 4K ASCII video output.
 */

import { useRef, useCallback, useEffect } from 'react';
import { prepare, layout } from '@chenglou/pretext';

// ── Character sets ────────────────────────────────────────────────────────
// Ordering is now SPARSE → DENSE (right → left in brightness space).
// The renderer inverts brightness before indexing, so:
//   bright pixel → index 0 → SPACE/sparse char → appears dark/empty on dark bg
//   dark  pixel  → last index → dense char → bright color → looks correct
// For SCREEN display (dark background) this is the correct convention.
export const CHARSETS = {
  standard: { label: 'Standard', chars: ' .,;:+*?%S#@' },
  detailed:  {
    label: 'Detailed',
    chars: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  },
  blocks:   { label: 'Blocks',  chars: ' ░▒▓█' },
  minimal:  { label: 'Minimal', chars: ' .-+#' },
  binary:   { label: 'Binary',  chars: ' 01' },
  matrix:   {
    label: 'Matrix',
    // No space: every pixel gets a katakana char → full-screen matrix coverage
    chars: 'ｦｧｨｩｪｫｬｭｮｯｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ',
  },
  // Placeholder for user-defined charset (actual chars come from App state)
  custom: { label: 'Custom', chars: ' .:-=+*#%@' },
};

// ── Color modes ────────────────────────────────────────────────────────────
export const COLOR_MODES = {
  green:    {
    label: 'Matrix', icon: '💚',
    getColor: (r, g, b, br) =>
      `hsl(120, ${Math.round(60 + br * 40)}%, ${Math.round(20 + br * 70)}%)`,
  },
  original: { label: 'Color',  icon: '🌈', getColor: (r, g, b) => `rgb(${r},${g},${b})` },
  amber:    {
    label: 'Amber',  icon: '🟡',
    getColor: (r, g, b, br) =>
      `hsl(42, ${Math.round(70 + br * 30)}%, ${Math.round(20 + br * 75)}%)`,
  },
  cyan:     {
    label: 'Cyan',   icon: '🔵',
    getColor: (r, g, b, br) =>
      `hsl(195, ${Math.round(70 + br * 30)}%, ${Math.round(20 + br * 75)}%)`,
  },
  white:    {
    label: 'White',  icon: '⬜',
    getColor: (r, g, b, br) => { const v = Math.round(br * 255); return `rgb(${v},${v},${v})`; },
  },
  hue:      {
    label: 'Hue',    icon: '🎨',
    getColor: (r, g, b, br) => {
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0;
      if (max !== min) {
        const d = max - min;
        if      (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else                h = ((r - g) / d + 4) / 6;
      }
      return `hsl(${Math.round(h * 360)}, 80%, ${Math.round(20 + br * 70)}%)`;
    },
  },
};

// ── Pretext handle cache ───────────────────────────────────────────────────
// prepare() runs Canvas measureText once internally and caches glyph widths.
// We also cache the handle itself so we never call prepare() twice for the
// same font string across re-renders.
const pretextHandleCache = new Map();

function getPretextHandle(text, fontStr) {
  const key = `${fontStr}::${text}`;
  if (!pretextHandleCache.has(key)) pretextHandleCache.set(key, prepare(text, fontStr));
  return pretextHandleCache.get(key);
}

// ── Pure drawing function ──────────────────────────────────────────────────
// Renders one ASCII frame from `video` onto `targetCanvas`.
// `offscreenCanvas` is reused for pixel-sampling (caller manages lifetime).
// This function is framework-agnostic and has no React dependency.
function _drawAsciiFrame(targetCanvas, offscreenCanvas, video, {
  fontSize, charsetKey, colorMode, measureCell, customChars,
}) {
  if (!targetCanvas || !video || video.readyState < 2) return;

  // For 'custom' key, use the user-supplied string (fallback to default if empty)
  const charset =
    (charsetKey === 'custom' && customChars && customChars.length > 0)
      ? customChars
      : (CHARSETS[charsetKey]?.chars ?? CHARSETS.standard.chars);
  const colorFn = COLOR_MODES[colorMode]?.getColor ?? COLOR_MODES.green.getColor;

  const ctx = targetCanvas.getContext('2d');
  const { charWidth, charHeight } = measureCell(fontSize);

  const W = targetCanvas.width;
  const H = targetCanvas.height;
  const cols = Math.max(1, Math.floor(W / charWidth));
  const rows = Math.max(1, Math.floor(H / charHeight));

  // Pixel sampling via offscreen canvas
  offscreenCanvas.width  = cols;
  offscreenCanvas.height = rows;
  const offCtx = offscreenCanvas.getContext('2d');
  offCtx.drawImage(video, 0, 0, cols, rows);

  let pixelData;
  try {
    pixelData = offCtx.getImageData(0, 0, cols, rows).data;
  } catch (_) {
    return; // cross-origin guard (shouldn't happen with blob: URLs)
  }

  // Render ASCII characters
  ctx.fillStyle = '#080b10';
  ctx.fillRect(0, 0, W, H);
  ctx.font = `${fontSize}px JetBrains Mono`;
  ctx.textBaseline = 'top';

  const charCount = charset.length;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const idx = (row * cols + col) * 4;
      const r = pixelData[idx];
      const g = pixelData[idx + 1];
      const b = pixelData[idx + 2];

      // ITU-R BT.601 perceptual brightness
      const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Dark-background screen mapping:
      //   Charsets are ordered SPARSE→DENSE (space first, '@' last).
      //   We use brightness directly:
      //     brightness≈0 → index 0 → space → black ✓
      //     brightness≈1 → index last → '@' → colored bright ✓
      const charIdx = Math.min(charCount - 1, Math.floor(brightness * charCount));
      const ch = charset[charIdx];
      if (!ch || ch === ' ') continue;

      ctx.fillStyle = colorFn(r, g, b, brightness);
      ctx.fillText(ch, col * charWidth, row * charHeight);
    }
  }
}

// ── Hook ──────────────────────────────────────────────────────────────────
export function useAsciiRenderer({
  canvasRef, videoRef, fontSize, charsetKey, colorMode, isPlaying,
  customChars = '', // user-typed custom charset string
}) {
  const rafRef           = useRef(null);
  const offscreenRef     = useRef(null);        // single offscreen for display canvas
  const offscreenCache   = useRef(new Map());   // keyed by "{w}x{h}" for other canvases
  const lastFrameTimeRef = useRef(0);
  const fpsRef           = useRef(0);
  const frameCountRef    = useRef(0);
  const isRunningRef     = useRef(false);

  /**
   * measureCell — uses Pretext's Canvas font engine.
   * prepare() runs measureText once; layout() is pure arithmetic.
   * Zero forced DOM reflow on every call.
   */
  const measureCell = useCallback((fs) => {
    const fontStr   = `${fs}px JetBrains Mono`;
    const handle    = getPretextHandle('W', fontStr);
    const lineHeight = Math.ceil(fs * 1.2);
    const { height } = layout(handle, 10000, lineHeight);

    let charWidth = fs * 0.6; // fallback
    try {
      const tmp = document.createElement('canvas');
      const ctx = tmp.getContext('2d');
      ctx.font = fontStr;
      charWidth = ctx.measureText('W').width;
    } catch (_) { /* use fallback */ }

    return { charWidth, charHeight: height || lineHeight };
  }, []);

  // Draw one frame to the display canvas
  const drawFrame = useCallback((now) => {
    const canvas = canvasRef.current;
    const video  = videoRef.current;
    if (!canvas || !video || video.readyState < 2) return;

    if (!offscreenRef.current) offscreenRef.current = document.createElement('canvas');
    _drawAsciiFrame(canvas, offscreenRef.current, video, {
      fontSize, charsetKey, colorMode, measureCell, customChars,
    });

    // FPS accounting
    frameCountRef.current++;
    if (now - lastFrameTimeRef.current >= 1000) {
      fpsRef.current    = frameCountRef.current;
      frameCountRef.current  = 0;
      lastFrameTimeRef.current = now;
    }
  }, [canvasRef, videoRef, fontSize, charsetKey, colorMode, measureCell]);

  /**
   * drawToCanvas(targetCanvas)
   * Renders one ASCII frame to any external canvas (e.g. a high-res
   * recording canvas). Each unique resolution gets its own cached
   * offscreen canvas to avoid allocation churn.
   */
  const drawToCanvas = useCallback((targetCanvas) => {
    const video = videoRef.current;
    if (!targetCanvas || !video || video.readyState < 2) return;

    const key = `${targetCanvas.width}x${targetCanvas.height}`;
    if (!offscreenCache.current.has(key)) {
      offscreenCache.current.set(key, document.createElement('canvas'));
    }
    _drawAsciiFrame(targetCanvas, offscreenCache.current.get(key), video, {
      fontSize, charsetKey, colorMode, measureCell, customChars,
    });
  }, [videoRef, fontSize, charsetKey, colorMode, measureCell, customChars]);

  // Animation loop
  const loop = useCallback((now) => {
    if (!isRunningRef.current) return;
    drawFrame(now);
    rafRef.current = requestAnimationFrame(loop);
  }, [drawFrame]);

  useEffect(() => {
    if (isPlaying) {
      isRunningRef.current = true;
      rafRef.current = requestAnimationFrame(loop);
    } else {
      isRunningRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      drawFrame(performance.now()); // static preview when paused
    }
    return () => {
      isRunningRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, loop, drawFrame]);

  const drawOnce = useCallback(() => drawFrame(performance.now()), [drawFrame]);

  return { getFps: () => fpsRef.current, drawOnce, drawToCanvas };
}
