import { useEffect, useRef, useState } from 'react';
import type { CategoryId, Settings as S, Song, TeamId } from '../../shared/types';
import { CATEGORIES } from '../../shared/categories';
import { api, useGame } from '../lib/socket';
import { navigate } from '../components/common';
import { playSfx } from '../lib/sfx';
import { hidSupported, requestHidDevice, teamForInput, useBuzzerInputs, type RawInput } from '../lib/buzzer';
import { redirectUri, resolveSongUri, searchTracks, spotifyLogin, spotifyPlayer, type TrackHit } from '../lib/spotify';
import { useMusic } from '../lib/music';

const TABS = [['spil', '👥 Hold & spil'], ['musik', '🎵 Musik'], ['buzzer', '🔴 Buzzer'], ['lyd', '🔊 Lyd']] as const;

export default function Settings() {
  const [tab, setTab] = useState(new URLSearchParams(location.search).get('tab') || 'spil');
  const { view, socket } = useGame('qm');
  const [s, setS] = useState<S | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<S>('/api/settings').then(setS);
  }, []);

  const save = async (patch: Partial<S>) => {
    const next = await api<S>('/api/settings', 'PUT', patch);
    setS(next);
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
  };

  if (!s || !view) return <div className="page"><p>Indlæser…</p></div>;

  return (
    <div className="page wide">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>Indstillinger</h1>
        {saved && <span className="dot ok">Gemt</span>}
      </header>
      <nav className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => { setTab(id); history.replaceState({}, '', `/settings?tab=${id}`); }}>{label}</button>
        ))}
      </nav>
      {tab === 'spil' && <GameSettings s={s} save={save} />}
      {tab === 'musik' && <MusicSettings s={s} save={save} />}
      {tab === 'buzzer' && <BuzzerSettings s={s} save={save} socket={socket} />}
      {tab === 'lyd' && <SoundSettings s={s} save={save} />}
    </div>
  );
}

type P = { s: S; save: (p: Partial<S>) => Promise<void> };

