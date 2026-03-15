import { useRef, useEffect, useState, useCallback } from 'react';

const ASPECT_RATIO = 2; // width:height = 2:1

export function useCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });

  const updateSize = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const containerW = container.clientWidth;
    const containerH = container.clientHeight;

    let w: number, h: number;
    if (containerW / containerH > ASPECT_RATIO) {
      h = containerH;
      w = h * ASPECT_RATIO;
    } else {
      w = containerW;
      h = w / ASPECT_RATIO;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }

    setDimensions({ width: w, height: h });
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => updateSize());
    observer.observe(container);
    updateSize();

    return () => observer.disconnect();
  }, [updateSize]);

  return { canvasRef, containerRef, ...dimensions };
}
