/**
 * useAsciiRenderer.js
 * Core ASCII video-to-text rendering engine using Pretext + Canvas.
 *
 * Pretext (@chenglou/pretext) is used to measure character dimensions
 * via its Canvas font engine — zero DOM reflow, pure arithmetic.
 * This lets us rapidly compute how many columns/rows fit the canvas
 * without triggering forced layout.
 */

import { useRef, useCallback, useEffect } from 'react';
import { prepare, layout } from '@chenglou/pretext';

// ───────────────────────────────────────────────────────────────────
// ASCII character sets ordered from dense → light (darkest → brightest)
// ───────────────────────────────────────────────────────────────────
export const CHARSETS = {
  standard: {
    label: 'Standard',
    chars: '@#S%?*+;:,. ',
  },
  detailed: {
    label: 'Detailed',
    chars: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/|()1{}[]?-_+~<>i!lI;:,"^`\'. ',
  },
  blocks: {
    label: 'Blocks',
    chars: '█▓▒░ ',
  },
  minimal: {
    label: 'Minimal',
    chars: '#+-. ',
  },
  binary: {
    label: 'Binary',
    chars: '10 ',
  },
  matrix: {
    label: 'Matrix',
    chars: 'ｦｧｨｩｪｫｬｭｮｯｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ ',
  },
};

// ───────────────────────────────────────────────────────────────────
// Color rendering modes
// ───────────────────────────────────────────────────────────────────
export const COLOR_MODES = {
  green: {
    label: 'Matrix',
    icon: '💚',
    getColor: (r, g, b, brightness) =>
      `hsl(${120}, ${Math.round(60 + brightness * 40)}%, ${Math.round(20 + brightness * 70)}%)`,
  },
  original: {
    label: 'Color',
    icon: '🌈',
    getColor: (r, g, b) => `rgb(${r},${g},${b})`,
  },
  amber: {
    label: 'Amber',
    icon: '🟡',
    getColor: (r, g, b, brightness) =>
      `hsl(42, ${Math.round(70 + brightness * 30)}%, ${Math.round(20 + brightness * 75)}%)`,
  },
  cyan: {
    label: 'Cyan',
    icon: '🔵',
    getColor: (r, g, b, brightness) =>
      `hsl(195, ${Math.round(70 + brightness * 30)}%, ${Math.round(20 + brightness * 75)}%)`,
  },
  white: {
    label: 'White',
    icon: '⬜',
    getColor: (r, g, b, brightness) => {
      const v = Math.round(brightness * 255);
      return `rgb(${v},${v},${v})`;
    },
  },
  hue: {
    label: 'Hue',
    icon: '🎨',
    getColor: (r, g, b, brightness) => {
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0;
      if (max !== min) {
        const d = max - min;
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else h = ((r - g) / d + 4) / 6;
      }
      return `hsl(${Math.round(h * 360)}, 80%, ${Math.round(20 + brightness * 70)}%)`;
    },
  },
};

// ───────────────────────────────────────────────────────────────────
// Pretext handle cache:
// prepare() uses Canvas measureText under the hood, with caching.
// We keep our own module-level cache keyed by font string so we
// never re-prepare the same font twice across re-renders.
// ───────────────────────────────────────────────────────────────────
const pretextHandleCache = new Map();

function getPretextHandle(text, fontStr) {
  const key = `${fontStr}::${text}`;
  if (!pretextHandleCache.has(key)) {
    pretextHandleCache.set(key, prepare(text, fontStr));
  }
  return pretextHandleCache.get(key);
}

