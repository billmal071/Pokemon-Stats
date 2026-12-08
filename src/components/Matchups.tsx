import { useEffect, useRef, useState } from 'react';
import { loadRelations, TYPE_NAMES } from '../api';
import { colorOf, label } from '../colors';
import { gsap, reducedMotion } from '../fx/motion';
import { multipliers } from '../lib/matchups';

const fmt = (m: number) => (m === 0 ? '0' : m === 0.5 ? '½' : m === 0.25 ? '¼' : `${m}×`);

// Damage taken from each attacking type, as a diverging bar chart around 1×.
export default function Matchups({ types }: { types: string[] }) {
  const [mult, setMult] = useState<Record<string, number> | null>(null);
  const root = useRef<HTMLElement>(null);
  const key = types.join(',');

  useEffect(() => {
    let live = true;
    setMult(null);
    Promise.all(types.map(loadRelations)).then((rels) => {
      if (!live) return;
      const m = multipliers(rels);
      setMult(m);
    }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!mult || !root.current || reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from('.mbar', { scaleY: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.03, scrollTrigger: { trigger: root.current, start: 'top 80%', once: true } });
    }, root);
    return () => ctx.revert();
  }, [mult]);

  if (!mult) return <section className="panel reserve" aria-busy="true" aria-label="Loading damage taken" />;
  const list = (test: (m: number) => boolean) => TYPE_NAMES.filter((t) => test(mult[t])).map((t) => `${label(t)} ${fmt(mult[t])}`).join(', ');
  const weak = list((m) => m > 1), resist = list((m) => m > 0 && m < 1), immune = list((m) => m === 0);
  const summary = `Weak to ${weak || 'nothing'}. Resists ${resist || 'nothing'}.${immune ? ` Immune to ${immune}.` : ''}`;

  return (
    <section ref={root} className="panel" aria-labelledby="mu-h">
      <h2 id="mu-h">Damage taken</h2>
      <p className="muted small">Bars above the line mean extra damage from that type, bars below mean less.</p>
      <div className="mchart" role="img" aria-label={summary}>
        {TYPE_NAMES.map((t) => {
          const m = mult[t];
          const units = m === 1 ? 0 : Math.abs(Math.log2(m || 1));
          return (
            <div key={t} className="mcol" style={{ '--c': colorOf(t), '--u': units } as React.CSSProperties}>
              <div className="mup">{m > 1 && <><span className="ml">{fmt(m)}</span><span className="mbar up" /></>}</div>
              <div className="mdown">
                {m < 1 && m > 0 && <><span className="mbar down" /><span className="ml">{fmt(m)}</span></>}
                {m === 0 && <span className="ml imm">0</span>}
              </div>
              <span className="mn">{label(t)}</span>
            </div>
          );
        })}
      </div>
      <p className="summary">{summary}</p>
    </section>
  );
}
