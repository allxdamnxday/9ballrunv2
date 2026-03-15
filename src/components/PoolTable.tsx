import { useEffect, useCallback, useRef } from 'react';
import { useCanvas } from '../hooks/useCanvas';
import { useTableStore } from '../stores/tableStore';
import { useAppStore } from '../stores/appStore';
import { useSimulationStore } from '../stores/simulationStore';
import { renderFrame } from '../rendering/renderer';
import { canvasToPhysics } from '../rendering/coordinates';
import { BALL_RADIUS, TABLE_WIDTH, TABLE_HEIGHT } from '../physics/constants';
import { dist } from '../physics/vector';
import { pockets } from '../lib/tableGeometry';
import type { Vector2 } from '../types/physics';

export default function PoolTable() {
  const { canvasRef, containerRef, width, height } = useCanvas();
  const dragRef = useRef<{ ballId: number; offset: Vector2 } | null>(null);

  // Render loop: runs outside React via rAF
  useEffect(() => {
    let rafId: number;
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { balls } = useTableStore.getState();
      const { selectedBall, mode, shotPlans, activeShotIndex } = useAppStore.getState();
      const { ghostBallPos, aimDirection, previewSnapshots } = useSimulationStore.getState();

      let targetBallId: number | null = null;
      if (mode === 'plan' && shotPlans[activeShotIndex]) {
        targetBallId = shotPlans[activeShotIndex].targetBall;
      }

      const overlays = mode === 'plan'
        ? {
            aimDirection,
            ghostBallPos,
            targetBallPos: targetBallId !== null
              ? balls.find(b => b.id === targetBallId)?.pos ?? null
              : null,
            targetPocketPos: shotPlans[activeShotIndex]
              ? pockets[shotPlans[activeShotIndex].targetPocket]?.pos ?? null
              : null,
            shotSnapshots: previewSnapshots,
            tipOffsetY: shotPlans[activeShotIndex]?.tipOffset?.y ?? 0,
          }
        : undefined;

      renderFrame(ctx, balls, width, height, selectedBall, targetBallId, overlays);
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [canvasRef, width, height]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const canvasPos: Vector2 = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    const physPos = canvasToPhysics(canvasPos, width, height);
    const { mode, selectedBall } = useAppStore.getState();
    const { balls } = useTableStore.getState();

    // Find clicked ball
    const clickedBall = balls.find(b => !b.pocketed && dist(b.pos, physPos) < BALL_RADIUS * 1.5);

    if (mode === 'place') {
      if (clickedBall) {
        // Start dragging
        dragRef.current = {
          ballId: clickedBall.id,
          offset: { x: physPos.x - clickedBall.pos.x, y: physPos.y - clickedBall.pos.y },
        };
        useAppStore.getState().selectBall(clickedBall.id);
      } else if (selectedBall !== null) {
        // Place selected ball from tray
        const existing = balls.find(b => b.id === selectedBall);
        if (!existing) {
          const clamped = clampToTable(physPos);
          useTableStore.getState().addBall(selectedBall, clamped);
        }
        useAppStore.getState().selectBall(null);
      }
    } else if (mode === 'sequence') {
      if (clickedBall && clickedBall.id > 0) {
        useAppStore.getState().addToSequence(clickedBall.id);
      }
    } else if (mode === 'plan') {
      // Set aim direction by clicking target area
      const cueBall = balls.find(b => b.id === 0);
      if (cueBall) {
        const aimDir: Vector2 = {
          x: physPos.x - cueBall.pos.x,
          y: physPos.y - cueBall.pos.y,
        };
        useSimulationStore.getState().setAimDirection(aimDir);
      }
    }
  }, [canvasRef, width, height]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const canvasPos: Vector2 = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    const physPos = canvasToPhysics(canvasPos, width, height);
    const clamped = clampToTable({
      x: physPos.x - dragRef.current.offset.x,
      y: physPos.y - dragRef.current.offset.y,
    });

    useTableStore.getState().setBallPosition(dragRef.current.ballId, clamped);
  }, [canvasRef, width, height]);

  const handleMouseUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  return (
    <div ref={containerRef} className="flex-1 flex items-center justify-center p-4 min-w-0">
      <canvas
        ref={canvasRef}
        className="cursor-crosshair rounded shadow-lg"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  );
}

function clampToTable(pos: Vector2): Vector2 {
  return {
    x: Math.max(BALL_RADIUS, Math.min(TABLE_WIDTH - BALL_RADIUS, pos.x)),
    y: Math.max(BALL_RADIUS, Math.min(TABLE_HEIGHT - BALL_RADIUS, pos.y)),
  };
}
