import { useAppStore } from '../stores/appStore';
import BallTray from './BallTray';
import SequenceList from './SequenceList';
import ShotPlanner from './ShotPlanner';
import AnimateControls from './AnimateControls';

const MODE_LABELS = {
  place: 'Place Balls',
  sequence: 'Set Order',
  plan: 'Plan Shots',
  animate: 'Animate',
} as const;

const MODE_ORDER: Array<'place' | 'sequence' | 'plan' | 'animate'> = [
  'place', 'sequence', 'plan', 'animate',
];

export default function Sidebar() {
  const mode = useAppStore(s => s.mode);
  const setMode = useAppStore(s => s.setMode);

  return (
    <div className="w-[300px] shrink-0 bg-pool-bg border-l border-pool-muted/30 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-pool-muted/30">
        <h1 className="font-display text-3xl text-pool-accent tracking-wide">
          9-Ball Planner
        </h1>
      </div>

      {/* Mode tabs */}
      <div className="flex border-b border-pool-muted/30">
        {MODE_ORDER.map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 py-2 text-xs font-mono transition-colors ${
              mode === m
                ? 'text-pool-accent border-b-2 border-pool-accent bg-pool-accent/5'
                : 'text-pool-muted hover:text-pool-text'
            }`}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>

      {/* Mode content */}
      <div className="flex-1 overflow-y-auto p-4">
        {mode === 'place' && <BallTray />}
        {mode === 'sequence' && <SequenceList />}
        {mode === 'plan' && <ShotPlanner />}
        {mode === 'animate' && <AnimateControls />}
      </div>
    </div>
  );
}
