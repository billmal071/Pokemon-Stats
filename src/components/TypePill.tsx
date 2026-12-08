import { colorOf, inkOn, label } from '../colors';

export default function TypePill({ type }: { type: string }) {
  const bg = colorOf(type);
  return <span className="pill" style={{ background: bg, color: inkOn(bg) }}>{label(type)}</span>;
}
