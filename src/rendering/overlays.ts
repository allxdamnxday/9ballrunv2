import type { Vector2, SimState } from '../types/physics';
import { physicsToCanvas, physicsToCanvasScale } from './coordinates';
import { BALL_RADIUS } from '../physics/constants';
import { normalize, sub, scale, add } from '../physics/vector';

/**
 * Draw aim line from cue ball through a direction.
 */
export function drawAimLine(
  ctx: CanvasRenderingContext2D,
  cueBallPos: Vector2,
  aimDir: Vector2,
  canvasW: number,
  canvasH: number,
): void {
  const dir = normalize(aimDir);
  const start = physicsToCanvas(cueBallPos, canvasW, canvasH);
  const end = physicsToCanvas(add(cueBallPos, scale(dir, 3)), canvasW, canvasH);

  // Backward extension (faint)
  const back = physicsToCanvas(sub(cueBallPos, scale(dir, 1)), canvasW, canvasH);
  ctx.strokeStyle = 'rgba(126, 207, 130, 0.15)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(back.x, back.y);
  ctx.stroke();

  // Forward aim line
  ctx.strokeStyle = 'rgba(126, 207, 130, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * Draw ghost ball at the impact point.
 */
export function drawGhostBall(
  ctx: CanvasRenderingContext2D,
  pos: Vector2,
  canvasW: number,
  canvasH: number,
): void {
  const p = physicsToCanvas(pos, canvasW, canvasH);
  const r = physicsToCanvasScale(BALL_RADIUS, canvasW);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/**
 * Draw shot line from cue ball to ghost ball position.
 */
export function drawShotLine(
  ctx: CanvasRenderingContext2D,
  from: Vector2,
  to: Vector2,
  canvasW: number,
  canvasH: number,
): void {
  const start = physicsToCanvas(from, canvasW, canvasH);
  const end = physicsToCanvas(to, canvasW, canvasH);

  ctx.strokeStyle = '#7ecf82';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
}

/**
 * Draw predicted object ball path to pocket.
 */
export function drawObjectBallPath(
  ctx: CanvasRenderingContext2D,
  from: Vector2,
  to: Vector2,
  canvasW: number,
  canvasH: number,
): void {
  const start = physicsToCanvas(from, canvasW, canvasH);
  const end = physicsToCanvas(to, canvasW, canvasH);

  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  // Arrow at pocket
  const arrowLen = physicsToCanvasScale(0.04, canvasW);
  const angle = Math.atan2(-(end.y - start.y), end.x - start.x);
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(end.x - arrowLen * Math.cos(angle - 0.4), end.y + arrowLen * Math.sin(angle - 0.4));
  ctx.lineTo(end.x - arrowLen * Math.cos(angle + 0.4), end.y + arrowLen * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();
}

/**
 * Draw predicted cue ball path from simulation snapshots.
 */
export function drawCueBallPath(
  ctx: CanvasRenderingContext2D,
  snapshots: SimState[],
  canvasW: number,
  canvasH: number,
  tipOffsetY: number,
): void {
  if (snapshots.length < 2) return;

  // Color based on shot type
  let color: string;
  if (tipOffsetY > 0.1) color = '#ff8c42'; // follow = orange
  else if (tipOffsetY < -0.1) color = '#b066d4'; // draw = purple
  else color = '#42c6ff'; // stun = cyan

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();

  let started = false;
  for (const snapshot of snapshots) {
    const cueBall = snapshot.balls.find(b => b.id === 0);
    if (!cueBall || cueBall.pocketed) break;

    const p = physicsToCanvas(cueBall.pos, canvasW, canvasH);
    if (!started) {
      ctx.moveTo(p.x, p.y);
      started = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }

  ctx.stroke();
  ctx.setLineDash([]);

  // Leave position dot
  const lastSnapshot = snapshots[snapshots.length - 1];
  const cueBallFinal = lastSnapshot.balls.find(b => b.id === 0);
  if (cueBallFinal && !cueBallFinal.pocketed) {
    const p = physicsToCanvas(cueBallFinal.pos, canvasW, canvasH);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw tangent line at impact point (30° rule reference).
 */
export function drawTangentLine(
  ctx: CanvasRenderingContext2D,
  impactPoint: Vector2,
  tangentDir: Vector2,
  canvasW: number,
  canvasH: number,
): void {
  const dir = normalize(tangentDir);
  const start = physicsToCanvas(sub(impactPoint, scale(dir, 0.3)), canvasW, canvasH);
  const end = physicsToCanvas(add(impactPoint, scale(dir, 0.3)), canvasW, canvasH);

  ctx.strokeStyle = 'rgba(100, 220, 255, 0.3)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.setLineDash([]);
}
