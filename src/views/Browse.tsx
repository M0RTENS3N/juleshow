import { useEffect, useMemo, useState } from 'react';
import type { Question } from '../../shared/types';
import { CATEGORIES } from '../../shared/categories';
import { api } from '../lib/socket';
import { navigate } from '../components/common';

/** Navne til kategorier, der ikke længere ligger i menuen (fx pulje-kategorierne til jeopardy-tavlen) */
const EXTRA_NAMES: Record<string, string> = { gak: 'Året der Gak (pulje)', filmjeopardy: 'Film-jeopardy (pulje)' };
const nameOf = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? EXTRA_NAMES[id] ?? id;

/** Gennemse alle spørgsmål og svar – kun til at læse i */
export default function Browse() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [cat, setCat] = useState('gak');
  const [text, setText] = useState('');

  useEffect(() => {
    api<Question[]>('/api/questions').then(setQuestions);
  }, []);

  const cats = useMemo(() => [...new Set(questions.map((q) => q.category))].sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'da')), [questions]);
  const needle = text.trim().toLowerCase();
  const shown = questions
    .filter((q) => (cat === 'alle' || q.category === cat) && (!needle || `${q.question} ${q.answer}`.toLowerCase().includes(needle)))
    .sort((a, b) => (a.subtype ?? '').localeCompare(b.subtype ?? '', 'da') || (a.points ?? 0) - (b.points ?? 0));

  return (
    <div className="page">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>📚 Gennemse spørgsmål</h1>
      </header>

      <div className="row wrap">
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="alle">Alle kategorier ({questions.length})</option>
          {cats.map((c) => (
            <option key={c} value={c}>{nameOf(c)} ({questions.filter((q) => q.category === c).length})</option>
          ))}
        </select>
        <input className="search" placeholder="Søg i spørgsmål eller svar…" value={text} onChange={(e) => setText(e.target.value)} />
        <small className="muted">{shown.length} spørgsmål</small>
      </div>

      <table className="qtable">
        <thead>
          <tr><th>Point</th><th>Underkategori</th><th>Spørgsmål</th><th>Svar</th><th>ID</th></tr>
        </thead>
        <tbody>
          {shown.map((q) => (
            <tr key={q.id}>
              <td>{q.points ?? '–'}</td>
              <td>{q.subtype ?? ''}</td>
              <td>{q.question}</td>
              <td><b>{q.answer}</b></td>
              <td className="muted small">{q.id}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
