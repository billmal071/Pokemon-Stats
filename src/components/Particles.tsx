import { useEffect, useRef } from 'react';
import type { Container, Engine } from '@tsparticles/engine';
import { particleOptions, type Kind } from '../fx/particles';

// The engine is a separate chunk, loaded once and only after the page is idle.
let engine: Promise<Engine> | null = null;
const getEngine = () =>
  (engine ??= (async () => {
    const [{ tsParticles }, { loadSlim }] = await Promise.all([import('@tsparticles/engine'), import('@tsparticles/slim')]);
    await loadSlim(tsParticles);
    return tsParticles;
  })());

// Resolves on the first sign of a person, or after 6s as a fallback.
const userActive = new Promise<void>((resolve) => {
  const events = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'];
  const done = () => { events.forEach((e) => removeEventListener(e, done)); clearTimeout(fallback); resolve(); };
  const fallback = setTimeout(done, 6000);
  events.forEach((e) => addEventListener(e, done, { passive: true, once: true }));
});

type Props = { kind: Kind; color: string; palette?: string[] };

export default function Particles({ kind, color, palette }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const key = palette?.join(',') ?? '';

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let container: Container | undefined;
    let dead = false;
    const small = innerWidth < 700 || matchMedia('(pointer: coarse)').matches;

    const start = async () => {
      const ts = await getEngine();
      if (dead || !host.current) return;
      host.current.id = `fx-${Math.random().toString(36).slice(2)}`;
      container = await ts.load({ id: host.current.id, options: particleOptions(kind, color, small, palette) });
      if (dead) container?.destroy();
    };
    // Particles are decoration: wait for the first interaction (or a few seconds) so they never compete with load.
    let timer = 0;
    userActive.then(() => {
      if (dead) return;
      timer = 'requestIdleCallback' in window
        ? requestIdleCallback(() => void start(), { timeout: 1500 })
        : (setTimeout(() => void start(), 0) as unknown as number);
    });

    return () => {
      dead = true;
      container?.destroy();
      if ('cancelIdleCallback' in window) cancelIdleCallback(timer); else clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, color, key]);

  return <div ref={host} className="fx" aria-hidden="true" />;
}
