export type Entry = { id: number; name: string };

export type PokemonDetail = {
  id: number;
  name: string;
  height: number;
  weight: number;
  base_experience: number | null;
  types: { type: { name: string } }[];
  abilities: { ability: { name: string }; is_hidden: boolean }[];
  stats: { base_stat: number; stat: { name: string } }[];
  moves: { move: { name: string }; version_group_details: { level_learned_at: number; move_learn_method: { name: string } }[] }[];
  cries?: { latest?: string };
};

export type Species = {
  genera: { genus: string; language: { name: string } }[];
  flavor_text_entries: { flavor_text: string; language: { name: string } }[];
  evolution_chain: { url: string };
};

export type EvolutionDetail = {
  min_level: number | null; item: { name: string } | null; trigger: { name: string };
  min_happiness: number | null; time_of_day: string; known_move: { name: string } | null;
};
export type ChainNode = { species: { name: string; url: string }; evolves_to: ChainNode[]; evolution_details?: EvolutionDetail[] };
