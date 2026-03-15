import type { Vector2 } from '../types/physics';
import { TABLE_WIDTH, TABLE_HEIGHT } from '../physics/constants';

const RAIL_PADDING = 0.06; // meters of visual padding for rails

/**
 * Convert physics coordinates (meters) to canvas coordinates (pixels).
 * Physics: origin at bottom-left, y-up
 * Canvas: origin at top-left, y-down
 */
export function physicsToCanvas(
  pos: Vector2,
  canvasWidth: number,
  canvasHeight: number,
): Vector2 {
  const totalW = TABLE_WIDTH + 2 * RAIL_PADDING;
  const totalH = TABLE_HEIGHT + 2 * RAIL_PADDING;
  const scaleX = canvasWidth / totalW;
  const scaleY = canvasHeight / totalH;

  return {
    x: (pos.x + RAIL_PADDING) * scaleX,
    y: canvasHeight - (pos.y + RAIL_PADDING) * scaleY,
  };
}

/**
 * Convert canvas coordinates (pixels) to physics coordinates (meters).
 */
export function canvasToPhysics(
  canvasPos: Vector2,
  canvasWidth: number,
  canvasHeight: number,
): Vector2 {
  const totalW = TABLE_WIDTH + 2 * RAIL_PADDING;
  const totalH = TABLE_HEIGHT + 2 * RAIL_PADDING;
  const scaleX = canvasWidth / totalW;
  const scaleY = canvasHeight / totalH;

  return {
    x: canvasPos.x / scaleX - RAIL_PADDING,
    y: (canvasHeight - canvasPos.y) / scaleY - RAIL_PADDING,
  };
}

/**
 * Convert a physics distance (meters) to canvas pixels.
 */
export function physicsToCanvasScale(
  meters: number,
  canvasWidth: number,
): number {
  const totalW = TABLE_WIDTH + 2 * RAIL_PADDING;
  return meters * (canvasWidth / totalW);
}

/**
 * Get the canvas bounds for the playing surface (inside the cushions).
 */
export function getPlayingSurface(canvasWidth: number, canvasHeight: number) {
  const topLeft = physicsToCanvas({ x: 0, y: TABLE_HEIGHT }, canvasWidth, canvasHeight);
  const bottomRight = physicsToCanvas({ x: TABLE_WIDTH, y: 0 }, canvasWidth, canvasHeight);
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: bottomRight.x - topLeft.x,
    height: bottomRight.y - topLeft.y,
  };
}
