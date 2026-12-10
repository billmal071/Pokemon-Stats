import { memo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { artwork } from '../api';
import { colorOf, label } from '../colors';
import TypePill from './TypePill';

type Props = { id: number; name: string; types: string[]; first?: boolean };

export const pad = (id: number) => `#${String(id).padStart(4, '0')}`;

export default memo(function Card({ id, name, types, first }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);

  // Tilt toward the pointer and let a sheen follow it. Mouse only, never touch.
  const move = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${(x - 0.5) * 14}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
  };
  const leave = () => {
    const el = ref.current!;
    ['--rx', '--ry'].forEach((p) => el.style.removeProperty(p));
  };

  return (
    <li>
      <Link ref={ref} to={`/pokemon/${id}`} viewTransition className="card" onPointerMove={move} onPointerLeave={leave}
        style={{ '--accent': colorOf(types[0]) } as React.CSSProperties}>
        <img src={artwork(id, false, 360)} alt="" width={475} height={475} loading={first ? undefined : 'lazy'} fetchPriority={first ? 'high' : undefined} decoding="async"
          style={{ viewTransitionName: `art-${id}` } as React.CSSProperties} />
        <span className="num">{pad(id)}</span>
        <span className="name">{label(name)}</span>
        <span className="pills">{types.map((t) => <TypePill key={t} type={t} />)}</span>
      </Link>
    </li>
  );
});
