import type { ISourceOptions } from '@tsparticles/engine';

export type Kind = 'embers' | 'bubbles' | 'sparks' | 'leaves' | 'stars' | 'dust' | 'wind';

// Each type gets a weather of its own.
export const KIND_OF: Record<string, Kind> = {
  fire: 'embers', water: 'bubbles', ice: 'bubbles', poison: 'bubbles', electric: 'sparks',
  grass: 'leaves', bug: 'leaves', psychic: 'stars', fairy: 'stars', ghost: 'stars',
  dark: 'dust', ground: 'dust', rock: 'dust', fighting: 'dust', steel: 'dust', normal: 'dust',
  dragon: 'wind', flying: 'wind',
};

const lighten = (hex: string, amount: number) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${c.map((v) => Math.round(v + (255 - v) * amount).toString(16).padStart(2, '0')).join('')}`;
};

export function particleOptions(kind: Kind, color: string, small: boolean, palette?: string[]): ISourceOptions {
  const colors = palette ?? [color, lighten(color, 0.35), lighten(color, 0.7)];
  const count = (n: number) => (small ? Math.round(n * 0.5) : n);
  const move = (direction: string, min: number, max: number, extra: object = {}) => ({
    enable: true, direction, speed: { min, max }, random: true, outModes: { default: 'out' }, ...extra,
  });
  const fade = (min: number, max: number, speed: number) => ({
    value: { min, max }, animation: { enable: true, speed, sync: false, startValue: 'random' },
  });

  const kinds: Record<Kind, object> = {
    embers: { number: { value: count(46) }, size: { value: { min: 1, max: 4 } }, opacity: fade(0.2, 0.9, 0.5), move: move('top', 0.5, 1.8, { straight: false }) },
    bubbles: { number: { value: count(34) }, size: { value: { min: 2, max: 9 } }, opacity: fade(0.08, 0.45, 0.3), paint: { fill: { enable: true, color: { value: colors }, opacity: 0.25 }, stroke: { width: 1, color: { value: colors[1] } } }, move: move('top', 0.3, 1) },
    sparks: { number: { value: count(40) }, size: { value: { min: 1, max: 3 } }, opacity: fade(0.1, 1, 3), move: move('none', 1.5, 5, { straight: false, outModes: { default: 'bounce' } }) },
    leaves: { number: { value: count(30) }, shape: { type: 'polygon', options: { polygon: { sides: 3 } } }, size: { value: { min: 3, max: 7 } }, rotate: { value: { min: 0, max: 360 }, animation: { enable: true, speed: 8 } }, opacity: fade(0.25, 0.7, 0.3), move: move('bottom-right', 0.4, 1.3) },
    stars: { number: { value: count(44) }, shape: { type: 'star', options: { star: { sides: 5 } } }, size: { value: { min: 1.5, max: 4 } }, opacity: fade(0.1, 1, 1.2), move: move('none', 0.1, 0.5, { straight: false }) },
    dust: { number: { value: count(44) }, size: { value: { min: 1, max: 3.5 } }, opacity: fade(0.1, 0.5, 0.25), move: move('right', 0.15, 0.6, { straight: false }) },
    wind: { number: { value: count(36) }, size: { value: { min: 1, max: 2.5 } }, opacity: fade(0.15, 0.6, 0.5), move: move('right', 3, 8) },
  };

  const k = kinds[kind] as { shape?: object };
  return {
    fullScreen: { enable: false },
    background: { color: 'transparent' },
    fpsLimit: small ? 30 : 50,
    detectRetina: !small,
    pauseOnBlur: true,
    interactivity: {
      detectsOn: 'window',
      events: { onHover: { enable: !small, mode: 'repulse' } },
      modes: { repulse: { distance: 110, duration: 0.5 } },
    },
    particles: { paint: { fill: { enable: true, color: { value: colors } } }, shape: { type: 'circle' }, ...k },
  } as unknown as ISourceOptions;
}
