import { useEffect, useMemo, useRef } from 'react';
import { gsap, reducedMotion } from '../fx/motion';
import type { PokemonDetail } from '../types';

const BUCKETS = 10;

// How many moves it learns by levelling up, in bands of ten levels.
export default function LevelChart({ moves }: { moves: PokemonDetail['moves'] }) {
  const root = useRef<HTMLElement>(null);
  const counts = useMemo(() => {
    const c = Array<number>(BUCKETS).fill(0);
    for (const m of moves) {
      const learn = [...m.version_group_details].reverse().find((d) => d.move_learn_method.name === 'level-up');
      if (!learn) continue;
      c[Math.min(BUCKETS - 1, Math.floor(Math.max(learn.level_learned_at - 1, 0) / 10))]++;
    }
    return c;
  }, [moves]);
  const top = Math.max(1, ...counts);
  const total = counts.reduce((a, b) => a + b, 0);

  useEffect(() => {
    if (!root.current || reducedMotion() || !total) return;
    const ctx = gsap.context(() => {
      gsap.from('.lbar', { scaleY: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05, scrollTrigger: { trigger: root.current, start: 'top 80%', once: true } });
    }, root);
    return () => ctx.revert();
  }, [total]);

  if (!total) return null;
  return (
    <section ref={root} className="panel" aria-labelledby="lv-h">
      <h2 id="lv-h">Moves by level</h2>
      <p className="muted small">{total} moves learned by levelling up. Taller bars mean more moves in that band.</p>
      <div className="lchart" role="img" aria-label={counts.map((n, i) => `Levels ${i * 10 + 1} to ${i * 10 + 10}: ${n}`).join('. ')}>
        {counts.map((n, i) => (
          <div key={i} className="lcol">
            <span className="ln">{n || ''}</span>
            <span className="lbar" style={{ height: `${(n / top) * 100}%` }} />
            <span className="ll">{i * 10 + 1}–{i * 10 + 10}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
