import type { BallState, SimState, Vector2 } from '../types/physics';
import { drawTable } from './table';
import { drawAllBalls } from './balls';
import { drawAimLine, drawGhostBall, drawShotLine, drawObjectBallPath, drawCueBallPath, drawTangentLine } from './overlays';

export interface RenderOverlays {
  aimDirection?: Vector2 | null;
  ghostBallPos?: Vector2 | null;
  targetBallPos?: Vector2 | null;
  targetPocketPos?: Vector2 | null;
  shotSnapshots?: SimState[] | null;
  tipOffsetY?: number;
  tangentDir?: Vector2 | null;
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  balls: BallState[],
  canvasW: number,
  canvasH: number,
  selectedBallId?: number | null,
  targetBallId?: number | null,
  overlays?: RenderOverlays,
): void {
  ctx.clearRect(0, 0, canvasW, canvasH);

  // 1. Table
  drawTable(ctx, canvasW, canvasH);

  // 2. Planning overlays (behind balls)
  if (overlays) {
    const cueBall = balls.find(b => b.id === 0);

    if (cueBall && overlays.aimDirection) {
      drawAimLine(ctx, cueBall.pos, overlays.aimDirection, canvasW, canvasH);
    }

    if (cueBall && overlays.ghostBallPos) {
      drawShotLine(ctx, cueBall.pos, overlays.ghostBallPos, canvasW, canvasH);
      drawGhostBall(ctx, overlays.ghostBallPos, canvasW, canvasH);
    }

    if (overlays.targetBallPos && overlays.targetPocketPos) {
      drawObjectBallPath(ctx, overlays.targetBallPos, overlays.targetPocketPos, canvasW, canvasH);
    }

    if (overlays.ghostBallPos && overlays.tangentDir) {
      drawTangentLine(ctx, overlays.ghostBallPos, overlays.tangentDir, canvasW, canvasH);
    }

    if (overlays.shotSnapshots) {
      drawCueBallPath(ctx, overlays.shotSnapshots, canvasW, canvasH, overlays.tipOffsetY ?? 0);
    }
  }

  // 3. Balls
  drawAllBalls(ctx, balls, canvasW, canvasH, selectedBallId, targetBallId);
}
