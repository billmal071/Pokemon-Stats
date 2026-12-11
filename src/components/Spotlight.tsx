import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { artwork, loadPokemon } from '../api';
import { colorOf, label } from '../colors';
import { gsap, reducedMotion } from '../fx/motion';
import type { PokemonDetail } from '../types';
import { pad } from './Card';
import TypePill from './TypePill';

const PICKS = [25, 6, 150, 94, 249, 384, 448, 282, 130, 445, 143, 658, 887, 133];

// A full-screen featured Pokémon. The whole page takes on its type colour.
export default function Spotlight({ onAccent }: { onAccent: (color: string) => void }) {
  const [i, setI] = useState(0) // fixed first pick so index.html can preload its artwork;
  const [mon, setMon] = useState<PokemonDetail | null>(null);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(true); // true until the featured Pokémon first changes
  const moved = useRef(false);
  const root = useRef<HTMLElement>(null);
  const id = PICKS[i];

  useEffect(() => { if (moved.current) setStill(false); moved.current = true; }, [i]);

  useEffect(() => {
    let live = true;
    loadPokemon(String(id)).then((p) => {
      if (!live) return;
      setMon(p);
      onAccent(colorOf(p.types[0]?.type.name));
      loadPokemon(String(PICKS[(i + 1) % PICKS.length])).catch(() => {});
    }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (paused || reducedMotion()) return;
    const t = setInterval(() => { if (!document.hidden) setI((n) => (n + 1) % PICKS.length); }, 7000);
    return () => clearInterval(t);
  }, [paused]);

  // The word and the artwork drift at different speeds as the pointer moves.
  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const word = el.querySelector('.layer-word'), art = el.querySelector('.layer-art');
    const wx = gsap.quickTo(word, 'x', { duration: 0.9, ease: 'power3' }), wy = gsap.quickTo(word, 'y', { duration: 0.9, ease: 'power3' });
    const ax = gsap.quickTo(art, 'x', { duration: 0.7, ease: 'power3' }), ay = gsap.quickTo(art, 'y', { duration: 0.7, ease: 'power3' });
    const ar = gsap.quickTo(art, 'rotation', { duration: 0.9, ease: 'power3' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      wx(nx * -70); wy(ny * -30); ax(nx * 40); ay(ny * 24); ar(nx * 5);
    };
    el.addEventListener('pointermove', move);
    return () => el.removeEventListener('pointermove', move);
  }, []);

  const go = (n: number) => setI((i + n + PICKS.length) % PICKS.length);

  return (
    <section ref={root} className="spot" aria-label="Featured Pokémon"
      onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="layer layer-word" aria-hidden="true"><span key={id} className="spot-word">{mon ? label(mon.name) : ''}</span></div>
      <div className="layer layer-art"><img key={id} className={still ? 'spot-art still' : 'spot-art'} src={artwork(id, false, 640)} alt="" width={475} height={475} fetchPriority="high" /></div>
      <div className="spot-info">
        {!mon && (
          // Invisible stand-in with the same markup, so the card doesn't grow when the details arrive.
          <div className="spot-text ph" aria-hidden="true">
            <p className="num big">#0025</p>
            <p className="spot-name">Pikachu</p>
            <p className="pills"><span className="pill">Electric</span></p>
            <span className="btn">Open Pikachu</span>
          </div>
        )}
        {mon && (
          <div key={id} className="spot-text">
            <p className="num big">{pad(id)}</p>
            <p className="spot-name">{label(mon.name)}</p>
            <p className="pills">{mon.types.map((t) => <TypePill key={t.type.name} type={t.type.name} />)}</p>
            <Link className="btn" to={`/pokemon/${id}`} viewTransition>Open {label(mon.name)}</Link>
          </div>
        )}
        <div className="spot-ctl">
          <button type="button" className="round" aria-label="Previous featured Pokémon" onClick={() => go(-1)}>‹</button>
          <span className="dots" role="group" aria-label="Featured Pokémon">
            {PICKS.map((_, n) => <button key={n} type="button" className={n === i ? 'on' : undefined} aria-label={`Featured ${n + 1} of ${PICKS.length}`} aria-current={n === i} onClick={() => setI(n)} />)}
          </span>
          <button type="button" className="round" aria-label="Next featured Pokémon" onClick={() => go(1)}>›</button>
        </div>
      </div>
    </section>
  );
}
