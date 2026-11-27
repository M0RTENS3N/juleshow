import { useEffect, useState } from 'react';
import type { Song } from '../../shared/types';
import { ALL_SONGS, SONG_CATEGORIES } from '../../shared/music';
import { api } from '../lib/socket';

let cache: Promise<Song[]> | null = null;
const loadSongs = () => (cache ??= api<Song[]>('/api/songs'));

/** Vælg sangkategorier til musikquiz / musik-jeopardy. Ingen valgt = alle sange. */
export function SongCatPicker({ value, onChange, jeopardy }: { value: string[]; onChange: (v: string[]) => void; jeopardy?: boolean }) {
  const [songs, setSongs] = useState<Song[]>([]);
  useEffect(() => {
    loadSongs().then(setSongs);
  }, []);
  const toggle = (id: string) => {
    const v = value.filter((x) => x !== ALL_SONGS);
    onChange(v.includes(id) ? v.filter((x) => x !== id) : [...v, id]);
  };
  const all = value.includes(ALL_SONGS);
  return (
    <div className="songcat-picker">
      <small className="muted">{jeopardy ? 'Kolonner på tavlen:' : 'Sangkategori:'}</small>
      {!jeopardy && (
        <button className={`songcat ${all ? 'on' : ''}`} onClick={() => onChange([ALL_SONGS])} title="Hele sangbiblioteket i tilfældig rækkefølge">
          🔀 Alle sange <small>{songs.length}</small>
        </button>
      )}
      <button className={`songcat ${value.length === 0 ? 'on' : ''}`} onClick={() => onChange([])} title={jeopardy ? 'Alle kategorier som kolonner' : 'Kun sange markeret "med i musikquizzen"'}>
        {jeopardy ? 'Alle kategorier' : `Udvalgte ${songs.filter((s) => s.inMusicQuiz).length}`}
      </button>
      {SONG_CATEGORIES.map((c) => {
        const n = songs.filter(c.match).length;
        return (
          <button key={c.id} className={`songcat ${value.includes(c.id) ? 'on' : ''}`} disabled={!n} onClick={() => toggle(c.id)}>
            {c.icon} {c.name} <small>{n}</small>
          </button>
        );
      })}
    </div>
  );
}
