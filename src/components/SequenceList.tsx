import { useAppStore } from '../stores/appStore';
import { useTableStore } from '../stores/tableStore';
import { getBallVisual, getBallName } from '../lib/ballColors';
import type { ShotPlan } from '../types/app';

export default function SequenceList() {
  const runOrder = useAppStore(s => s.runOrder);
  const clearSequence = useAppStore(s => s.clearSequence);
  const autoSequence = useAppStore(s => s.autoSequence);
  const removeFromSequence = useAppStore(s => s.removeFromSequence);
  const setMode = useAppStore(s => s.setMode);
  const setShotPlans = useAppStore(s => s.setShotPlans);
  const balls = useTableStore(s => s.balls);

  const placedBallIds = balls.filter(b => b.id > 0).map(b => b.id);
  const remainingBalls = placedBallIds.filter(id => !runOrder.includes(id));

  const handlePlanShots = () => {
    // Create default shot plans from run order
    const plans: ShotPlan[] = runOrder.map((ballId) => ({
      targetBall: ballId,
      targetPocket: 0,
      tipOffset: { x: 0, y: 0 },
      power: 0.4,
      aimAngle: 0,
    }));
    setShotPlans(plans);
    setMode('plan');
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-pool-muted">
        Click balls on the table to set the run-out order.
      </p>

      {runOrder.length > 0 && (
        <div className="space-y-1">
          {runOrder.map((ballId, index) => {
            const visual = getBallVisual(ballId);
            return (
              <div
                key={ballId}
                className="flex items-center gap-3 px-3 py-2 bg-pool-muted/10 rounded group"
              >
                <span className="text-pool-muted text-xs w-4">{index + 1}.</span>
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ backgroundColor: visual.fill, color: visual.textColor }}
                >
                  {ballId}
                </div>
                <span className="text-sm flex-1">{getBallName(ballId)}</span>
                <button
                  onClick={() => removeFromSequence(ballId)}
                  className="text-red-400/50 hover:text-red-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}

      {remainingBalls.length > 0 && (
        <div className="text-xs text-pool-muted">
          Remaining: {remainingBalls.map(id => `${id}-ball`).join(', ')}
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={autoSequence}
          className="flex-1 px-3 py-2 bg-pool-accent/10 text-pool-accent text-sm rounded hover:bg-pool-accent/20 transition-colors"
        >
          Auto (1-9)
        </button>
        <button
          onClick={clearSequence}
          className="flex-1 px-3 py-2 bg-red-500/10 text-red-400 text-sm rounded hover:bg-red-500/20 transition-colors"
        >
          Clear
        </button>
      </div>

      {runOrder.length > 0 && (
        <button
          onClick={handlePlanShots}
          className="w-full px-4 py-3 bg-pool-accent text-pool-bg font-display text-lg rounded hover:bg-pool-accent/90 transition-colors"
        >
          Plan Shots →
        </button>
      )}
    </div>
  );
}
