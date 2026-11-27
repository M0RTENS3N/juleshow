import { useEffect, useState } from 'react';
import type { Song } from '../../shared/types';
import { SONG_CATEGORIES } from '../../shared/music';
import { api } from '../lib/socket';

let cache: Promise<Song[]> | null = null;
const loadSongs = () => (cache ??= api<Song[]>('/api/songs'));

/** Vælg sangkategorier til musikquiz / musik-jeopardy. Ingen valgt = alle sange. */
export function SongCatPicker({ value, onChange, jeopardy }: { value: string[]; onChange: (v: string[]) => void; jeopardy?: boolean }) {
  const [songs, setSongs] = useState<Song[]>([]);
  useEffect(() => {
    loadSongs().then(setSongs);
  }, []);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="songcat-picker">
      <small className="muted">{jeopardy ? 'Kolonner på tavlen:' : 'Sangkategori:'}</small>
      <button className={`songcat ${value.length === 0 ? 'on' : ''}`} onClick={() => onChange([])}>Alle</button>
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
