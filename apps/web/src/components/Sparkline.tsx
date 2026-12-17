import { useElementWidth } from '../hooks/useElementWidth.js';
import { sparkY } from '../lib/scale.js';
import type { Chart } from '../types.js';

const radius = 2.5;

export function Sparkline(chart: Chart) {
  const { ref, width, height } = useElementWidth();
  const hasReadings = chart.points.some((p) => p.value !== null);
  return (
    <div ref={ref} className="h-10 w-full max-w-trend lg:max-w-none lg:h-spark">
      {!hasReadings ? (
        <span>No readings</span>
      ) : (
        width > 2 * radius &&
        height > 2 * radius && <Plot {...chart} width={width} height={height} />
      )}
    </div>
  );
}

function Plot({
  points: samples,
  label,
  max,
  width,
  height,
}: Chart & { width: number; height: number }) {
  // Keep the first and last markers inside the chart even in narrow table cells.
  const step = (width - 2 * radius) / samples.length;
  const points = samples.map((s, i) =>
    s.value === null
      ? null
      : {
          x: radius + (i + 0.5) * step,
          y: sparkY(s.value, max, height),
          flag: s.flag,
        },
  );
  const path = points
    .map((p, i) => (p ? (points[i - 1] ? 'L' : 'M') + p.x + ',' + p.y : ''))
    .join(' ');

  return (
    <svg
      className="w-full h-full motion-safe:animate-trace"
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
    >
      {samples.map(
        (d, i) =>
          d.weekend && (
            <rect
              key={d.date}
              x={radius + i * step}
              width={step}
              height={height}
              className="fill-weekend"
            />
          ),
      )}
      <path
        className="stroke-accent"
        d={path}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {points.map(
        (p, i) =>
          p &&
          (p.flag || (!points[i - 1] && !points[i + 1])) && (
            <circle
              key={i}
              className={p.flag ? 'flagged fill-flag' : 'fill-accent'}
              cx={p.x}
              cy={p.y}
              r={radius}
            />
          ),
      )}
    </svg>
  );
}
