import { ClipTrimmer } from '../components/ClipTrimmer';
import { useEffect, useMemo, useState } from 'react';
import type { CategoryId, Question, QType, Song } from '../../shared/types';
import { CATEGORIES } from '../../shared/categories';
import { api, uploadFile } from '../lib/socket';
import { navigate } from '../components/common';
import { isClip, youtubeId } from '../components/Clip';

const TYPES: [QType, string][] = [
  ['open', 'Åbent spørgsmål'], ['mc', 'Multiple choice'], ['truefalse', 'Sandt/falsk'], ['clues', 'Ledetråde (Hvem er jeg)'],
  ['music', 'Musik (gæt sangen)'], ['beforeafter', 'Før eller efter'], ['buzzer', 'Buzzer/reaktion'], ['challenge', 'Individuel udfordring'],
];

const blank = (category: CategoryId): Question => ({ id: '', category, type: 'open', question: '', answer: '', difficulty: 'medium' });

export default function Editor() {
  const [list, setList] = useState<Question[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [edit, setEdit] = useState<Question | null>(null);
  const [msg, setMsg] = useState('');

  const load = () => {
    api<Question[]>('/api/questions').then(setList);
    api<Song[]>('/api/songs').then(setSongs);
  };
  useEffect(load, []);

  const shown = useMemo(
    () => list.filter((q) => (cat === 'all' || q.category === cat) && (!search || JSON.stringify(q).toLowerCase().includes(search.toLowerCase()))),
    [list, cat, search],
  );

  const save = async () => {
    if (!edit) return;
    if (!edit.question.trim() || !edit.answer.trim()) return setMsg('Spørgsmål og svar skal udfyldes');
    if (edit.type === 'mc' && !edit.options?.includes(edit.answer)) return setMsg('Det korrekte svar skal være en af svarmulighederne');
    const q = { ...edit };
    if (q.id) await api(`/api/questions/${encodeURIComponent(q.id)}`, 'PUT', q);
    else await api('/api/questions', 'POST', q);
    setEdit(null);
    setMsg('Gemt ✔');
    load();
  };

  const del = async (q: Question) => {
    if (!confirm(`Slet "${q.question}"?`)) return;
    await api(`/api/questions/${encodeURIComponent(q.id)}`, 'DELETE');
    load();
  };

  const importFile = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      const r = await api('/api/questions/import', 'POST', data);
      setMsg(`Importerede ${r.imported} spørgsmål og ${r.songs} sange${r.skipped ? ` (${r.skipped} ugyldige sprunget over)` : ''}`);
      load();
    } catch (e: any) {
      setMsg('Import fejlede: ' + e.message);
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    list.forEach((q) => (c[q.category] = (c[q.category] ?? 0) + 1));
    return c;
  }, [list]);

  return (
    <div className="page wide">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>📝 Spørgsmålseditor</h1>
        <div className="spacer" />
        <button className="btn gold" onClick={() => setEdit(blank(cat === 'all' ? 'jul' : cat))}>+ Nyt spørgsmål</button>
        <a className="btn" href="/api/questions/export" download>⬇ Eksportér</a>
        <label className="btn">⬆ Importér<input type="file" accept=".json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} /></label>
        <button className="btn ghost" onClick={async () => { const r = await api('/api/questions/restore-defaults', 'POST'); setMsg(`Gendannede ${r.added} standardspørgsmål/sange`); load(); }}>Gendan standard</button>
      </header>
      {msg && <p className="notice" onClick={() => setMsg('')}>{msg}</p>}

      <div className="editor">
        <aside className="panel">
          <button className={`cat-btn ${cat === 'all' ? 'active' : ''}`} onClick={() => setCat('all')}>Alle <small>{list.length}</small></button>
          {CATEGORIES.map((c) => (
            <button key={c.id} className={`cat-btn ${cat === c.id ? 'active' : ''}`} onClick={() => setCat(c.id)}>
              {c.icon} {c.name} <small>{counts[c.id] ?? 0}{c.id === 'musik' ? ` + ${songs.filter((s) => s.inMusicQuiz).length} sange` : ''}</small>
            </button>
          ))}
        </aside>

        <section className="panel">
          <input className="search" placeholder="Søg…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {cat === 'musik' && <p className="muted">Musikquizzens sange styres i <a href="/settings?tab=musik" onClick={(e) => { e.preventDefault(); navigate('/settings?tab=musik'); }}>sanglisten</a>.</p>}
          <table className="qtable">
            <thead><tr><th>Spørgsmål</th><th>Svar</th><th>Type</th><th>Sværhed</th><th /></tr></thead>
            <tbody>
              {shown.map((q) => (
                <tr key={q.id}>
                  <td>{q.media?.kind === 'emoji' && <span>{q.media.src} </span>}{q.question}{q.clues && <small className="muted"> ({q.clues.length} ledetråde)</small>}</td>
                  <td className="gold-text">{q.answer}</td>
                  <td><small>{TYPES.find((t) => t[0] === q.type)?.[1]}</small></td>
                  <td><span className={`diff ${q.difficulty}`}>{q.difficulty}</span></td>
                  <td className="nowrap">
                    <button className="btn sm" onClick={() => setEdit(structuredClone(q))}>Redigér</button>
                    <button className="btn sm ghost" onClick={() => del(q)}>Slet</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {edit && <QuestionForm q={edit} songs={songs} onChange={setEdit} onSave={save} onCancel={() => setEdit(null)} />}
    </div>
  );
}

function QuestionForm({ q, songs, onChange, onSave, onCancel }: { q: Question; songs: Song[]; onChange: (q: Question) => void; onSave: () => void; onCancel: () => void }) {
  const set = (patch: Partial<Question>) => onChange({ ...q, ...patch });
  const lines = (v?: string[]) => (v ?? []).join('\n');
  const fromLines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  return (
    <div className="modal-bg" onClick={onCancel}>
      <div className="modal panel" onClick={(e) => e.stopPropagation()}>
        <h2>{q.id ? 'Redigér spørgsmål' : 'Nyt spørgsmål'}</h2>
        <div className="form-grid">
          <label>Kategori
            <select value={q.category} onChange={(e) => set({ category: e.target.value as CategoryId })}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </select>
          </label>
          <label>Type
            <select value={q.type} onChange={(e) => {
              const type = e.target.value as QType;
              set({ type, options: type === 'truefalse' ? ['Sandt', 'Falsk'] : type === 'beforeafter' ? ['Før', 'Efter'] : q.options });
            }}>
              {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>Sværhedsgrad
            <select value={q.difficulty} onChange={(e) => set({ difficulty: e.target.value as Question['difficulty'] })}>
              <option value="easy">Let</option><option value="medium">Middel</option><option value="hard">Svær</option>
            </select>
          </label>
          <label>Pointværdi (tom = kategoriens standard)
            <input type="number" value={q.points ?? ''} onChange={(e) => set({ points: e.target.value === '' ? undefined : +e.target.value })} />
          </label>
          <label>Underkategori<input value={q.subtype ?? ''} onChange={(e) => set({ subtype: e.target.value || undefined })} placeholder="fx Maps, Tabu, Citat" /></label>
          {q.type === 'challenge' || q.type === 'buzzer' ? (
            <label>Sekunder på uret<input type="number" value={q.seconds ?? ''} onChange={(e) => set({ seconds: e.target.value ? +e.target.value : undefined })} /></label>
          ) : <span />}
        </div>
        <label>Spørgsmål<textarea rows={2} value={q.question} onChange={(e) => set({ question: e.target.value })} /></label>
        {q.type === 'mc' && (
          <label>Svarmuligheder (én pr. linje)<textarea rows={4} value={lines(q.options)} onChange={(e) => set({ options: fromLines(e.target.value) })} /></label>
        )}
        {q.type === 'clues' && (
          <label>Ledetråde (én pr. linje – første er sværest)<textarea rows={4} value={lines(q.clues)} onChange={(e) => set({ clues: fromLines(e.target.value) })} /></label>
        )}
        {q.type === 'challenge' && (
          <label>Forbudte ord (Tabu, én pr. linje)<textarea rows={3} value={lines(q.forbidden)} onChange={(e) => set({ forbidden: fromLines(e.target.value) })} /></label>
        )}
        {(q.type === 'music' || q.type === 'beforeafter') && (
          <div className="form-grid">
            <label>Sang
              <select value={q.songId ?? ''} onChange={(e) => set({ songId: e.target.value })}>
                <option value="">– vælg –</option>
                {songs.map((s) => <option key={s.id} value={s.id}>{s.artist} – {s.title} ({s.year})</option>)}
              </select>
            </label>
            {q.type === 'beforeafter' && <label>Vist årstal<input type="number" value={q.year ?? ''} onChange={(e) => set({ year: +e.target.value })} /></label>}
          </div>
        )}
        <label>Korrekt svar
          {q.type === 'mc' || q.type === 'truefalse' || q.type === 'beforeafter' ? (
            <select value={q.answer} onChange={(e) => set({ answer: e.target.value })}>
              <option value="">– vælg –</option>
              {(q.options ?? []).map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : <input value={q.answer} onChange={(e) => set({ answer: e.target.value })} />}
        </label>
        <label>Forklaring (vises efter afsløring)<textarea rows={2} value={q.explanation ?? ''} onChange={(e) => set({ explanation: e.target.value || undefined })} /></label>
        <div className="form-grid">
          <label>Medie
            <select value={q.media?.kind ?? ''} onChange={(e) => set({ media: e.target.value ? { kind: e.target.value as any, src: q.media?.src ?? '' } : undefined })}>
              <option value="">Intet</option><option value="emoji">Emojis</option><option value="image">Billede</option><option value="video">Videoklip (fil/URL)</option><option value="audio">Lydklip</option>
            </select>
          </label>
          {q.media && (
            <label>{q.media.kind === 'emoji' ? 'Emojis' : q.media.kind === 'youtube' ? 'YouTube-link' : 'URL eller upload'}
              <div className="row">
                <input value={q.media.src} onChange={(e) => set({ media: { ...q.media!, src: e.target.value } })} />
                {q.media.kind !== 'emoji' && q.media.kind !== 'youtube' && (
                  <label className="btn sm">Upload<input type="file" hidden accept={q.media.kind === 'audio' ? 'audio/*' : q.media.kind === 'video' ? 'video/*' : 'image/*'} onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) set({ media: { ...q.media!, src: await uploadFile(f) } });
                  }} /></label>
                )}
              </div>
            </label>
          )}
        </div>
        {q.media?.kind === 'image' && q.media.src && <img className="preview-img" src={q.media.src} alt="" />}
        {isClip(q.media) && (
          <div className="form-grid">
            <label>Klip starter ved (sek.)<input type="number" min={0} step={0.5} value={q.media!.start ?? ''} onChange={(e) => set({ media: { ...q.media!, start: e.target.value === '' ? undefined : +e.target.value } })} /></label>
            <label>Klip slutter ved (sek., tom = til slut)<input type="number" min={0} step={0.5} value={q.media!.end ?? ''} onChange={(e) => set({ media: { ...q.media!, end: e.target.value === '' ? undefined : +e.target.value } })} /></label>
          </div>
        )}
        {q.media?.kind === 'youtube' && q.media.src && !youtubeId(q.media.src) && <p className="error">Kunne ikke finde et YouTube-video-ID i linket.</p>}
        {isClip(q.media) && <p className="muted small">Tip: Brug fx filmens officielle trailer på YouTube eller dine egne klip. Nogle YouTube-videoer tillader ikke afspilning uden for YouTube – test klippet før juleaften.</p>}
        {q.media?.kind === 'video' && q.media.src && (
          <ClipTrimmer
            src={q.media.src}
            start={q.media.start}
            end={q.media.end}
            onChange={(start, end) => set({ media: { ...q.media!, start, end } })}
          />
        )}
        <div className="row">
          <button className="btn gold" onClick={onSave}>Gem</button>
          <button className="btn ghost" onClick={onCancel}>Annullér</button>
        </div>
      </div>
    </div>
  );
}
