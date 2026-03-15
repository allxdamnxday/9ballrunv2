import { useAppStore } from '../stores/appStore';
import { useTableStore } from '../stores/tableStore';
import { getBallVisual, getBallName } from '../lib/ballColors';

const BALL_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function BallTray() {
  const selectedBall = useAppStore(s => s.selectedBall);
  const selectBall = useAppStore(s => s.selectBall);
  const balls = useTableStore(s => s.balls);
  const clearTable = useTableStore(s => s.clearTable);
  const randomRack = useTableStore(s => s.randomRack);

  const placedIds = new Set(balls.map(b => b.id));

  return (
    <div className="space-y-4">
      <p className="text-sm text-pool-muted">
        Click a ball below, then click on the table to place it.
      </p>

      <div className="grid grid-cols-5 gap-2">
        {BALL_IDS.map((id) => {
          const visual = getBallVisual(id);
          const placed = placedIds.has(id);
          const selected = selectedBall === id;

          return (
            <button
              key={id}
              onClick={() => {
                if (!placed) selectBall(selected ? null : id);
              }}
              disabled={placed}
              className={`w-10 h-10 rounded-full relative transition-all flex items-center justify-center text-xs font-bold ${
                placed
                  ? 'opacity-30 cursor-not-allowed'
                  : selected
                    ? 'ring-2 ring-pool-accent ring-offset-2 ring-offset-pool-bg scale-110'
                    : 'hover:scale-105 cursor-pointer'
              }`}
              style={{ backgroundColor: visual.fill }}
              title={getBallName(id)}
            >
              {visual.stripe && (
                <div className="absolute inset-y-[35%] inset-x-0 bg-white rounded-sm" />
              )}
              <span className="relative bg-white text-gray-800 w-4 h-4 rounded-full flex items-center justify-center text-[10px] leading-none">
                {id === 0 ? '' : id}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-2">
        <button
          onClick={randomRack}
          className="flex-1 px-3 py-2 bg-pool-accent/10 text-pool-accent text-sm rounded hover:bg-pool-accent/20 transition-colors"
        >
          Random Rack
        </button>
        <button
          onClick={() => { clearTable(); selectBall(null); }}
          className="flex-1 px-3 py-2 bg-red-500/10 text-red-400 text-sm rounded hover:bg-red-500/20 transition-colors"
        >
          Clear Table
        </button>
      </div>

      <div className="text-xs text-pool-muted">
        {balls.length} / 10 balls placed
      </div>
    </div>
  );
}
