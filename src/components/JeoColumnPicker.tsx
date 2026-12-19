import { JEO_COLUMNS } from '../../shared/jeopardy';

const GROUPS = ['Musik', 'Året der Gak', 'Film'] as const;
/** Mere end dette gør tavlen for bred til at læse fra sofaen */
const MAX_COLUMNS = 6;

/** Vælg kolonnerne på den samlede jeopardy-tavle – musik, Året der Gak og film blandes frit */
export function JeoColumnPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (key: string) => onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <div className="jeo-picker">
      <div className="row wrap">
        <small className="muted">
          {value.length} kolonner · {value.length * 5} spørgsmål
          {value.length > MAX_COLUMNS && <span className="error"> · Over {MAX_COLUMNS} kolonner bliver tavlen svær at læse på TV'et</span>}
        </small>
        <button className="btn sm ghost" onClick={() => onChange(JEO_COLUMNS.map((c) => c.key))}>Alle</button>
        <button className="btn sm ghost" onClick={() => onChange([])}>Ingen</button>
      </div>
      {GROUPS.map((g) => (
        <div key={g} className="jeo-group">
          <b>{g}</b>
          {JEO_COLUMNS.filter((c) => c.group === g).map((c) => (
            <label key={c.key} className="check">
              <input type="checkbox" checked={value.includes(c.key)} onChange={() => toggle(c.key)} /> {c.name}
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}
