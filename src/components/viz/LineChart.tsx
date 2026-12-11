import { ReactNode } from 'react';

export type Series = { name: string; color: string; points: { x: number; y: number }[]; dashed?: boolean; width?: number };
export type Band = { y0: number; y1: number; color: string; label?: string };
export type VLine = { x: number; color?: string; label?: string };
export type HLine = { y: number; color?: string; label?: string };
export type Dot = { x: number; y: number; color: string; r?: number; pulse?: boolean; label?: string };

export function LineChart({
  series, xDomain, yDomain, xLabel, yLabel, bands = [], vlines = [], hlines = [], dots = [], height = 220, xTicks, yTicks, legend = true, children, ariaLabel,
}: {
  series: Series[]; xDomain: [number, number]; yDomain: [number, number]; xLabel?: string; yLabel?: string; bands?: Band[]; vlines?: VLine[]; hlines?: HLine[]; dots?: Dot[]; height?: number; xTicks?: number[]; yTicks?: number[]; legend?: boolean; children?: (sx: (x: number) => number, sy: (y: number) => number) => ReactNode; ariaLabel?: string;
}) {
  const W = 600;
  const H = height;
  const m = { l: 44, r: 12, t: 10, b: xLabel ? 34 : 22 };
  const sx = (x: number) => m.l + ((x - xDomain[0]) / (xDomain[1] - xDomain[0])) * (W - m.l - m.r);
  const sy = (y: number) => H - m.b - ((y - yDomain[0]) / (yDomain[1] - yDomain[0])) * (H - m.t - m.b);
  const clampY = (y: number) => Math.max(yDomain[0], Math.min(yDomain[1], y));
  const xt = xTicks ?? ticks(xDomain);
  const yt = yTicks ?? ticks(yDomain);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={ariaLabel ?? yLabel}>
        {bands.map((b, i) => (
          <g key={i}>
            <rect x={m.l} width={W - m.l - m.r} y={sy(Math.min(b.y1, yDomain[1]))} height={Math.max(0, sy(Math.max(b.y0, yDomain[0])) - sy(Math.min(b.y1, yDomain[1])))} fill={b.color} />
            {b.label && <text x={W - m.r - 4} y={sy(Math.min(b.y1, yDomain[1])) + 11} textAnchor="end" className="fill-muted-foreground" fontSize={10}>{b.label}</text>}
          </g>
        ))}
        {yt.map((y) => (
          <g key={'y' + y}>
            <line x1={m.l} x2={W - m.r} y1={sy(y)} y2={sy(y)} stroke="hsl(var(--border))" strokeWidth={1} />
            <text x={m.l - 6} y={sy(y) + 3} textAnchor="end" fontSize={10} className="fill-muted-foreground">{fmtTick(y)}</text>
          </g>
        ))}
        {xt.map((x) => (
          <text key={'x' + x} x={sx(x)} y={H - m.b + 14} textAnchor="middle" fontSize={10} className="fill-muted-foreground">{fmtTick(x)}</text>
        ))}
        {xLabel && <text x={(W + m.l) / 2} y={H - 4} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{xLabel}</text>}
        {yLabel && <text x={12} y={m.t + (H - m.t - m.b) / 2} textAnchor="middle" fontSize={11} transform={`rotate(-90 12 ${m.t + (H - m.t - m.b) / 2})`} className="fill-muted-foreground">{yLabel}</text>}
        {hlines.map((l, i) => (
          <g key={'h' + i}>
            <line x1={m.l} x2={W - m.r} y1={sy(l.y)} y2={sy(l.y)} stroke={l.color ?? '#94a3b8'} strokeDasharray="4 4" strokeWidth={1.2} />
            {l.label && <text x={m.l + 4} y={sy(l.y) - 4} fontSize={10} fill={l.color ?? '#94a3b8'}>{l.label}</text>}
          </g>
        ))}
        {vlines.map((l, i) => (
          <g key={'v' + i}>
            <line x1={sx(l.x)} x2={sx(l.x)} y1={m.t} y2={H - m.b} stroke={l.color ?? '#94a3b8'} strokeDasharray="3 4" strokeWidth={1.2} />
            {l.label && <text x={sx(l.x) + 4} y={m.t + 10} fontSize={10} fill={l.color ?? '#94a3b8'}>{l.label}</text>}
          </g>
        ))}
        {series.map((s) =>
          s.points.length > 1 ? (
            <polyline key={s.name} fill="none" stroke={s.color} strokeWidth={s.width ?? 2.2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? '6 5' : undefined}
              points={s.points.map((p) => `${sx(p.x).toFixed(1)},${sy(clampY(p.y)).toFixed(1)}`).join(' ')} />
          ) : null,
        )}
        {children?.(sx, sy)}
        {dots.map((d, i) => (
          <g key={'d' + i}>
            {d.pulse && <circle cx={sx(d.x)} cy={sy(clampY(d.y))} r={(d.r ?? 5) + 2} fill={d.color} className="pulse-ring" />}
            <circle cx={sx(d.x)} cy={sy(clampY(d.y))} r={d.r ?? 5} fill={d.color} stroke="hsl(var(--background))" strokeWidth={2} />
            {d.label && <text x={sx(d.x) + 8} y={sy(clampY(d.y)) - 6} fontSize={11} fill={d.color} fontWeight={600}>{d.label}</text>}
          </g>
        ))}
      </svg>
      {legend && series.length > 1 && (
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 px-2 text-xs text-muted-foreground">
          {series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 rounded" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ticks([a, b]: [number, number], n = 5) {
  const span = b - a;
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => span / s <= n) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(6));
  return out;
}
function fmtTick(v: number) {
  if (Math.abs(v) >= 1000) return (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + 'k';
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}
