import { useCallback, useEffect, useRef } from 'react';
import { useAppStore } from '../stores/appStore';
import { useTableStore } from '../stores/tableStore';
import { useSimulationStore } from '../stores/simulationStore';
import { getBallVisual, getBallName } from '../lib/ballColors';
import { pockets } from '../lib/tableGeometry';
import CueContactPoint from './CueContactPoint';
import PowerSlider from './PowerSlider';
import { simulateShot } from '../physics/simulation';
import { applyCueStrike } from '../physics/cueStrike';
import { normalize, sub } from '../physics/vector';
import type { Vector2, SimState } from '../types/physics';

export default function ShotPlanner() {
  const shotPlans = useAppStore(s => s.shotPlans);
  const activeShotIndex = useAppStore(s => s.activeShotIndex);
  const updateShotPlan = useAppStore(s => s.updateShotPlan);
  const setActiveShotIndex = useAppStore(s => s.setActiveShotIndex);
  const setMode = useAppStore(s => s.setMode);
  const setPlaying = useAppStore(s => s.setPlaying);
  const setAnimationTime = useAppStore(s => s.setAnimationTime);
  const balls = useTableStore(s => s.balls);
  const setSnapshots = useSimulationStore(s => s.setSnapshots);
  const setPreviewSnapshots = useSimulationStore(s => s.setPreviewSnapshots);
  const setGhostBallPos = useSimulationStore(s => s.setGhostBallPos);
  const setAimDirection = useSimulationStore(s => s.setAimDirection);

  const plan = shotPlans[activeShotIndex];
  const previewTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Compute preview on parameter changes
  const updatePreview = useCallback(() => {
    if (!plan) return;
    const cueBall = balls.find(b => b.id === 0);
    const targetBall = balls.find(b => b.id === plan.targetBall);
    if (!cueBall || !targetBall) return;

    const pocketPos = pockets[plan.targetPocket]?.pos;
    if (!pocketPos) return;

    // Compute aim direction: cue ball → ghost ball position
    // Ghost ball position: object ball - direction_to_pocket * 2R
    const objToPocket = normalize(sub(pocketPos, targetBall.pos));
    const ghostPos: Vector2 = {
      x: targetBall.pos.x - objToPocket.x * 0.02862 * 2,
      y: targetBall.pos.y - objToPocket.y * 0.02862 * 2,
    };

    setGhostBallPos(ghostPos);

    const aimDir = normalize(sub(ghostPos, cueBall.pos));
    setAimDirection(aimDir);

    // Run lightweight simulation for preview
    const struckCue = applyCueStrike(cueBall, aimDir, plan.power, plan.tipOffset);
    const simState: SimState = {
      balls: balls.map(b => (b.id === 0 ? struckCue : { ...b, pos: { ...b.pos }, vel: { ...b.vel }, angVel: { ...b.angVel } })),
      time: 0,
      events: [],
    };

    try {
      const snapshots = simulateShot(simState);
      setPreviewSnapshots(snapshots);
    } catch {
      setPreviewSnapshots(null);
    }
  }, [plan, balls, setGhostBallPos, setAimDirection, setPreviewSnapshots]);

  useEffect(() => {
    clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(updatePreview, 150);
    return () => clearTimeout(previewTimerRef.current);
  }, [updatePreview]);

  // Run full simulation (all shots chained)
  const handleSimulate = () => {
    let currentBalls = balls.map(b => ({ ...b, pos: { ...b.pos }, vel: { ...b.vel }, angVel: { ...b.angVel } }));
    const allSnapshots: SimState[] = [];

    let timeOffset = 0;

    for (const sp of shotPlans) {
      const cueBall = currentBalls.find(b => b.id === 0);
      const targetBall = currentBalls.find(b => b.id === sp.targetBall);
      if (!cueBall || !targetBall || cueBall.pocketed) break;

      const pocketPos = pockets[sp.targetPocket]?.pos;
      if (!pocketPos) break;

      const objToPocket = normalize(sub(pocketPos, targetBall.pos));
      const ghostPos: Vector2 = {
        x: targetBall.pos.x - objToPocket.x * 0.02862 * 2,
        y: targetBall.pos.y - objToPocket.y * 0.02862 * 2,
      };
      const aimDir = normalize(sub(ghostPos, cueBall.pos));

      const struckCue = applyCueStrike(cueBall, aimDir, sp.power, sp.tipOffset);
      const simState: SimState = {
        balls: currentBalls.map(b =>
          b.id === 0 ? struckCue : { ...b, pos: { ...b.pos }, vel: { ...b.vel }, angVel: { ...b.angVel } },
        ),
        time: timeOffset,
        events: [],
      };

      const snapshots = simulateShot(simState);
      allSnapshots.push(...snapshots);

      // Use final state as starting point for next shot
      if (snapshots.length > 0) {
        const finalState = snapshots[snapshots.length - 1];
        currentBalls = finalState.balls.map(b => ({
          ...b,
          pos: { ...b.pos },
          vel: { ...b.vel },
          angVel: { ...b.angVel },
        }));
        timeOffset = finalState.time + 0.5; // 0.5s pause between shots
      }
    }

    setSnapshots(allSnapshots);
    setAnimationTime(0);
    setPlaying(true);
    setMode('animate');
  };

  if (!plan) {
    return <div className="text-pool-muted text-sm">No shots planned.</div>;
  }

  const visual = getBallVisual(plan.targetBall);

  return (
    <div className="space-y-5">
      {/* Shot navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setActiveShotIndex(Math.max(0, activeShotIndex - 1))}
          disabled={activeShotIndex === 0}
          className="px-2 py-1 text-sm text-pool-muted hover:text-pool-text disabled:opacity-30"
        >
          ← Prev
        </button>
        <span className="text-sm font-mono">
          Shot {activeShotIndex + 1} / {shotPlans.length}
        </span>
        <button
          onClick={() => setActiveShotIndex(Math.min(shotPlans.length - 1, activeShotIndex + 1))}
          disabled={activeShotIndex >= shotPlans.length - 1}
          className="px-2 py-1 text-sm text-pool-muted hover:text-pool-text disabled:opacity-30"
        >
          Next →
        </button>
      </div>

      {/* Target ball + pocket */}
      <div className="flex items-center gap-3 p-3 bg-pool-muted/10 rounded">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
          style={{ backgroundColor: visual.fill, color: visual.textColor }}
        >
          {plan.targetBall}
        </div>
        <div className="flex-1">
          <div className="text-sm font-medium">{getBallName(plan.targetBall)}</div>
          <select
            value={plan.targetPocket}
            onChange={(e) => updateShotPlan(activeShotIndex, { targetPocket: Number(e.target.value) })}
            className="text-xs bg-transparent text-pool-muted border-none outline-none cursor-pointer"
          >
            {pockets.map((p) => (
              <option key={p.id} value={p.id} className="bg-pool-bg">
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Cue contact point */}
      <CueContactPoint
        value={plan.tipOffset}
        onChange={(tipOffset) => updateShotPlan(activeShotIndex, { tipOffset })}
      />

      {/* Power slider */}
      <PowerSlider
        value={plan.power}
        onChange={(power) => updateShotPlan(activeShotIndex, { power })}
      />

      {/* Shot list */}
      <div className="space-y-1">
        <div className="text-xs text-pool-muted uppercase tracking-wider mb-2">Run Order</div>
        {shotPlans.map((sp, i) => {
          const v = getBallVisual(sp.targetBall);
          const pk = pockets[sp.targetPocket];
          return (
            <button
              key={i}
              onClick={() => setActiveShotIndex(i)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left transition-colors ${
                i === activeShotIndex ? 'bg-pool-accent/10 text-pool-accent' : 'text-pool-muted hover:text-pool-text'
              }`}
            >
              <div
                className="w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold"
                style={{ backgroundColor: v.fill, color: v.textColor }}
              >
                {sp.targetBall}
              </div>
              <span className="text-xs flex-1">{pk?.name ?? 'TBD'}</span>
            </button>
          );
        })}
      </div>

      {/* Actions */}
      <div className="space-y-2 pt-2">
        <button
          onClick={handleSimulate}
          className="w-full px-4 py-3 bg-pool-accent text-pool-bg font-display text-lg rounded hover:bg-pool-accent/90 transition-colors"
        >
          Simulate →
        </button>
        <button
          onClick={() => setMode('sequence')}
          className="w-full px-3 py-2 text-sm text-pool-muted hover:text-pool-text transition-colors"
        >
          ← Back to Sequence
        </button>
      </div>
    </div>
  );
}
