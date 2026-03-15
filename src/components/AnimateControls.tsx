import { useAppStore } from '../stores/appStore';
import { useSimulationStore } from '../stores/simulationStore';
import { getSimDuration } from '../physics/simulation';

const SPEEDS = [0.25, 0.5, 1, 2];

export default function AnimateControls() {
  const isPlaying = useAppStore(s => s.isPlaying);
  const playbackSpeed = useAppStore(s => s.playbackSpeed);
  const animationTime = useAppStore(s => s.animationTime);
  const setPlaying = useAppStore(s => s.setPlaying);
  const setPlaybackSpeed = useAppStore(s => s.setPlaybackSpeed);
  const setAnimationTime = useAppStore(s => s.setAnimationTime);
  const setMode = useAppStore(s => s.setMode);
  const snapshots = useSimulationStore(s => s.snapshots);

  const duration = snapshots ? getSimDuration(snapshots) : 0;
  const progress = duration > 0 ? (animationTime / duration) * 100 : 0;

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pct = Number(e.target.value) / 100;
    setAnimationTime(pct * duration);
  };

  const handleRestart = () => {
    setAnimationTime(0);
    setPlaying(true);
  };

  return (
    <div className="space-y-5">
      {/* Play/Pause */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={handleRestart}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-pool-muted/20 hover:bg-pool-muted/30 text-pool-text transition-colors"
          title="Restart"
        >
          ⟲
        </button>
        <button
          onClick={() => setPlaying(!isPlaying)}
          className="w-14 h-14 flex items-center justify-center rounded-full bg-pool-accent/20 hover:bg-pool-accent/30 text-pool-accent transition-colors text-2xl"
        >
          {isPlaying ? '⏸' : '▶'}
        </button>
      </div>

      {/* Timeline scrub */}
      <div className="space-y-1">
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(progress)}
          onChange={handleScrub}
          className="w-full h-2 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #7ecf82 ${progress}%, rgba(90,122,92,0.3) ${progress}%)`,
          }}
        />
        <div className="flex justify-between text-xs text-pool-muted font-mono">
          <span>{animationTime.toFixed(2)}s</span>
          <span>{duration.toFixed(2)}s</span>
        </div>
      </div>

      {/* Speed selector */}
      <div className="space-y-2">
        <div className="text-xs text-pool-muted uppercase tracking-wider">Speed</div>
        <div className="flex gap-1">
          {SPEEDS.map(s => (
            <button
              key={s}
              onClick={() => setPlaybackSpeed(s)}
              className={`flex-1 py-1.5 text-xs rounded transition-colors ${
                playbackSpeed === s
                  ? 'bg-pool-accent text-pool-bg'
                  : 'bg-pool-muted/10 text-pool-muted hover:text-pool-text'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Event info */}
      {snapshots && (
        <div className="space-y-1">
          <div className="text-xs text-pool-muted uppercase tracking-wider">Events</div>
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            {snapshots
              .filter(s => s.events.length > 0)
              .flatMap(s => s.events)
              .map((event, i) => (
                <div
                  key={i}
                  className="text-xs px-2 py-1 bg-pool-muted/5 rounded text-pool-muted"
                >
                  <span className="font-mono">{event.time.toFixed(3)}s</span>{' '}
                  <span>{event.type}</span>{' '}
                  <span>balls: {event.ballIds.join(', ')}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Back button */}
      <button
        onClick={() => {
          setPlaying(false);
          setMode('plan');
        }}
        className="w-full px-3 py-2 text-sm text-pool-muted hover:text-pool-text transition-colors"
      >
        ← Back to Planning
      </button>
    </div>
  );
}
