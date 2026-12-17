import { useEffect, useState } from 'react';
import { show } from '../lib/format.js';
import type { Format } from '../types.js';
export function AnimatedNumber({ value, format }: { value: number | null; format: Format }) {
  const [fraction, setFraction] = useState(() =>
    window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches ? 0 : 1,
  );
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: no-preference)');
    if (!motion?.matches) {
      setFraction(1);
      return;
    }
    const start = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 180));
      setFraction(1 - (1 - progress) ** 3);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stop = () => {
      cancelAnimationFrame(frame);
      setFraction(1);
    };
    motion.addEventListener('change', stop);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', stop);
    };
  }, [value]);
  return (
    <strong className="value text-right leading-[1.22] tracking-[-0.04em]">
      <span aria-hidden>{value === null ? 'N/A' : format(value * fraction)}</span>
      <span className="sr-only">{show(value, format)}</span>
    </strong>
  );
}
