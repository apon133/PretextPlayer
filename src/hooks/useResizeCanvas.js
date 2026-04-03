import { useEffect } from 'react';

export const useResizeCanvas = ({ wrapperRef, canvasRef, isPlaying, hasVideo, drawOnce }) => {
  useEffect(() => {
    if (!wrapperRef.current) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.floor(width);
        canvas.height = Math.floor(height);
      }
      if (!isPlaying && hasVideo) drawOnce();
    });
    ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, [wrapperRef, canvasRef, isPlaying, hasVideo, drawOnce]);
};
