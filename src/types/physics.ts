export interface Vector2 {
  x: number;
  y: number;
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export type BallMotionState = 'stationary' | 'sliding' | 'rolling' | 'spinning';

export interface BallState {
  id: number;
  pos: Vector2;
  vel: Vector2;
  angVel: Vector3;
  motionState: BallMotionState;
  pocketed: boolean;
}

export type EventType =
  | 'ball-ball'
  | 'ball-cushion'
  | 'ball-pocket'
  | 'sliding-rolling'
  | 'rolling-stationary'
  | 'spinning-stationary';

export interface SimEvent {
  type: EventType;
  time: number;
  ballIds: number[];
  data?: {
    cushionId?: number;
    pocketId?: number;
  };
}

export interface SimState {
  balls: BallState[];
  time: number;
  events: SimEvent[];
}
