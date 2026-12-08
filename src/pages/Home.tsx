import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { loadEntries, loadTypeMap, type TypeMap } from '../api';
import type { Entry } from '../types';
import { TYPE_COLOR, inkOn, label } from '../colors';
import Card from '../components/Card';
import Particles from '../components/Particles';
import SplitTitle from '../components/SplitTitle';
import Spotlight from '../components/Spotlight';
import TypeChart from '../components/TypeChart';

const PAGE = 48;
const PALETTE = ['fire', 'water', 'grass', 'electric', 'psychic', 'flying'].map((t) => TYPE_COLOR[t]);

export default function Home() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const type = params.get('type') ?? '';
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [types, setTypes] = useState<TypeMap | null>(null);
  const [error, setError] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [accent, setAccent] = useState('#8b93ff');

  const load = () => {
    setError(false);
    loadEntries().then(setEntries).catch(() => setError(true));
    loadTypeMap().then(setTypes).catch(() => {});
  };
  useEffect(load, []);
  useEffect(() => { document.title = 'Pokédex'; }, []);
  useEffect(() => setShown(PAGE), [q, type]);

  const update = (next: Record<string, string>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) v ? p.set(k, v) : p.delete(k);
    setParams(p, { replace: true });
  };

  const results = useMemo(() => {
    if (!entries) return [];
    const needle = q.trim().toLowerCase().replace(/^#/, '');
    return entries.filter((e) => {
      if (type && !types?.[e.id]?.includes(type)) return false;
      if (!needle) return true;
      return e.name.includes(needle) || String(e.id) === needle.replace(/^0+/, '');
    });
  }, [entries, types, q, type]);

  return (
    <main id="main" className="wrap home" style={{ '--accent': accent, '--on-accent': inkOn(accent) } as React.CSSProperties}>
      <Particles kind="stars" color="#8b93ff" palette={PALETTE} />
      <Spotlight onAccent={setAccent} />
      <SplitTitle text="Find a Pokémon" />
      <p className="lede">
        {entries ? `Search ${entries.length.toLocaleString()} Pokémon by name or number, or narrow them by type.` : 'Search by name or number, or narrow by type.'}
      </p>

      <form role="search" className="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="q" className="visually-hidden">Name or number</label>
        <input id="q" type="search" inputMode="search" autoComplete="off" placeholder="Try pikachu, or 25"
          value={q} onChange={(e) => update({ q: e.target.value })} />
      </form>

      <TypeChart types={types} active={type} onPick={(t) => update({ type: t })} />

      {error && (
        <div className="notice" role="alert">
          <p>The Pokédex couldn’t load. PokéAPI didn’t answer, or you’re offline.</p>
          <button type="button" className="btn" onClick={load}>Try again</button>
        </div>
      )}

      {!entries && !error && (
        <ul className="grid" aria-busy="true" aria-label="Loading Pokémon">
          {Array.from({ length: 12 }, (_, i) => <li key={i} className="card skeleton" />)}
        </ul>
      )}

      {entries && (
        <>
          <p className="count" aria-live="polite">
            {results.length === 0 ? '' : `${results.length.toLocaleString()} ${results.length === 1 ? 'Pokémon' : 'Pokémon'}`}
          </p>
          {results.length === 0 && type && !types ? (
            <p className="muted">Loading types…</p>
          ) : results.length === 0 ? (
            <div className="notice">
              <p>No Pokémon match {q ? `“${q}”` : 'that filter'}{type ? ` in the ${label(type)} type` : ''}. Check the spelling or clear the filters.</p>
              <button type="button" className="btn" onClick={() => update({ q: '', type: '' })}>Clear filters</button>
            </div>
          ) : (
            <ul className="grid">
              {results.slice(0, shown).map((e, i) => (
                <Card key={e.id} first={i < 4} id={e.id} name={e.name} types={types?.[e.id] ?? []} />
              ))}
            </ul>
          )}
          {results.length > shown && (
            <button type="button" className="btn more" onClick={() => setShown((n) => n + PAGE)}>
              Show {Math.min(PAGE, results.length - shown)} more
            </button>
          )}
        </>
      )}
    </main>
  );
}
