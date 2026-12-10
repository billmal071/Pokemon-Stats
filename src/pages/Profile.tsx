import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { artwork, idFromUrl, loadEntries, loadChain, loadPokemon, loadSpecies } from '../api';
import CryButton from '../components/CryButton';
import LevelChart from '../components/LevelChart';
import Matchups from '../components/Matchups';
import Particles from '../components/Particles';
import SplitTitle from '../components/SplitTitle';
import StatStory from '../components/StatStory';
import { KIND_OF } from '../fx/particles';
import { colorOf, inkOn, label } from '../colors';
import { pad } from '../components/Card';
import TypePill from '../components/TypePill';
import type { ChainNode, Entry, PokemonDetail, Species } from '../types';

const STAT_LABEL: Record<string, string> = {
  hp: 'HP', attack: 'Attack', defense: 'Defense', 'special-attack': 'Sp. Atk', 'special-defense': 'Sp. Def', speed: 'Speed',
};

type Stage = { id: number; name: string; how: string };

const how = (n: ChainNode) => {
  const d = n.evolution_details?.[0];
  if (!d) return '';
  if (d.min_level) return `Level ${d.min_level}`;
  if (d.item) return `Use ${label(d.item.name)}`;
  if (d.trigger.name === 'trade') return 'Trade';
  if (d.min_happiness) return 'High friendship';
  if (d.known_move) return `Knows ${label(d.known_move.name)}`;
  return label(d.trigger.name);
};

function stages(root: ChainNode): Stage[][] {
  const out: Stage[][] = [];
  const walk = (node: ChainNode, depth: number) => {
    (out[depth] ??= []).push({ id: idFromUrl(node.species.url), name: node.species.name, how: how(node) });
    node.evolves_to.forEach((n) => walk(n, depth + 1));
  };
  walk(root, 0);
  return out;
}

const english = (s: Species) =>
  s.flavor_text_entries.find((f) => f.language.name === 'en')?.flavor_text.replace(/[\f\n\r]+/g, ' ').replace(/POK.MON/g, 'Pokémon') ?? '';

