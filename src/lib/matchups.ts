import { TYPE_NAMES, type Relations } from '../api';

// Damage multiplier from each attacking type against a Pokémon with the given type(s).
export function multipliers(rels: Relations[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const a of TYPE_NAMES) {
    out[a] = rels.reduce((acc, r) => {
      const d = r.damage_relations;
      if (d.no_damage_from.some((x) => x.name === a)) return 0;
      if (d.double_damage_from.some((x) => x.name === a)) return acc * 2;
      if (d.half_damage_from.some((x) => x.name === a)) return acc * 0.5;
      return acc;
    }, 1);
  }
  return out;
}
