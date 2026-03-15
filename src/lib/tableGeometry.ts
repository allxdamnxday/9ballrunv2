import type { Vector2 } from '../types/physics';
import { TABLE_WIDTH, TABLE_HEIGHT, CORNER_POCKET_RADIUS, SIDE_POCKET_RADIUS } from '../physics/constants';

export interface Pocket {
  id: number;
  pos: Vector2;
  radius: number;
  name: string;
}

export const pockets: Pocket[] = [
  { id: 0, pos: { x: 0, y: 0 }, radius: CORNER_POCKET_RADIUS, name: 'Bottom-Left' },
  { id: 1, pos: { x: TABLE_WIDTH / 2, y: 0 }, radius: SIDE_POCKET_RADIUS, name: 'Bottom-Side' },
  { id: 2, pos: { x: TABLE_WIDTH, y: 0 }, radius: CORNER_POCKET_RADIUS, name: 'Bottom-Right' },
  { id: 3, pos: { x: 0, y: TABLE_HEIGHT }, radius: CORNER_POCKET_RADIUS, name: 'Top-Left' },
  { id: 4, pos: { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT }, radius: SIDE_POCKET_RADIUS, name: 'Top-Side' },
  { id: 5, pos: { x: TABLE_WIDTH, y: TABLE_HEIGHT }, radius: CORNER_POCKET_RADIUS, name: 'Top-Right' },
];

export const diamonds: Vector2[] = (() => {
  const pts: Vector2[] = [];
  const dx = TABLE_WIDTH / 8;
  const dy = TABLE_HEIGHT / 4;
  for (let i = 1; i <= 7; i++) {
    pts.push({ x: i * dx, y: 0 });
    pts.push({ x: i * dx, y: TABLE_HEIGHT });
  }
  for (let i = 1; i <= 3; i++) {
    pts.push({ x: 0, y: i * dy });
    pts.push({ x: TABLE_WIDTH, y: i * dy });
  }
  return pts;
})();

export const headString = TABLE_WIDTH * 0.25;
export const footSpot: Vector2 = { x: TABLE_WIDTH * 0.75, y: TABLE_HEIGHT / 2 };
export const headSpot: Vector2 = { x: TABLE_WIDTH * 0.25, y: TABLE_HEIGHT / 2 };

export function isOnTable(pos: Vector2): boolean {
  return pos.x >= 0 && pos.x <= TABLE_WIDTH && pos.y >= 0 && pos.y <= TABLE_HEIGHT;
}
