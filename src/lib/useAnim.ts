import { useEffect, useRef, useState } from 'react';

/** Returns a phase 0..1 that loops every `period` ms. Paused when reduced motion is preferred. */
export function useLoop(period: number, running = true) {
  const [phase, setPhase] = useState(0);
  const start = useRef<number | null>(null);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!running || reduce) return;
    let raf = 0;
    const tick = (t: number) => {
      if (start.current === null) start.current = t;
      setPhase(((t - start.current) % period) / period);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [period, running]);
  return phase;
}
