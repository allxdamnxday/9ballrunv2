import { useEffect, useRef } from 'react';
import { useAppStore } from '../stores/appStore';
import { useSimulationStore } from '../stores/simulationStore';
import { useTableStore } from '../stores/tableStore';
import { getStateAtTime } from '../physics/interpolation';
import { getSimDuration } from '../physics/simulation';

export function useAnimation() {
  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(0);
  const offsetRef = useRef<number>(0);

  useEffect(() => {
    const tick = () => {
      const { isPlaying, playbackSpeed, animationTime, setAnimationTime, setPlaying } =
        useAppStore.getState();
      const { snapshots } = useSimulationStore.getState();

      if (!isPlaying || !snapshots) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const now = performance.now() / 1000;
      if (startRef.current === 0) {
        startRef.current = now;
        offsetRef.current = animationTime;
      }

      const elapsed = (now - startRef.current) * playbackSpeed + offsetRef.current;
      const duration = getSimDuration(snapshots);

      if (elapsed >= duration) {
        setAnimationTime(duration);
        setPlaying(false);
        startRef.current = 0;

        // Update ball positions to final state
        const finalBalls = getStateAtTime(snapshots, snapshots[0].time + duration);
        useTableStore.getState().setBalls(finalBalls);
      } else {
        setAnimationTime(elapsed);
        const balls = getStateAtTime(snapshots, snapshots[0].time + elapsed);
        useTableStore.getState().setBalls(balls);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // Reset start time when play state changes
  useEffect(() => {
    const unsub = useAppStore.subscribe(
      (state) => {
        if (state.isPlaying) {
          startRef.current = 0;
        }
      },
    );
    return unsub;
  }, []);
}
