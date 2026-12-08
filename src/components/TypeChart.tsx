import { useMemo } from 'react';
import { TYPE_NAMES, type TypeMap } from '../api';
import { colorOf, inkOn, label } from '../colors';

type Props = { types: TypeMap | null; active: string; onPick: (t: string) => void };

// How many Pokémon each type has. The bars are also the type filter.
export default function TypeChart({ types, active, onPick }: Props) {
  const counts = useMemo(() => {
    const c = TYPE_NAMES.map(() => 0);
    if (types) for (const ts of Object.values(types)) ts.forEach((t) => { c[TYPE_NAMES.indexOf(t as (typeof TYPE_NAMES)[number])]++; });
    return c;
  }, [types]);
  const top = Math.max(1, ...counts);
  return (
    <div className="typechart" role="group" aria-label="Filter by type. Bar height shows how many Pokémon have each type.">
      {TYPE_NAMES.map((t, i) => {
        const bg = colorOf(t);
        const on = active === t;
        return (
          <button key={t} type="button" aria-pressed={on} className="tcol" onClick={() => onPick(on ? '' : t)}
            style={{ '--h': types ? counts[i] / top : 0.08, '--c': bg, '--i': i, '--ink': inkOn(bg) } as React.CSSProperties}>
            <span className="tn">{types ? counts[i] : ''}</span>
            <span className="tbar" />
            <span className="tl">{label(t)}</span>
          </button>
        );
      })}
    </div>
  );
}
