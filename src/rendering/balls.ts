import type { BallState } from '../types/physics';
import { getBallVisual } from '../lib/ballColors';
import { physicsToCanvas, physicsToCanvasScale } from './coordinates';
import { BALL_RADIUS } from '../physics/constants';

export function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: BallState,
  canvasW: number,
  canvasH: number,
  options?: {
    selected?: boolean;
    target?: boolean;
    ghost?: boolean;
    pocketedFade?: number;
  },
): void {
  if (ball.pocketed && !options?.pocketedFade) return;

  const pos = physicsToCanvas(ball.pos, canvasW, canvasH);
  const r = physicsToCanvasScale(BALL_RADIUS, canvasW);
  const visual = getBallVisual(ball.id);

  ctx.save();

  // Pocketed fade
  if (options?.pocketedFade !== undefined) {
    ctx.globalAlpha = 1 - options.pocketedFade;
  }

  // Ghost ball (translucent)
  if (options?.ghost) {
    ctx.globalAlpha = 0.35;
  }

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(pos.x + r * 0.15, pos.y + r * 0.15, r, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base circle
  ctx.fillStyle = visual.fill;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Stripe for ball 9
  if (visual.stripe) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pos.x - r, pos.y - r * 0.35, r * 2, r * 0.7);
    ctx.restore();
  }

  // Number circle
  if (ball.id > 0) {
    const numberR = r * 0.42;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, numberR, 0, Math.PI * 2);
    ctx.fill();

    // Number text
    ctx.fillStyle = '#333333';
    ctx.font = `bold ${Math.round(r * 0.7)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ball.id), pos.x, pos.y + 0.5);
  }

  // Specular highlight
  const hlGrad = ctx.createRadialGradient(
    pos.x - r * 0.3, pos.y - r * 0.3, 0,
    pos.x - r * 0.3, pos.y - r * 0.3, r * 0.6,
  );
  hlGrad.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
  hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = hlGrad;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Selection ring
  if (options?.selected) {
    ctx.strokeStyle = '#7ecf82';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Target ring
  if (options?.target) {
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

export function drawAllBalls(
  ctx: CanvasRenderingContext2D,
  balls: BallState[],
  canvasW: number,
  canvasH: number,
  selectedBallId?: number | null,
  targetBallId?: number | null,
): void {
  for (const ball of balls) {
    drawBall(ctx, ball, canvasW, canvasH, {
      selected: ball.id === selectedBallId,
      target: ball.id === targetBallId,
    });
  }
}
