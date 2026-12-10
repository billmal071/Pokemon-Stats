import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { artwork, loadEntries, loadPokemon, loadRelations, TYPE_NAMES, type Relations } from '../api';
import { colorOf, label } from '../colors';
import Particles from '../components/Particles';
import Radar from '../components/Radar';
import SplitTitle from '../components/SplitTitle';
import TypePill from '../components/TypePill';
import { multipliers } from '../lib/matchups';
import type { Entry, PokemonDetail } from '../types';

const STAT_LABEL: Record<string, string> = { hp: 'HP', attack: 'Attack', defense: 'Defense', 'special-attack': 'Sp. Atk', 'special-defense': 'Sp. Def', speed: 'Speed' };
const MAX_TEAM = 6;

export default function Team() {
  const [ids, setIds] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem('team-v1') ?? '[]'); } catch { return []; } });
  const [mons, setMons] = useState<PokemonDetail[]>([]);
  const [rels, setRels] = useState<Record<string, Relations>>({});
  const [entries, setEntries] = useState<Entry[]>([]);
  const [text, setText] = useState('');
  const [miss, setMiss] = useState(false);

  useEffect(() => { document.title = 'Team builder · Pokédex'; loadEntries().then(setEntries).catch(() => {}); }, []);
  useEffect(() => { localStorage.setItem('team-v1', JSON.stringify(ids)); }, [ids]);
  useEffect(() => {
    let live = true;
    Promise.all(ids.map((id) => loadPokemon(String(id)))).then((m) => live && setMons(m)).catch(() => {});
    return () => { live = false; };
  }, [ids]);
  useEffect(() => {
    const need = [...new Set(mons.flatMap((m) => m.types.map((t) => t.type.name)))].filter((t) => !rels[t]);
    if (!need.length) return;
    Promise.all(need.map(async (t) => [t, await loadRelations(t)] as const)).then((r) => setRels((o) => ({ ...o, ...Object.fromEntries(r) }))).catch(() => {});
  }, [mons, rels]);

  const add = (value: string) => {
    setText(value); setMiss(false);
    const name = value.trim().toLowerCase().replace(/\s+/g, '-');
    if (!name) return;
    const hit = entries.find((e) => e.name === name);
    if (!hit) return;
    if (ids.length >= MAX_TEAM || ids.includes(hit.id)) { setMiss(ids.includes(hit.id)); setText(''); return; }
    setIds([...ids, hit.id]); setText('');
  };
  const surprise = () => {
    const pool = entries.filter((e) => e.id <= 1025);
    const picks = new Set<number>();
    while (picks.size < MAX_TEAM) picks.add(pool[Math.floor(Math.random() * pool.length)].id);
    setIds([...picks]);
  };

  const ready = mons.length > 0 && mons.every((m) => m.types.every((t) => rels[t.type.name]));
  const coverage = useMemo(() => {
    if (!ready) return null;
    const per = mons.map((m) => multipliers(m.types.map((t) => rels[t.type.name])));
    return TYPE_NAMES.map((t) => ({ t, weak: per.filter((x) => x[t] > 1).length, resist: per.filter((x) => x[t] < 1).length }));
  }, [mons, rels, ready]);

  const average = useMemo(() => {
    if (!mons.length) return null;
    return mons[0].stats.map((s, i) => ({ key: s.stat.name, label: STAT_LABEL[s.stat.name] ?? s.stat.name, value: Math.round(mons.reduce((n, m) => n + m.stats[i].base_stat, 0) / mons.length) }));
  }, [mons]);
  const totals = mons.map((m) => ({ m, bst: m.stats.reduce((n, s) => n + s.base_stat, 0) })).sort((a, b) => b.bst - a.bst);
  const worst = coverage ? [...coverage].sort((a, b) => b.weak - a.weak)[0] : null;

  return (
    <main id="main" className="wrap team">
      <Particles kind="embers" color="#ee8130" />
      <SplitTitle text="Team builder" />
      <p className="lede">Pick up to six Pokémon. The charts show where your team is strong and what it’s exposed to.</p>

      <div className="compare">
        <label htmlFor="add">Add a Pokémon</label>
        <input id="add" list="team-names" value={text} onChange={(e) => add(e.target.value)} placeholder="Type a name, like lucario" autoComplete="off" disabled={ids.length >= MAX_TEAM} />
        <datalist id="team-names">{entries.slice(0, 1025).map((e) => <option key={e.id} value={e.name} />)}</datalist>
        <button type="button" className="btn ghost" onClick={surprise} disabled={!entries.length}>Surprise me</button>
        {ids.length > 0 && <button type="button" className="btn ghost" onClick={() => setIds([])}>Clear team</button>}
        {miss && <span role="status" className="muted">Already on your team.</span>}
      </div>

      <ul className="slots" aria-label="Your team">
        {Array.from({ length: MAX_TEAM }, (_, i) => {
          const m = mons[i];
          return m ? (
            <li key={m.id} className="slot full" style={{ '--accent': colorOf(m.types[0]?.type.name) } as React.CSSProperties}>
              <Link to={`/pokemon/${m.id}`}><img src={artwork(m.id, false, 320)} alt="" width={160} height={160} /><span className="name">{label(m.name)}</span></Link>
              <span className="pills">{m.types.map((t) => <TypePill key={t.type.name} type={t.type.name} />)}</span>
              <button type="button" className="x" aria-label={`Remove ${label(m.name)}`} onClick={() => setIds(ids.filter((n) => n !== m.id))}>×</button>
            </li>
          ) : <li key={`e${i}`} className="slot empty">Open slot</li>;
        })}
      </ul>

      {mons.length === 0 && <div className="notice"><p>Your team is empty. Add a Pokémon above, or let me pick six at random.</p></div>}

      {average && (
        <section className="panel" aria-labelledby="avg-h">
          <h2 id="avg-h">Average base stats</h2>
          <div className="story-stage">
            <Radar stats={average} />
            <ol className="bst" aria-label="Total base stats, highest first">
              {totals.map(({ m, bst }) => (
                <li key={m.id} style={{ '--c': colorOf(m.types[0]?.type.name), '--w': bst / 720 } as React.CSSProperties}>
                  <span>{label(m.name)}</span><span className="meter"><span className="fill" style={{ transform: `scaleX(${bst / 720})`, background: colorOf(m.types[0]?.type.name) }} /></span><b>{bst}</b>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {coverage && (
        <section className="panel" aria-labelledby="cov-h">
          <h2 id="cov-h">Team weaknesses</h2>
          <p className="muted small">Above the line: members that take extra damage from a type. Below: members that resist or are immune.</p>
          <div className="mchart" role="img" aria-label={coverage.map((c) => `${label(c.t)}: ${c.weak} weak, ${c.resist} resist`).join('. ')}>
            {coverage.map((c) => (
              <div key={c.t} className="mcol" style={{ '--c': colorOf(c.t), '--unit': '28px' } as React.CSSProperties}>
                <div className="mup">{c.weak > 0 && <><span className="ml">{c.weak}</span><span className="mbar up" style={{ height: `calc(${c.weak} * var(--unit))` }} /></>}</div>
                <div className="mdown">{c.resist > 0 && <><span className="mbar down" style={{ height: `calc(${c.resist} * var(--unit))` }} /><span className="ml">{c.resist}</span></>}</div>
                <span className="mn">{label(c.t)}</span>
              </div>
            ))}
          </div>
          <p className="summary">
            {worst && worst.weak >= 3 ? `${label(worst.t)} attacks hit ${worst.weak} of your ${mons.length} Pokémon for extra damage. Consider a member that resists it.` : 'No single type threatens more than two members. Your team is well spread.'}
          </p>
        </section>
      )}
    </main>
  );
}
