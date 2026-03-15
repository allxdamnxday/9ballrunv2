import type { Vector2, Vector3 } from '../types/physics';

export const v2 = (x: number, y: number): Vector2 => ({ x, y });
export const v3 = (x: number, y: number, z: number): Vector3 => ({ x, y, z });

export const zero2: Vector2 = { x: 0, y: 0 };
export const zero3: Vector3 = { x: 0, y: 0, z: 0 };

export function add(a: Vector2, b: Vector2): Vector2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vector2, b: Vector2): Vector2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vector2, s: number): Vector2 {
  return { x: v.x * s, y: v.y * s };
}

export function dot(a: Vector2, b: Vector2): number {
  return a.x * b.x + a.y * b.y;
}

export function cross2d(a: Vector2, b: Vector2): number {
  return a.x * b.y - a.y * b.x;
}

export function mag(v: Vector2): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

export function mag3(v: Vector3): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function normalize(v: Vector2): Vector2 {
  const m = mag(v);
  if (m < 1e-12) return { x: 0, y: 0 };
  return { x: v.x / m, y: v.y / m };
}

export function dist(a: Vector2, b: Vector2): number {
  return mag(sub(a, b));
}

export function rotate(v: Vector2, angle: number): Vector2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

export function lerp2(a: Vector2, b: Vector2, t: number): Vector2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function add3(a: Vector3, b: Vector3): Vector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub3(a: Vector3, b: Vector3): Vector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale3(v: Vector3, s: number): Vector3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}
