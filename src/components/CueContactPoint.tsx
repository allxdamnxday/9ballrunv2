import { useRef, useCallback, useState, useEffect } from 'react';
import type { Vector2 } from '../types/physics';

interface Props {
  value: Vector2;
  onChange: (offset: Vector2) => void;
}

export default function CueContactPoint({ value, onChange }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);

  const SIZE = 100;
  const CENTER = SIZE / 2;
  const RADIUS = SIZE / 2 - 8;

  const dotX = CENTER + value.x * RADIUS;
  const dotY = CENTER - value.y * RADIUS; // y is inverted in SVG

  const handlePointerEvent = useCallback(
    (e: React.PointerEvent | PointerEvent) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * SIZE;
      const y = ((e.clientY - rect.top) / rect.height) * SIZE;

      let nx = (x - CENTER) / RADIUS;
      let ny = -(y - CENTER) / RADIUS; // invert y

      // Clamp to unit circle
      const m = Math.sqrt(nx * nx + ny * ny);
      if (m > 1) {
        nx /= m;
        ny /= m;
      }

      onChange({ x: nx, y: ny });
    },
    [onChange],
  );

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => handlePointerEvent(e);
    const up = () => setDragging(false);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [dragging, handlePointerEvent]);

  // Dot color based on region
  let dotColor: string;
  if (value.y > 0.1) dotColor = '#ff8c42'; // follow
  else if (value.y < -0.1) dotColor = '#b066d4'; // draw
  else dotColor = '#42c6ff'; // stun

  // Label
  let label: string;
  const absX = Math.abs(value.x);
  const absY = Math.abs(value.y);
  if (absX < 0.15 && absY < 0.15) label = 'Center (stun)';
  else {
    const parts: string[] = [];
    if (value.y > 0.15) parts.push('Follow');
    else if (value.y < -0.15) parts.push('Draw');
    if (value.x > 0.15) parts.push('Right');
    else if (value.x < -0.15) parts.push('Left');
    label = parts.join(' + ') || 'Center';
    if (absX > 0.15) label += ' english';
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-pool-muted uppercase tracking-wider">Cue Contact</div>
      <div className="flex justify-center">
        <svg
          ref={svgRef}
          width={SIZE}
          height={SIZE}
          className="cursor-pointer"
          onPointerDown={(e) => {
            setDragging(true);
            handlePointerEvent(e);
          }}
        >
          {/* Ball circle */}
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="#e0e0e0" stroke="#888" strokeWidth={1.5} />

          {/* Crosshair */}
          <line x1={CENTER} y1={CENTER - RADIUS + 4} x2={CENTER} y2={CENTER + RADIUS - 4}
                stroke="rgba(0,0,0,0.15)" strokeWidth={0.5} />
          <line x1={CENTER - RADIUS + 4} y1={CENTER} x2={CENTER + RADIUS - 4} y2={CENTER}
                stroke="rgba(0,0,0,0.15)" strokeWidth={0.5} />

          {/* Labels */}
          <text x={CENTER} y={10} textAnchor="middle" fontSize={8} fill="#666">follow</text>
          <text x={CENTER} y={SIZE - 3} textAnchor="middle" fontSize={8} fill="#666">draw</text>
          <text x={6} y={CENTER + 3} textAnchor="start" fontSize={8} fill="#666">L</text>
          <text x={SIZE - 6} y={CENTER + 3} textAnchor="end" fontSize={8} fill="#666">R</text>

          {/* Contact point dot */}
          <circle cx={dotX} cy={dotY} r={6} fill={dotColor} stroke="#fff" strokeWidth={1.5} />
        </svg>
      </div>
      <div className="text-center text-xs" style={{ color: dotColor }}>
        {label}
      </div>
    </div>
  );
}
