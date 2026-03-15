import { TABLE_WIDTH, TABLE_HEIGHT } from '../physics/constants';
import { pockets, diamonds } from '../lib/tableGeometry';
import { physicsToCanvas, physicsToCanvasScale, getPlayingSurface } from './coordinates';

export function drawTable(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
): void {
  // Background
  ctx.fillStyle = '#0d1110';
  ctx.fillRect(0, 0, w, h);

  // Rails (wood)
  const railWidth = physicsToCanvasScale(0.06, w);
  const surface = getPlayingSurface(w, h);

  // Outer rail
  ctx.fillStyle = '#3d2010';
  ctx.fillRect(
    surface.x - railWidth,
    surface.y - railWidth,
    surface.width + 2 * railWidth,
    surface.height + 2 * railWidth,
  );

  // Rail inner bevel
  const bevel = railWidth * 0.15;
  ctx.fillStyle = '#5a3520';
  ctx.fillRect(
    surface.x - bevel,
    surface.y - bevel,
    surface.width + 2 * bevel,
    surface.height + 2 * bevel,
  );

  // Felt
  const cx = surface.x + surface.width / 2;
  const cy = surface.y + surface.height / 2;
  const feltGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, surface.width * 0.7);
  feltGrad.addColorStop(0, '#1e7a35');
  feltGrad.addColorStop(1, '#155c28');
  ctx.fillStyle = feltGrad;
  ctx.fillRect(surface.x, surface.y, surface.width, surface.height);

  // Diamonds
  ctx.fillStyle = '#c8a84e';
  for (const diamond of diamonds) {
    const p = physicsToCanvas(diamond, w, h);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head string line
  const headX = physicsToCanvas({ x: TABLE_WIDTH * 0.25, y: 0 }, w, h).x;
  const topY = physicsToCanvas({ x: 0, y: TABLE_HEIGHT }, w, h).y;
  const botY = physicsToCanvas({ x: 0, y: 0 }, w, h).y;
  ctx.strokeStyle = 'rgba(200, 200, 200, 0.15)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(headX, topY);
  ctx.lineTo(headX, botY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Foot spot
  const footSpot = physicsToCanvas({ x: TABLE_WIDTH * 0.75, y: TABLE_HEIGHT / 2 }, w, h);
  ctx.fillStyle = 'rgba(200, 200, 200, 0.3)';
  ctx.beginPath();
  ctx.arc(footSpot.x, footSpot.y, 3, 0, Math.PI * 2);
  ctx.fill();

  // Pockets
  for (const pocket of pockets) {
    const p = physicsToCanvas(pocket.pos, w, h);
    const r = physicsToCanvasScale(pocket.radius, w);

    // Pocket depth gradient
    const pocketGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    pocketGrad.addColorStop(0, '#050505');
    pocketGrad.addColorStop(0.7, '#0a0a0a');
    pocketGrad.addColorStop(1, '#1a1a1a');
    ctx.fillStyle = pocketGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
