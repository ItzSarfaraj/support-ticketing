import { useState } from 'react';

const W = 640;
const H = 260;
const PAD = { left: 40, right: 16, top: 16, bottom: 34 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

// A smooth curve through the points. Each step leaves and arrives flat,
// so the line never dips below a point or overshoots.
function smoothPath(points) {
  let d = 'M ' + points[0].x + ' ' + points[0].y;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    const middle = (from.x + to.x) / 2;
    d += ' C ' + middle + ' ' + from.y + ', ' + middle + ' ' + to.y + ', ' + to.x + ' ' + to.y;
  }
  return d;
}

// data looks like [{ label: '2 Nov', value: 5 }, ...]
export default function AreaChart({ data, unit }) {
  const [active, setActive] = useState(null);

  const biggest = Math.max(0, ...data.map((item) => item.value));
  const top = Math.max(4, Math.ceil(biggest / 4) * 4); // a top that splits into 4 whole steps
  const ticks = [0, top / 4, top / 2, (top * 3) / 4, top];

  const baseY = PAD.top + INNER_H;
  const points = data.map((item, i) => ({
    x: data.length > 1 ? PAD.left + (i * INNER_W) / (data.length - 1) : PAD.left + INNER_W / 2,
    y: PAD.top + INNER_H - (item.value / top) * INNER_H,
  }));

  const line = smoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const area = line + ' L ' + last.x + ' ' + baseY + ' L ' + first.x + ' ' + baseY + ' Z';

  const columnWidth = data.length > 1 ? INNER_W / (data.length - 1) : INNER_W;

  return (
    <div className="relative" onMouseLeave={() => setActive(null)}>
      <svg
        viewBox={'0 0 ' + W + ' ' + H}
        className="w-full"
        role="img"
        aria-label={'Area chart of ' + unit + ' over the last ' + data.length + ' weeks'}
      >
        <defs>
          <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b6e78" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#0b6e78" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Gridlines and the numbers on the left */}
        {ticks.map((tick) => {
          const y = PAD.top + INNER_H - (tick / top) * INNER_H;
          return (
            <g key={tick}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} className="stroke-line" strokeDasharray="3 4" />
              <text x={PAD.left - 10} y={y + 4} textAnchor="end" className="fill-muted text-[11px]">
                {tick}
              </text>
            </g>
          );
        })}

        <path d={area} fill="url(#area-fill)" className="animate-fade" />
        <path
          d={line}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="1"
          strokeDasharray="1"
          className="animate-draw stroke-brand"
        />

        {/* A guide line under the hovered point */}
        {active !== null && (
          <line x1={points[active].x} x2={points[active].x} y1={PAD.top} y2={baseY} className="stroke-brand/40" />
        )}

        {/* Dots and week labels */}
        {points.map((point, i) => (
          <g key={data[i].label + i}>
            <circle
              cx={point.x}
              cy={point.y}
              r={active === i ? 6 : 3.5}
              strokeWidth={active === i ? 3 : 2}
              className={active === i ? 'fill-brand stroke-white' : 'fill-white stroke-brand'}
            />
            <text x={point.x} y={H - 10} textAnchor="middle" className="fill-muted text-[11px]">
              {data[i].label}
            </text>
          </g>
        ))}

        {/* Invisible columns that catch the mouse */}
        {points.map((point, i) => (
          <rect
            key={'hit-' + i}
            x={point.x - columnWidth / 2}
            y={PAD.top}
            width={columnWidth}
            height={INNER_H}
            fill="transparent"
            onMouseEnter={() => setActive(i)}
            onTouchStart={() => setActive(i)}
          />
        ))}
      </svg>

      {active !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-[135%] whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg"
          style={{ left: (points[active].x / W) * 100 + '%', top: (points[active].y / H) * 100 + '%' }}
        >
          <strong>{data[active].value}</strong> {unit} · week of {data[active].label}
        </div>
      )}

      {/* The same numbers as a table, for screen readers */}
      <table className="sr-only">
        <caption>{unit} per week</caption>
        <tbody>
          {data.map((item, i) => (
            <tr key={i}>
              <th>{item.label}</th>
              <td>{item.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}