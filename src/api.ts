import type { ChainNode, Entry, PokemonDetail, Species } from './types';

const BASE = 'https://pokeapi.co/api/v2';

export const idFromUrl = (url: string) => Number(url.split('/').filter(Boolean).pop());
const ART = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
// In production the artwork goes through Netlify's image CDN: resized to the size it is shown at, as WebP,
// and served from our own domain. In dev it loads straight from GitHub.
export const artwork = (id: number, shiny = false, width = 400) => {
  const src = `${ART}${shiny ? 'shiny/' : ''}${id}.png`;
  return import.meta.env.PROD ? `/.netlify/images?url=${encodeURIComponent(src)}&w=${width}&fm=webp` : src;
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`PokéAPI answered ${res.status} for ${path}`);
  return res.json() as Promise<T>;
}

// Results that never change are kept in localStorage so repeat visits load instantly.
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  try {
    const hit = localStorage.getItem(key);
    if (hit) return JSON.parse(hit) as T;
  } catch { /* storage unavailable: fall through to the network */ }
  const value = await load();
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota or private mode: fine */ }
  return value;
}

export const TYPE_NAMES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
] as const;

export type TypeMap = Record<number, string[]>;

// Only default forms (ids below 10000) are listed; alternate forms live on their own profile pages.
// The list is one request and renders the grid; the type map is 18 more and fills in behind it.
export const loadEntries = () =>
  cached<Entry[]>('entries-v1', async () => {
    const list = await get<{ results: { name: string; url: string }[] }>('/pokemon?limit=2000');
    return list.results.map((r) => ({ id: idFromUrl(r.url), name: r.name })).filter((e) => e.id < 10000);
  });

export const loadTypeMap = () =>
  cached<TypeMap>('types-v1', async () => {
    const types: TypeMap = {};
    await Promise.all(
      TYPE_NAMES.map(async (t) => {
        const data = await get<{ pokemon: { pokemon: { url: string } }[] }>(`/type/${t}`);
        for (const p of data.pokemon) {
          const id = idFromUrl(p.pokemon.url);
          if (id < 10000) (types[id] ??= []).push(t);
        }
      }),
    );
    return types;
  });

const mon = new Map<string, Promise<PokemonDetail>>();
export const loadPokemon = (id: string) => {
  let hit = mon.get(id);
  if (!hit) {
    hit = get<PokemonDetail>(`/pokemon/${id}`);
    mon.set(id, hit);
    hit.catch(() => mon.delete(id));
  }
  return hit;
};
export const loadSpecies = (id: string) => get<Species>(`/pokemon-species/${id}`);
export const loadChain = (url: string) =>
  get<{ chain: ChainNode }>(url.replace(BASE, ''));

export type Relations = {
  damage_relations: {
    double_damage_from: { name: string }[];
    half_damage_from: { name: string }[];
    no_damage_from: { name: string }[];
  };
};
export const loadRelations = (type: string) => cached<Relations>(`rel-${type}`, () => get<Relations>(`/type/${type}`));
