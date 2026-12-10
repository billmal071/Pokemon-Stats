import { useCallback, useEffect, useRef, useState } from 'react';
import { artwork, loadEntries } from '../api';
import { label } from '../colors';
import Particles from '../components/Particles';
import SplitTitle from '../components/SplitTitle';
import type { Entry } from '../types';

const cry = (id: number) => `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

type Round = { answer: Entry; options: Entry[] };

function newRound(pool: Entry[]): Round {
  const answer = pick(pool);
  const options = [answer];
  while (options.length < 4) { const o = pick(pool); if (!options.includes(o)) options.push(o); }
  return { answer, options: options.sort(() => Math.random() - 0.5) };
}

export default function Quiz() {
  const [pool, setPool] = useState<Entry[] | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('quiz-best') ?? 0));
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => { document.title = 'Who’s that Pokémon? · Pokédex'; }, []);
  useEffect(() => {
    // The first 1,025 entries are the main-series Pokémon.
    loadEntries().then((e) => { const p = e.filter((x) => x.id <= 1025); setPool(p); setRound(newRound(p)); }).catch(() => {});
  }, []);

  const guess = useCallback((o: Entry) => {
    if (!round || chosen !== null) return;
    setChosen(o.id);
    const right = o.id === round.answer.id;
    const s = right ? streak + 1 : 0;
    setStreak(s);
    if (s > best) { setBest(s); localStorage.setItem('quiz-best', String(s)); }
    const a = new Audio(cry(round.answer.id)); a.volume = 0.6; void a.play().catch(() => {});
    setTimeout(() => next.current?.focus(), 50);
  }, [round, chosen, streak, best]);

  const again = () => { if (pool) { setRound(newRound(pool)); setChosen(null); } };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!round || (e.target as HTMLElement).tagName === 'INPUT') return;
      const n = Number(e.key);
      if (chosen === null && n >= 1 && n <= 4) guess(round.options[n - 1]);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [round, chosen, guess]);

  const revealed = chosen !== null;
  const right = revealed && round && chosen === round.answer.id;

  return (
    <main id="main" className="wrap quiz">
      <Particles kind="stars" color="#8b93ff" />
      <SplitTitle text="Who’s that Pokémon?" />
      <p className="lede">Name the silhouette. Pick an answer, or press 1 to 4.</p>
      <div className="scoreboard" aria-live="polite">
        <span>Streak <strong>{streak}</strong></span>
        <span>Best <strong>{best}</strong></span>
      </div>

      {!round ? <div className="profile-skeleton" aria-busy="true" aria-label="Loading quiz" /> : (
        <div className="stage">
          <div className={`shadow${revealed ? ' open' : ''}${revealed && !right ? ' miss' : ''}${right ? ' hit' : ''}`}>
            <img key={round.answer.id} src={artwork(round.answer.id, false, 480)} width={475} height={475}
              alt={revealed ? label(round.answer.name) : 'Silhouette of a hidden Pokémon'} />
          </div>
          <div className="answers">
            {round.options.map((o, i) => {
              const state = !revealed ? '' : o.id === round.answer.id ? 'good' : o.id === chosen ? 'bad' : 'dim';
              return (
                <button key={o.id} type="button" className={`answer ${state}`} disabled={revealed} onClick={() => guess(o)}>
                  <kbd>{i + 1}</kbd>{label(o.name)}
                </button>
              );
            })}
          </div>
          <p className="verdict" role="status">
            {revealed ? (right ? `Correct. It’s ${label(round.answer.name)}.` : `Not quite. It was ${label(round.answer.name)}.`) : ''}
          </p>
          {revealed && <button ref={next} type="button" className="btn" onClick={again}>Next Pokémon</button>}
        </div>
      )}
    </main>
  );
}
