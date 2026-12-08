export type Stat = { key: string; label: string; value: number };

export const SIZE = 340, C = SIZE / 2, R = 108, MAX = 170;

export const pointAt = (i: number, ratio: number, n: number, radius = R) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
  return [C + Math.cos(a) * radius * ratio, C + Math.sin(a) * radius * ratio] as const;
};

export const ratioOf = (v: number) => Math.min(v / MAX, 1);
export const shapePoints = (values: number[]) => values.map((v, i) => pointAt(i, ratioOf(v), values.length).join(',')).join(' ');

// A hexagon of the six base stats. Values above 170 are clamped to the outer ring.
// StatStory repaints `.shape`, `.other` and `.dot` while the page scrolls.
export default function Radar({ stats, other }: { stats: Stat[]; other?: Stat[] | null }) {
  const n = stats.length;
  const ring = (r: number) => stats.map((_, i) => pointAt(i, r, n).join(',')).join(' ');
  return (
    <svg className="radar" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img"
      aria-label={`Base stats: ${stats.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
      {[0.25, 0.5, 0.75, 1].map((r) => <polygon key={r} points={ring(r)} className="ring" />)}
      {stats.map((_, i) => { const [x, y] = pointAt(i, 1, n); return <line key={i} x1={C} y1={C} x2={x} y2={y} className="ring" />; })}
      <polygon points={other ? shapePoints(other.map((s) => s.value)) : ''} className="other" style={{ display: other ? undefined : 'none' }} />
      <polygon points={shapePoints(stats.map((s) => s.value))} className="shape" />
      {stats.map((s, i) => {
        const [x, y] = pointAt(i, ratioOf(s.value), n);
        return <circle key={s.key} cx={x} cy={y} r={4.5} className="dot" data-i={i} />;
      })}
      {stats.map((s, i) => {
        const [x, y] = pointAt(i, 1, n, R + 26);
        return (
          <text key={s.key} x={x} y={y} textAnchor="middle" className="axis" data-i={i}>
            <tspan x={x} dy="-0.2em">{s.label}</tspan>
            <tspan x={x} dy="1.25em" className="axis-v">{s.value}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