function GameSettings({ s, save }: P) {
  const order = s.categoryOrder;
  const move = (i: number, d: number) => {
    const o = [...order];
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    save({ categoryOrder: o });
  };
  const setCat = (id: CategoryId, k: 'points' | 'count' | 'seconds', v: number) =>
    save({ categories: { ...s.categories, [id]: { ...s.categories[id], [k]: v } } });
  const nums = (v: number[]) => v.join(', ');
  const parseNums = (t: string) => t.split(',').map((x) => +x.trim()).filter((x) => !isNaN(x));

  return (
    <>
      <section className="panel">
        <h3>Show og hold</h3>
        <div className="form-grid">
          <label>Showets titel<input defaultValue={s.showTitle} onBlur={(e) => save({ showTitle: e.target.value || 'JULESHOW' })} /></label>
          <label>Tema
            <select value={s.theme} onChange={(e) => save({ theme: e.target.value as S['theme'] })}>
              <option value="jul">Jul (sne og lys)</option>
              <option value="neutral">Neutral (til andre arrangementer)</option>
            </select>
          </label>
          {(['red', 'blue'] as TeamId[]).map((t) => (
            <label key={t}>Standardnavn {t === 'red' ? 'rødt' : 'blåt'} hold
              <input defaultValue={s.defaultTeamNames[t]} onBlur={(e) => save({ defaultTeamNames: { ...s.defaultTeamNames, [t]: e.target.value } })} />
            </label>
          ))}
          <label>Standard sværhedsgrad
            <select value={s.difficulty} onChange={(e) => save({ difficulty: e.target.value as S['difficulty'] })}>
              <option value="mixed">Blandet</option><option value="easy">Let</option><option value="medium">Middel</option><option value="hard">Svær</option>
            </select>
          </label>
          <label>Bonuspoint (knappen ⭐)<input type="number" defaultValue={s.bonusPoints} onBlur={(e) => save({ bonusPoints: +e.target.value })} /></label>
          <label>Musikquiz: klip-længder (sek)<input defaultValue={nums(s.musicSnippets)} onBlur={(e) => save({ musicSnippets: parseNums(e.target.value) })} /></label>
          <label>Musikquiz: point pr. forsøg<input defaultValue={nums(s.musicPoints)} onBlur={(e) => save({ musicPoints: parseNums(e.target.value) })} /></label>
          <label>Hvem er jeg: point pr. ledetråd<input defaultValue={nums(s.cluePoints)} onBlur={(e) => save({ cluePoints: parseNums(e.target.value) })} /></label>
        </div>
        <button className="btn ghost sm" onClick={() => confirm('Glem hvilke spørgsmål der er spillet i tidligere spil?') && save({ playedHistory: [] })}>
          Nulstil spillede spørgsmål ({s.playedHistory.length})
        </button>
      </section>
      <section className="panel">
        <h3>Kategorier – rækkefølge (fuldt spil), antal, point og tid</h3>
        <table className="qtable">
          <thead><tr><th>#</th><th>Kategori</th><th>Antal spørgsmål</th><th>Point</th><th>Sek. pr. spørgsmål</th><th /></tr></thead>
          <tbody>
            {[...order, ...CATEGORIES.map((c) => c.id).filter((id) => !order.includes(id))].map((id) => {
              const c = CATEGORIES.find((x) => x.id === id)!;
              const i = order.indexOf(id);
              const cs = s.categories[id];
              return (
                <tr key={id} className={i < 0 ? 'muted' : ''}>
                  <td>{i >= 0 ? i + 1 : '–'}</td>
                  <td>{c.icon} {c.name}</td>
                  <td><input type="number" defaultValue={cs.count} onBlur={(e) => setCat(id, 'count', +e.target.value)} /></td>
                  <td><input type="number" defaultValue={cs.points} onBlur={(e) => setCat(id, 'points', +e.target.value)} /></td>
                  <td><input type="number" defaultValue={cs.seconds} onBlur={(e) => setCat(id, 'seconds', +e.target.value)} /></td>
                  <td className="nowrap">
                    {i >= 0 ? (
                      <>
                        <button className="btn sm ghost" onClick={() => move(i, -1)}>▲</button>
                        <button className="btn sm ghost" onClick={() => move(i, 1)}>▼</button>
                        <button className="btn sm ghost" onClick={() => save({ categoryOrder: order.filter((x) => x !== id) })}>Fjern</button>
                      </>
                    ) : <button className="btn sm" onClick={() => save({ categoryOrder: [...order, id] })}>Tilføj</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}

function MusicSettings({ s, save }: P) {
  const [status, setStatus] = useState<{ connected: boolean }>({ connected: false });
  const [songs, setSongs] = useState<Song[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<TrackHit[]>([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [, force] = useState(0);
  const music = useMusic(s.musicSource, () => {});

  const load = () => {
    api('/api/spotify/status').then(setStatus);
    api<Song[]>('/api/songs').then(setSongs);
    api<string[]>('/api/music-files').then(setFiles);
  };
  useEffect(load, []);
  useEffect(() => spotifyPlayer.subscribe(() => force((n) => n + 1)) as () => void, []);

  const updateSong = async (song: Song) => {
    await api(`/api/songs/${song.id}`, 'PUT', song);
    setSongs((l) => l.map((x) => (x.id === song.id ? song : x)));
  };
  const search = async () => {
    setErr('');
    try {
      setHits(await searchTracks(q, 8));
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const addHit = async (h: TrackHit) => {
    await api('/api/songs', 'POST', { title: h.name, artist: h.artists, year: h.year, spotifyUri: h.uri, inMusicQuiz: true });
    load();
  };
  const addManual = async () => {
    const title = prompt('Titel?');
    if (!title) return;
    const artist = prompt('Kunstner?') || '';
    const year = +(prompt('Udgivelsesår?') || 0);
    await api('/api/songs', 'POST', { title, artist, year, inMusicQuiz: true });
    load();
  };
  const matchAll = async () => {
    setErr('');
    for (const song of songs.filter((x) => !x.spotifyUri)) {
      setBusy(`Finder ${song.title}…`);
      try {
        await resolveSongUri(song);
      } catch (e: any) {
        setErr(e.message);
        break;
      }
    }
    setBusy('');
    load();
  };

  return (
    <>
      <section className="panel">
        <h3>Musikkilde</h3>
        <div className="row wrap">
          {([['spotify', 'Spotify (Premium)'], ['local', 'Lokale lydfiler'], ['manual', 'Manuel (kun nedtælling)']] as const).map(([v, l]) => (
            <label key={v} className="check"><input type="radio" checked={s.musicSource === v} onChange={() => save({ musicSource: v })} /> {l}</label>
          ))}
        </div>
        <p className="muted small">
          Spotify kræver Premium og en app i Spotify Developer Dashboard. Lokale filer lægges i mappen <code>music/</code> og kobles til sangene nedenfor.
          "Manuel" bruges hvis man selv afspiller fra fx Spotify-appen – quizzen styrer så kun nedtælling og visning.
        </p>
      </section>

      <section className="panel">
        <h3>Spotify</h3>
        <ol className="small">
          <li>Opret en app på <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">developer.spotify.com/dashboard</a> (vælg "Web API" og "Web Playback SDK").</li>
          <li>Tilføj Redirect URI: <code>{redirectUri()}</code> (Spotify kræver 127.0.0.1 – ikke "localhost").</li>
          <li>Indsæt Client ID herunder og log ind med en Premium-konto.</li>
        </ol>
        <div className="row wrap">
          <label>Client ID<input defaultValue={s.spotifyClientId} onBlur={(e) => save({ spotifyClientId: e.target.value.trim() })} style={{ width: 320 }} /></label>
          {location.hostname === 'localhost' && <span className="error">Åbn appen via 127.0.0.1 i stedet for localhost før login.</span>}
          {status.connected ? (
            <>
              <span className="dot ok">Logget ind</span>
              <button className="btn sm ghost" onClick={async () => { await api('/api/spotify/logout', 'POST'); load(); }}>Log ud</button>
            </>
          ) : (
            <button className="btn gold" disabled={!s.spotifyClientId} onClick={() => spotifyLogin(s.spotifyClientId)}>Log ind med Spotify</button>
          )}
          <span className={`dot ${spotifyPlayer.status === 'ready' ? 'ok' : spotifyPlayer.status === 'error' ? 'bad' : 'idle'}`}>
            Afspiller: {spotifyPlayer.status}{spotifyPlayer.error ? ` – ${spotifyPlayer.error}` : ''}
          </span>
          {status.connected && <button className="btn sm" onClick={() => { spotifyPlayer.status = 'off'; spotifyPlayer.init(); }}>Start afspiller</button>}
        </div>
        {status.connected && (
          <div className="row">
            <input className="search" placeholder="Søg efter en sang på Spotify…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} />
            <button className="btn" onClick={search}>Søg</button>
          </div>
        )}
        {hits.length > 0 && (
          <ul className="hits">
            {hits.map((h) => (
              <li key={h.uri}>
                {h.image && <img src={h.image} alt="" />} <b>{h.name}</b> – {h.artists} ({h.year})
                <button className="btn sm" onClick={() => addHit(h)}>+ Tilføj</button>
              </li>
            ))}
          </ul>
        )}
        {err && <p className="error">⚠ {err}</p>}
      </section>

      <section className="panel">
        <h3>Sangliste ({songs.length}) <small className="muted">{songs.filter((x) => x.inMusicQuiz).length} i musikquizzen</small></h3>
        <div className="row wrap">
          <button className="btn sm" onClick={addManual}>+ Tilføj sang manuelt</button>
          {status.connected && <button className="btn sm" onClick={matchAll} disabled={!!busy}>Find alle på Spotify</button>}
          {busy && <span className="muted">{busy}</span>}
          {music.status.playing && <button className="btn sm" onClick={music.stop}>■ Stop afspilning</button>}
          {music.status.error && <span className="error">{music.status.error}</span>}
        </div>
        <table className="qtable">
          <thead><tr><th>Quiz</th><th>Titel</th><th>Kunstner</th><th>År</th><th>Spotify</th><th>Lokal fil</th><th>Start (sek)</th><th /></tr></thead>
          <tbody>
            {songs.map((song) => (
              <tr key={song.id}>
                <td><input type="checkbox" checked={song.inMusicQuiz} onChange={(e) => updateSong({ ...song, inMusicQuiz: e.target.checked })} title="Med i musikquizzen" /></td>
                <td><input defaultValue={song.title} onBlur={(e) => e.target.value !== song.title && updateSong({ ...song, title: e.target.value })} /></td>
                <td><input defaultValue={song.artist} onBlur={(e) => e.target.value !== song.artist && updateSong({ ...song, artist: e.target.value })} /></td>
                <td><input type="number" style={{ width: 70 }} defaultValue={song.year} onBlur={(e) => updateSong({ ...song, year: +e.target.value })} /></td>
                <td><input placeholder="spotify:track:…" defaultValue={song.spotifyUri ?? ''} onBlur={(e) => updateSong({ ...song, spotifyUri: e.target.value.trim() || undefined })} /></td>
                <td>
                  <select value={song.localFile ?? ''} onChange={(e) => updateSong({ ...song, localFile: e.target.value || undefined })}>
                    <option value="">–</option>
                    {files.map((f) => <option key={f}>{f}</option>)}
                  </select>
                </td>
                <td><input type="number" style={{ width: 60 }} defaultValue={(song.startMs ?? 0) / 1000} onBlur={(e) => updateSong({ ...song, startMs: Math.round(+e.target.value * 1000) })} /></td>
                <td className="nowrap">
                  <button className="btn sm" title="Test 5 sekunders klip" onClick={() => music.play(song, 5)}>▶ 5s</button>
                  <button className="btn sm ghost" onClick={async () => { if (confirm(`Slet ${song.title}?`)) { await api(`/api/songs/${song.id}`, 'DELETE'); load(); } }}>Slet</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

function BuzzerSettings({ s, save, socket }: P & { socket: React.MutableRefObject<any> }) {
  const [learn, setLearn] = useState<TeamId | null>(null);
  const [last, setLast] = useState<{ input: RawInput; team: TeamId | null; at: number } | null>(null);
  const [testWinner, setTestWinner] = useState<TeamId | null>(null);
  const [err, setErr] = useState('');
  const learnRef = useRef(learn);
  learnRef.current = learn;
  const sRef = useRef(s);
  sRef.current = s;

  const inputs = useBuzzerInputs((input) => {
    const cur = sRef.current;
    if (input.source === 'keyboard' && input.code === 'Escape') {
      setTestWinner(null);
      return;
    }
    const L = learnRef.current;
    if (L) {
      const b = cur.buzzer;
      if (input.source === 'keyboard') save({ buzzer: { ...b, keyboard: { ...b.keyboard, [L]: [input.code] } } });
      if (input.source === 'gamepad') save({ buzzer: { ...b, gamepad: { ...b.gamepad, [L]: { index: input.index, button: input.button } } } });
      if (input.source === 'hid') save({ buzzer: { ...b, hid: { ...b.hid, [L]: { vendorId: input.vendorId, productId: input.productId, signature: input.signature } } } });
      setLearn(null);
      return;
    }
    const team = teamForInput(input, cur.buzzer);
    setLast({ input, team, at: Date.now() });
    if (team) {
      setTestWinner((w) => w ?? team); // første tryk vinder, ligesom i spillet
      socket.current?.emit('buzzTest', { team });
    }
  });

  const describe = (t: TeamId) => {
    const b = s.buzzer;
    const parts = [...(b.keyboard[t] ?? []).map((k) => `Tast ${k.replace('Key', '')}`)];
    if (b.gamepad[t]) parts.push(`Gamepad ${b.gamepad[t]!.index} knap ${b.gamepad[t]!.button}`);
    if (b.hid[t]) parts.push(`HID ${b.hid[t]!.vendorId.toString(16)}:${b.hid[t]!.productId.toString(16)}`);
    return parts.join(' · ') || 'Ingen';
  };
  const connected = [...inputs.hidDevices, ...inputs.gamepads];

  return (
    <>
      <section className="panel">
        <h3>Status</h3>
        <div className="row wrap">
          <span className={`dot ${connected.length ? 'ok' : 'idle'}`}>{connected.length ? `Tilsluttet: ${connected.join(', ')}` : 'Ingen HID/gamepad-buzzer fundet – tastatur bruges'}</span>
          <button className="btn" onClick={async () => { setErr(''); try { await requestHidDevice(); } catch (e: any) { setErr(e.message); } }} disabled={!hidSupported()}>
            🔌 Forbind USB-buzzer (WebHID)
          </button>
        </div>
        {!hidSupported() && <p className="error">WebHID kræver Chrome eller Edge.</p>}
        {err && <p className="error">{err}</p>}
        <p className="muted small">
          Sådan virker det: De fleste USB-buzzere opfører sig som et <b>tastatur</b> (sender et tastetryk) eller en <b>gamepad</b>. Begge virker uden ekstra opsætning – tryk "Lær" og tryk på buzzeren.
          Andre buzzere kan forbindes via WebHID-knappen ovenfor (Chrome tillader ikke WebHID for tastatur-enheder – brug tastaturindlæring til dem).
        </p>
      </section>

      <section className="panel">
        <h3>Tildeling</h3>
        {(['red', 'blue'] as TeamId[]).map((t) => (
          <div key={t} className={`map-row ${t}`}>
            <b>{t === 'red' ? 'Hold Rød' : 'Hold Blå'}</b>
            <span>{describe(t)}</span>
            <button className={`btn ${learn === t ? 'gold' : ''}`} onClick={() => setLearn(learn === t ? null : t)}>{learn === t ? 'Tryk på buzzeren nu…' : 'Lær buzzer'}</button>
            <button className="btn sm ghost" onClick={() => save({ buzzer: { ...s.buzzer, keyboard: { ...s.buzzer.keyboard, [t]: [t === 'red' ? 'KeyR' : 'KeyB'] }, gamepad: { ...s.buzzer.gamepad, [t]: undefined }, hid: { ...s.buzzer.hid, [t]: undefined } } })}>Nulstil</button>
          </div>
        ))}
        <label>Spærretid efter nulstilling (ms) – forhindrer at et "hængende" tryk tæller
          <input type="number" defaultValue={s.buzzerLockMs} onBlur={(e) => save({ buzzerLockMs: +e.target.value })} />
        </label>
      </section>

      <section className="panel">
        <h3>Test buzzeren</h3>
        <div className={`buzz-test ${testWinner ?? ''}`}>
          {testWinner ? `🔔 ${testWinner === 'red' ? 'RØD' : 'BLÅ'} VANDT!` : 'Tryk på en buzzer…'}
        </div>
        <button className="btn" onClick={() => setTestWinner(null)}>Nulstil (ESC)</button>
        {last && (
          <p className="muted small">
            Sidste input: {last.input.source} {last.input.source === 'keyboard' ? last.input.code : last.input.source === 'gamepad' ? `${last.input.name} knap ${last.input.button}` : `${last.input.name} ${last.input.signature}`}
            {' → '}{last.team ? (last.team === 'red' ? 'Hold Rød' : 'Hold Blå') : 'ikke tildelt'}
          </p>
        )}
        <p className="muted small">Genveje i spillet: R = Rød · B = Blå · ESC = nulstil buzzer · SPACE = start/pause nedtælling · F = fuld skærm (TV)</p>
      </section>
    </>
  );
}

function SoundSettings({ s, save }: P) {
  const types = ['start', 'question', 'correct', 'wrong', 'buzzer', 'points', 'roundend', 'winner', 'timeup'] as const;
  const names: Record<string, string> = { start: 'Start', question: 'Nyt spørgsmål', correct: 'Korrekt', wrong: 'Forkert', buzzer: 'Buzzer', points: 'Pointændring', roundend: 'Rundeslut', winner: 'Vinder', timeup: 'Tiden er gået' };
  return (
    <section className="panel">
      <h3>Lydeffekter</h3>
      <label className="check"><input type="checkbox" checked={s.sfxEnabled} onChange={(e) => save({ sfxEnabled: e.target.checked })} /> Lydeffekter slået til</label>
      <label>Lydstyrke: {Math.round(s.sfxVolume * 100)}%
        <input type="range" min={0} max={1} step={0.05} defaultValue={s.sfxVolume} onChange={(e) => save({ sfxVolume: +e.target.value })} />
      </label>
      <label>Afspil lydeffekter fra
        <select value={s.sfxOutput} onChange={(e) => save({ sfxOutput: e.target.value as S['sfxOutput'] })}>
          <option value="tv">TV-vinduet (anbefalet)</option>
          <option value="qm">Quizmaster-vinduet</option>
          <option value="both">Begge</option>
        </select>
      </label>
      <div className="row wrap">
        {types.map((t) => <button key={t} className="btn sm" onClick={() => playSfx(t, s.sfxVolume)}>▶ {names[t]}</button>)}
      </div>
      <p className="muted small">Lydfilerne ligger i <code>public/sounds/sfx_*.wav</code> og kan udskiftes med egne filer.</p>
    </section>
  );
}
