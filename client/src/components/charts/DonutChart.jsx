import { useEffect, useState } from 'react';

const SIZE = 180;
const RADIUS = 70;
const STROKE = 22;
const GAP = 3; // a small space between segments
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// Full class names, because Tailwind finds classes by reading the source text
const STROKE_CLASS = {
  new: 'stroke-blue-500',
  open: 'stroke-brand',
  pending: 'stroke-amber-500',
  resolved: 'stroke-violet-500',
  closed: 'stroke-slate-400',
};
const DOT_CLASS = {
  new: 'bg-blue-500',
  open: 'bg-brand',
  pending: 'bg-amber-500',
  resolved: 'bg-violet-500',
  closed: 'bg-slate-400',
};

// data looks like [{ key: 'open', value: 7 }, ...]; labels maps a key to its text
export default function DonutChart({ data, labels }) {
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(null);

  // Start with empty segments, then fill them on the next frame so they sweep in
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  let total = 0;
  for (const item of data) total = total + item.value;

  let offset = 0;
  const segments = data.map((item) => {
    const length = total === 0 ? 0 : (item.value / total) * CIRCUMFERENCE;
    const segment = { key: item.key, value: item.value, length: length, offset: offset };
    offset = offset + length;
    return segment;
  });

  return (
    <div className="flex flex-wrap items-center justify-center gap-8">
      <div className="relative">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={'0 0 ' + SIZE + ' ' + SIZE}
          role="img"
          aria-label={'Donut chart of ' + total + ' tickets by status'}
        >
          <g transform={'rotate(-90 ' + SIZE / 2 + ' ' + SIZE / 2 + ')'}>
            <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-slate-200" />

            {segments.map((segment) => {
              const visible = ready ? Math.max(segment.length - GAP, 0) : 0;
              return (
                <circle
                  key={segment.key}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  strokeWidth={active === segment.key ? STROKE + 4 : STROKE}
                  strokeDasharray={visible + ' ' + CIRCUMFERENCE}
                  strokeDashoffset={-segment.offset}
                  className={
                    STROKE_CLASS[segment.key] + ' transition-[stroke-dasharray,stroke-width,opacity] duration-700 ease-out'
                  }
                  style={{ opacity: active === null || active === segment.key ? 1 : 0.3 }}
                  onMouseEnter={() => setActive(segment.key)}
                  onMouseLeave={() => setActive(null)}
                />
              );
            })}
          </g>
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-heading text-3xl font-bold tabular-nums">{total}</span>
          <span className="text-xs text-muted">tickets</span>
        </div>
      </div>

      <ul className="grid min-w-44 gap-1.5">
        {segments.map((segment) => (
          <li
            key={segment.key}
            className="flex items-center gap-3 rounded px-2 py-1 hover:bg-slate-50"
            onMouseEnter={() => setActive(segment.key)}
            onMouseLeave={() => setActive(null)}
          >
            <span className={'size-2.5 rounded-full ' + DOT_CLASS[segment.key]} />
            <span className="flex-1">{labels[segment.key]}</span>
            <span className="tabular-nums">{segment.value}</span>
            <span className="w-10 text-right text-sm tabular-nums text-muted">
              {total === 0 ? '0%' : Math.round((segment.value / total) * 100) + '%'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}