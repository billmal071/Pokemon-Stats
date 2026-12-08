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
    const idle = 'requestIdleCallback' in window
      ? requestIdleCallback(() => void start(), { timeout: 1500 })
      : (setTimeout(() => void start(), 600) as unknown as number);

    return () => {
      dead = true;
      container?.destroy();
      if ('cancelIdleCallback' in window) cancelIdleCallback(idle); else clearTimeout(idle);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, color, key]);

  return <div ref={host} className="fx" aria-hidden="true" />;
}
