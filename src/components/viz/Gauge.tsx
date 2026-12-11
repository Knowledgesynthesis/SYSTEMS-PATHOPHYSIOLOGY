import { cn } from '@/lib/utils';

const SHORT: Record<string, string> = { Respiratory: 'Lungs', Cardiovascular: 'Heart', Hemostasis: 'Clotting', Coagulation: 'Clotting', Neurologic: 'Brain' };

/** Segmented organ ring: each organ is an arc; fill = points / max. */
export function OrganRing({ organs, max = 4, total, totalLabel = 'total', size = 220 }: { organs: { name: string; pts: number; color: string }[]; max?: number; total: number; totalLabel?: string; size?: number }) {
  const cx = 110, cy = 110, r = 84, w = 22;
  const n = organs.length;
  const gap = 4;
  const seg = 360 / n;
  return (
    <svg viewBox="-24 -4 268 228" width={size * 268 / 220} height={size * 228 / 220} className="mx-auto h-auto max-w-full" role="img" aria-label={`Score ${total}`}>
      {organs.map((o, i) => {
        const a0 = i * seg + gap / 2 - 90;
        const a1 = (i + 1) * seg - gap / 2 - 90;
        const af = a0 + ((a1 - a0) * Math.min(o.pts, max)) / max;
        const mid = (a0 + a1) / 2;
        const lx = cx + (r + w / 2 + 12) * Math.cos((mid * Math.PI) / 180);
        const ly = cy + (r + w / 2 + 12) * Math.sin((mid * Math.PI) / 180);
        return (
          <g key={o.name}>
            <path d={arc(cx, cy, r, a0, a1)} stroke="hsl(var(--secondary))" strokeWidth={w} fill="none" />
            {o.pts > 0 && <path d={arc(cx, cy, r, a0, af)} stroke={o.color} strokeWidth={w} fill="none" style={{ transition: 'all .4s' }} />}
            <text x={cx + r * Math.cos((mid * Math.PI) / 180)} y={cy + r * Math.sin((mid * Math.PI) / 180) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="white">{o.pts}</text>
            <text x={lx} y={ly + 3} textAnchor="middle" fontSize={10} className="fill-muted-foreground">{SHORT[o.name] ?? o.name}</text>
          </g>
        );
      })}
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={40} fontWeight={700} className="fill-foreground">{total}</text>
      <text x={cx} y={cy + 24} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{totalLabel}</text>
    </svg>
  );
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

export function Meter({ value, max, label, bands, unit }: { value: number; max: number; label: string; unit?: string; bands: { upTo: number; color: string; label: string }[] }) {
  const pct = Math.max(0, Math.min(1, value / max)) * 100;
  const band = bands.find((b) => value <= b.upTo) ?? bands[bands.length - 1];
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="num font-semibold" style={{ color: band.color }}>{value.toFixed(value < 10 ? 1 : 0)}{unit} · {band.label}</span></div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-secondary">
        <div className={cn('h-full rounded-full transition-all duration-300')} style={{ width: `${pct}%`, background: band.color }} />
      </div>
    </div>
  );
}