// ───────────────────────────────────────────────────────────────────
// Main hook
// ───────────────────────────────────────────────────────────────────
export function useAsciiRenderer({
  canvasRef,
  videoRef,
  fontSize,
  charsetKey,
  colorMode,
  isPlaying,
}) {
  const rafRef = useRef(null);
  const offscreenRef = useRef(null); // offscreen canvas for pixel sampling
  const lastFrameTimeRef = useRef(0);
  const fpsRef = useRef(0);
  const frameCountRef = useRef(0);
  const isRunningRef = useRef(false);

  /** ── Measure character cell via Pretext ─────────────────────────
   *  prepare() runs Canvas measureText once and caches.
   *  layout() is pure arithmetic — no reflow ever.
   *  We measure 'W' (widest ASCII glyph) to get cell width,
   *  and use actualBoundingBoxAscent + Descent for cell height.
   *  ────────────────────────────────────────────────────────────── */
  const measureCell = useCallback((fontSize) => {
    const fontStr = `${fontSize}px JetBrains Mono`;

    // Use Pretext to prepare the measurement handle.
    // We treat a single 'W' in a very wide container so it doesn't wrap.
    const handle = getPretextHandle('W', fontStr);
    // layout() gives us height for 1 line at our lineHeight
    const lineHeight = Math.ceil(fontSize * 1.2);
    const { height } = layout(handle, 10000, lineHeight);

    // For cell width, use Canvas measureText directly (Pretext's internal measurement).
    // We grab charWidth from a temporary canvas to match what Pretext uses internally.
    let charWidth = fontSize * 0.6; // safe fallback
    try {
      const tmp = document.createElement('canvas');
      const ctx = tmp.getContext('2d');
      ctx.font = fontStr;
      charWidth = ctx.measureText('W').width;
    } catch (_) { /* use fallback */ }

    return { charWidth, charHeight: height || lineHeight };
  }, []);

  /** ── Draw one ASCII frame ────────────────────────────────────── */
  const drawFrame = useCallback((now) => {
    const canvas = canvasRef.current;
    const video  = videoRef.current;
    if (!canvas || !video || video.readyState < 2) return;

    const charset = CHARSETS[charsetKey]?.chars ?? CHARSETS.standard.chars;
    const colorFn = COLOR_MODES[colorMode]?.getColor ?? COLOR_MODES.green.getColor;

    const ctx = canvas.getContext('2d');
    const { charWidth, charHeight } = measureCell(fontSize);

    // Canvas dimensions come from the wrapper element
    const W = canvas.width;
    const H = canvas.height;

    const cols = Math.max(1, Math.floor(W / charWidth));
    const rows = Math.max(1, Math.floor(H / charHeight));

    // ── Sample pixels via offscreen canvas ──────────────────────
    if (!offscreenRef.current) {
      offscreenRef.current = document.createElement('canvas');
    }
    const off = offscreenRef.current;
    off.width  = cols;
    off.height = rows;
    const offCtx = off.getContext('2d');
    offCtx.drawImage(video, 0, 0, cols, rows);

    let pixelData;
    try {
      pixelData = offCtx.getImageData(0, 0, cols, rows).data;
    } catch (_) {
      return; // cross-origin video guard
    }

    // ── Render ASCII characters to main canvas ──────────────────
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

        // Perceived brightness (ITU-R BT.601)
        const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Map brightness → character (bright = sparse, dark = dense)
        const charIdx = Math.min(
          charCount - 1,
          Math.floor(brightness * charCount),
        );
        const ch = charset[charIdx];
        if (!ch || ch === ' ') continue; // skip spaces, already bg

        ctx.fillStyle = colorFn(r, g, b, brightness);
        ctx.fillText(ch, col * charWidth, row * charHeight);
      }
    }

    // ── FPS counter ─────────────────────────────────────────────
    frameCountRef.current++;
    if (now - lastFrameTimeRef.current >= 1000) {
      fpsRef.current = frameCountRef.current;
      frameCountRef.current = 0;
      lastFrameTimeRef.current = now;
    }
  }, [canvasRef, videoRef, fontSize, charsetKey, colorMode, measureCell]);

  /** ── Animation loop ─────────────────────────────────────────── */
  const loop = useCallback((now) => {
    if (!isRunningRef.current) return;
    drawFrame(now);
    rafRef.current = requestAnimationFrame(loop);
  }, [drawFrame]);

  /** ── Start / stop ───────────────────────────────────────────── */
  useEffect(() => {
    if (isPlaying) {
      isRunningRef.current = true;
      rafRef.current = requestAnimationFrame(loop);
    } else {
      isRunningRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      // Draw one static frame when paused (for seek preview)
      drawFrame(performance.now());
    }
    return () => {
      isRunningRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, loop, drawFrame]);

  /** ── Expose draw-on-demand (for seek updates) ─────────────────── */
  const drawOnce = useCallback(() => {
    drawFrame(performance.now());
  }, [drawFrame]);

  return { getFps: () => fpsRef.current, drawOnce };
}