export default function Profile() {
  const { id = '' } = useParams();
  const [data, setData] = useState<{ p: PokemonDetail; s: Species | null } | null>(null);
  const [chain, setChain] = useState<Stage[][]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [status, setStatus] = useState<'loading' | 'missing' | 'error'>('loading');
  const [shiny, setShiny] = useState(false);
  const [versus, setVersus] = useState<PokemonDetail | null>(null);
  const [versusText, setVersusText] = useState('');
  const [versusError, setVersusError] = useState(false);

  useEffect(() => { loadEntries().then(setEntries).catch(() => {}); }, []);

  useEffect(() => {
    let live = true;
    setData(null); setChain([]); setShiny(false); setVersus(null); setVersusText(''); setVersusError(false); setStatus('loading');
    loadPokemon(id)
      .then(async (p) => {
        // Alternate forms have no species page of their own under this id: fall back gracefully.
        const s = await loadSpecies(String(p.id)).catch(() => null);
        if (!live) return;
        setData({ p, s });
        document.title = `${label(p.name)} · Pokédex`;
        if (s) loadChain(s.evolution_chain.url).then((c) => live && setChain(stages(c.chain))).catch(() => {});
      })
      .catch((e: Error) => live && setStatus(/404/.test(e.message) ? 'missing' : 'error'));
    return () => { live = false; };
  }, [id]);

  const compare = (value: string) => {
    setVersusText(value);
    setVersusError(false);
    const hit = entries.find((e) => e.name === value.trim().toLowerCase().replace(/\s+/g, '-'));
    if (!value.trim()) { setVersus(null); return; }
    if (!hit) return;
    loadPokemon(String(hit.id)).then(setVersus).catch(() => setVersusError(true));
  };

  if (!data) {
    return (
      <main id="main" className="wrap">
        {status === 'loading' ? (
          <div className="profile-skeleton" aria-busy="true" aria-label="Loading Pokémon" />
        ) : (
          <div className="notice" role="alert">
            <p>{status === 'missing' ? `No Pokémon matches “${id}”.` : 'This Pokémon couldn’t load. PokéAPI didn’t answer.'}</p>
            <Link className="btn" to="/">Back to the Pokédex</Link>
          </div>
        )}
      </main>
    );
  }

  const { p, s } = data;
  const accent = colorOf(p.types[0]?.type.name);
  const stats = p.stats.map((x) => ({ key: x.stat.name, label: STAT_LABEL[x.stat.name] ?? x.stat.name, value: x.base_stat }));
    const genus = s?.genera.find((g) => g.language.name === 'en')?.genus;
  const max = entries.length;
  const neighbour = (n: number) => entries.find((e) => e.id === n);
  const prev = p.id > 1 ? neighbour(p.id - 1) : undefined;
  const next = p.id < max ? neighbour(p.id + 1) : undefined;
  const versusStats = versus ? versus.stats.map((x) => ({ key: x.stat.name, label: STAT_LABEL[x.stat.name] ?? x.stat.name, value: x.base_stat })) : null;
  const kind = KIND_OF[p.types[0]?.type.name ?? 'normal'] ?? 'dust';
  const moves = [...p.moves].map((m) => m.move.name).sort();

  return (
    <main id="main" className="profile" style={{ '--accent': accent, '--on-accent': inkOn(accent) } as React.CSSProperties}>
      <Particles kind={kind} color={accent} />
      <div className="wrap">
        <Link to="/" className="back">All Pokémon</Link>

        <section className="hero">
          <span className="bgword" aria-hidden="true">{label(p.name)}</span>
          <div className="art">
            <div className="halo"><img src={artwork(p.id, shiny, 640)} alt={`${label(p.name)}${shiny ? ', shiny colours' : ''}`} width={475} height={475} style={{ viewTransitionName: `art-${p.id}` } as React.CSSProperties} /></div>
            <button type="button" className="btn ghost" aria-pressed={shiny} onClick={() => setShiny((v) => !v)}>
              {shiny ? 'Show normal colours' : 'Show shiny colours'}
            </button>
            <CryButton url={p.cries?.latest} name={label(p.name)} />
          </div>
          <div className="who">
            <p className="num big">{pad(p.id)}</p>
            <SplitTitle text={label(p.name)} />
            {genus && <p className="genus">{genus}</p>}
            <p className="pills">{p.types.map((t) => <TypePill key={t.type.name} type={t.type.name} />)}</p>
            {s && <p className="flavor">{english(s)}</p>}
            <dl className="facts">
              <div><dt>Height</dt><dd>{(p.height / 10).toFixed(1)} m</dd></div>
              <div><dt>Weight</dt><dd>{(p.weight / 10).toFixed(1)} kg</dd></div>
              {p.base_experience != null && <div><dt>Base experience</dt><dd>{p.base_experience}</dd></div>}
            </dl>
          </div>
        </section>

        <div className="compare">
          <label htmlFor="vs">Compare with another Pokémon</label>
          <input id="vs" list="names" value={versusText} onChange={(e) => compare(e.target.value)} placeholder="Type a name, like gengar" autoComplete="off" />
          <datalist id="names">{entries.map((e) => <option key={e.id} value={e.name} />)}</datalist>
          {versus && <button type="button" className="btn ghost" onClick={() => compare('')}>Clear {label(versus.name)}</button>}
          {versusError && <span role="alert" className="muted">Couldn’t load that Pokémon. Try again.</span>}
        </div>

        <StatStory stats={stats} other={versusStats} otherName={versus ? label(versus.name) : undefined} />

        <Matchups types={p.types.map((t) => t.type.name)} />

        <section className="panel" aria-labelledby="ab-h">
          <h2 id="ab-h">Abilities</h2>
          <ul className="abilities">
            {p.abilities.map((a) => (
              <li key={a.ability.name}>{label(a.ability.name)}{a.is_hidden && <span className="hidden-tag">Hidden</span>}</li>
            ))}
          </ul>
        </section>

        {chain.length === 0 && s && <section className="panel reserve short" aria-hidden="true" />}
        {chain.length > 1 && (
          <section className="panel" aria-labelledby="ev-h">
            <h2 id="ev-h">Evolutions</h2>
            <ol className="evo">
              {chain.map((stage, i) => (
                <li key={i}>
                  <ul>
                    {stage.map((e) => (
                      <li key={e.id}>
                        <Link to={`/pokemon/${e.id}`} aria-current={e.id === p.id ? 'page' : undefined} className={e.id === p.id ? 'here' : undefined}>
                          <img src={artwork(e.id, false, 192)} alt="" width={96} height={96} loading="lazy" />
                          <span>{label(e.name)}{e.how && <small>{e.how}</small>}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        )}

        <LevelChart moves={p.moves} />

        <section className="panel" aria-labelledby="mv-h">
          <details>
            <summary id="mv-h">Moves <span className="muted">({moves.length})</span></summary>
            <ul className="moves">{moves.map((m) => <li key={m}>{label(m)}</li>)}</ul>
          </details>
        </section>

        <nav className="pager" aria-label="Neighbouring Pokémon">
          {prev ? <Link to={`/pokemon/${prev.id}`} rel="prev">{pad(prev.id)} {label(prev.name)}</Link> : <span />}
          {next ? <Link to={`/pokemon/${next.id}`} rel="next">{pad(next.id)} {label(next.name)}</Link> : <span />}
        </nav>
      </div>
    </main>
  );
}
