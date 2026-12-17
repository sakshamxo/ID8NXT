import type { Chart } from '../types.js';
export function Sparkline({ points: samples, label, min, max }: Chart) {
  if (!samples.some((s) => s.value !== null)) return <span>No readings</span>;
  const step = 150 / samples.length;
  const points = samples.map((s, i) =>
    s.value === null
      ? null
      : {
          x: (i + 0.5) * step,
          y: max === min ? 16 : 27 - ((s.value - min) * 22) / (max - min),
          flag: s.flag,
        },
  );
  const path = points
    .map((p, i) => (p ? (points[i - 1] ? 'L' : 'M') + p.x + ',' + p.y : ''))
    .join(' ');

  return (
    <svg
      className="spark"
      role="img"
      aria-label={label}
      viewBox="0 0 150 32"
      preserveAspectRatio="none"
    >
      {samples.map(
        (d, i) =>
          d.weekend && (
            <rect key={d.date} x={i * step} width={step} height="32" className="weekend" />
          ),
      )}
      <path
        className="line"
        d={path}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {points.map(
        (p, i) =>
          p &&
          (p.flag || (!points[i - 1] && !points[i + 1])) && (
            <circle key={i} className={p.flag ? 'flagged' : 'point'} cx={p.x} cy={p.y} r="2.2" />
          ),
      )}
    </svg>
  );
}
