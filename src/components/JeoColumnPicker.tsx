import { JEO_COLUMNS } from '../../shared/jeopardy';

const GROUPS = ['Musik', 'Året der Gak', 'Film'] as const;
/** Mere end dette gør tavlen for bred til at læse fra sofaen */
const MAX_COLUMNS = 6;

/** Vælg kolonnerne på den samlede jeopardy-tavle – musik, Året der Gak og film blandes frit */
export function JeoColumnPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (key: string) => onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <div className="jeo-picker">
      <div className="jeo-picker-head">
        <span className="jeo-count">
          {value.length} kolonner · {value.length * 5} spørgsmål
          {value.length > MAX_COLUMNS && <span className="error"> · Over {MAX_COLUMNS} kolonner bliver svær at læse på TV'et</span>}
        </span>
        <button className="btn sm ghost" onClick={() => onChange(JEO_COLUMNS.map((c) => c.key))}>Alle</button>
        <button className="btn sm ghost" onClick={() => onChange([])}>Ingen</button>
      </div>
      <div className="jeo-groups">
        {GROUPS.map((g) => (
          <div key={g} className="jeo-group">
            <h5>{g}</h5>
            <div className="jeo-chips">
              {JEO_COLUMNS.filter((c) => c.group === g).map((c) => (
                <button
                  type="button"
                  key={c.key}
                  className={`jeo-chip ${value.includes(c.key) ? 'on' : ''}`}
                  onClick={() => toggle(c.key)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
