export interface BallVisual {
  fill: string;
  stripe: boolean;
  textColor: string;
}

const ballVisuals: Record<number, BallVisual> = {
  0: { fill: '#f0f0f0', stripe: false, textColor: '#333' },
  1: { fill: '#f5d000', stripe: false, textColor: '#333' },
  2: { fill: '#003da5', stripe: false, textColor: '#fff' },
  3: { fill: '#d42426', stripe: false, textColor: '#fff' },
  4: { fill: '#5c2d82', stripe: false, textColor: '#fff' },
  5: { fill: '#f26522', stripe: false, textColor: '#fff' },
  6: { fill: '#00843d', stripe: false, textColor: '#fff' },
  7: { fill: '#6d1a1a', stripe: false, textColor: '#fff' },
  8: { fill: '#1a1a1a', stripe: false, textColor: '#fff' },
  9: { fill: '#f5d000', stripe: true, textColor: '#333' },
};

export function getBallVisual(id: number): BallVisual {
  return ballVisuals[id] ?? ballVisuals[0];
}

export function getBallName(id: number): string {
  if (id === 0) return 'Cue';
  return `${id}-Ball`;
}
