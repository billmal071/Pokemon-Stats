import { useEffect, useRef, useState } from 'react';
import { clamp01, gsap, reducedMotion } from '../fx/motion';
import { ScrollTrigger } from '../fx/scroll';
import Radar, { pointAt, ratioOf, shapePoints, type Stat } from './Radar';

// A rough read of a base stat; a design device, not an official rating.
const tier = (v: number) => (v < 45 ? 'Low' : v < 70 ? 'Modest' : v < 95 ? 'Solid' : v < 120 ? 'Strong' : 'Elite');
const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

type Props = { stats: Stat[]; other: Stat[] | null; otherName?: string };

export default function StatStory({ stats, other, otherName }: Props) {
  const root = useRef<HTMLElement>(null);
  const otherRef = useRef(other);
  const paintRef = useRef<() => void>(() => {});
  const [step, setStep] = useState(-1);
  const total = stats.reduce((n, s) => n + s.value, 0);

  useEffect(() => { otherRef.current = other; paintRef.current(); }, [other]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const n = stats.length;
    const shape = el.querySelector<SVGPolygonElement>('.shape')!;
    const ghost = el.querySelector<SVGPolygonElement>('.other')!;
    const dots = [...el.querySelectorAll<SVGCircleElement>('.dot')];
    const axes = [...el.querySelectorAll<SVGTextElement>('.axis')];
    const fills = [...el.querySelectorAll<HTMLElement>('.fill')];
    const nums = [...el.querySelectorAll<HTMLElement>('.val')];
    const proxy = { p: 0 };
    let lastStep = -2;

    const paint = () => {
      const part = (i: number) => ease(proxy.p - i);
      const now = stats.map((s, i) => s.value * part(i));
      shape.setAttribute('points', shapePoints(now));
      const o = otherRef.current;
      if (o) ghost.setAttribute('points', shapePoints(o.map((s, i) => s.value * part(i))));
      dots.forEach((d, i) => {
        const [x, y] = pointAt(i, ratioOf(now[i]), n);
        d.setAttribute('cx', String(x)); d.setAttribute('cy', String(y));
        d.style.opacity = proxy.p - i > 0 ? '1' : '0';
      });
      axes.forEach((a, i) => { a.style.opacity = proxy.p - i > -0.4 ? '1' : '0.25'; });
      fills.forEach((f, i) => { f.style.transform = `scaleX(${ratioOf(now[i])})`; });
      nums.forEach((v, i) => { v.textContent = String(Math.round(now[i])); });
      const s = proxy.p >= n ? n : Math.min(n - 1, Math.floor(proxy.p));
      if (s !== lastStep) { lastStep = s; setStep(proxy.p <= 0 ? -1 : s); }
    };
    paintRef.current = paint;

    if (reducedMotion()) { proxy.p = n; paint(); return; }

    const mm = gsap.matchMedia();
    mm.add(
      { pinned: '(min-width: 861px)', flat: '(max-width: 860px)' },
      (ctx) => {
        const pinned = ctx.conditions?.pinned;
        paint();
        gsap.to(proxy, pinned
          ? { p: n, ease: 'none', onUpdate: paint, scrollTrigger: { trigger: el, start: 'top top+=72', end: `+=${n * 170}`, pin: true, scrub: 0.5, anticipatePin: 1 } }
          : { p: n, duration: 2, ease: 'power2.inOut', onUpdate: paint, scrollTrigger: { trigger: el, start: 'top 70%', once: true } });
      },
    );
    return () => { mm.revert(); ScrollTrigger.refresh(); };
  }, [stats]);

  return (
    <section ref={root} className="panel story" aria-labelledby="stats-h">
      <h2 id="stats-h">Base stats</h2>
      <div className="story-stage">
        <Radar stats={stats} other={other} />
        <dl className="statlist">
          {stats.map((s, i) => (
            <div key={s.key} className={step === i ? 'on' : undefined}>
              <dt>{s.label}</dt>
              <dd>
                <span className="meter"><span className="fill" style={{ transform: `scaleX(${ratioOf(s.value)})` }} /></span>
                <span className="val">{s.value}</span>
                <span className="tier">{tier(s.value)}</span>
                {other && <span className="vs" title={`${otherName}: ${other[i].value}`}>{other[i].value - s.value >= 0 ? '+' : '−'}{Math.abs(other[i].value - s.value)}</span>}
              </dd>
            </div>
          ))}
          <div className="total"><dt>Total</dt><dd><span className="val-total">{total}</span>{other && <span className="vs">{other.reduce((n, x) => n + x.value, 0) - total >= 0 ? '+' : '−'}{Math.abs(other.reduce((n, x) => n + x.value, 0) - total)}</span>}</dd></div>
        </dl>
      </div>
      {other && <p className="vs-note">Right-hand numbers show how {otherName} differs from this Pokémon.</p>}
    </section>
  );
}
