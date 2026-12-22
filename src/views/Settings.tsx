import { useEffect, useState } from 'react';
import type { CategoryId, Settings as S, Song, TeamId, AnswerMode } from '../../shared/types';
import { ALL_TEAM_IDS, TEAM_COLOR_NAME } from '../../shared/types';
import { CATEGORIES, MODE_INFO } from '../../shared/categories';
import { api } from '../lib/socket';
import { navigate } from '../components/common';
import { playSfx } from '../lib/sfx';
import { redirectUri, resolveSongUri, searchTracks, spotifyLogin, spotifyPlayer, type TrackHit } from '../lib/spotify';
import { useMusic } from '../lib/music';
import { SONG_CATEGORIES } from '../../shared/music';

const TABS = [['spil', '👥 Hold & spil'], ['musik', '🎵 Musik'], ['buzzer', '🔴 Buzzer'], ['lyd', '🔊 Lyd']] as const;

export default function Settings() {
  const [tab, setTab] = useState(new URLSearchParams(location.search).get('tab') || 'spil');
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

  if (!s) return <div className="page"><p>Indlæser…</p></div>;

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
      {tab === 'spil' && (
        <>
          <GameSettings s={s} save={save} />
          <PhoneSettings s={s} save={save} />
        </>
      )}
      {tab === 'musik' && <MusicSettings s={s} save={save} />}
      {tab === 'buzzer' && <BuzzerHelp />}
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
  const setCat = (id: CategoryId, k: 'points' | 'count' | 'seconds' | 'mode', v: number | string) =>
    save({ categories: { ...s.categories, [id]: { ...s.categories[id], [k]: v } } });
  const nums = (v: number[]) => v.join(', ');
  const parseNums = (t: string) => t.split(',').map((x) => +x.trim()).filter((x) => !isNaN(x));

  return (
    <>
      <section className="panel">
        <h3>Show og hold</h3>
        <div className="form-grid">
          <label>Showets titel<input defaultValue={s.showTitle} onBlur={(e) => save({ showTitle: e.target.value || 'QUIZ MASTERS' })} /></label>
          <label>Tema
            <select value={s.theme} onChange={(e) => save({ theme: e.target.value as S['theme'] })}>
              <option value="jul">Jul (sne og lys)</option>
              <option value="neutral">Neutral (til andre arrangementer)</option>
            </select>
          </label>
          {ALL_TEAM_IDS.map((t) => (
            <label key={t}>Standardnavn – hold {TEAM_COLOR_NAME[t].toLowerCase()}
              <input defaultValue={s.defaultTeamNames[t]} onBlur={(e) => save({ defaultTeamNames: { ...s.defaultTeamNames, [t]: e.target.value } })} />
            </label>
          ))}
          <label>Standard sværhedsgrad
            <select value={s.difficulty} onChange={(e) => save({ difficulty: e.target.value as S['difficulty'] })}>
              <option value="mixed">Blandet</option><option value="easy">Let</option><option value="medium">Middel</option><option value="hard">Svær</option>
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={s.playOnReveal ?? true} onChange={(e) => save({ playOnReveal: e.target.checked })} /> Afspil sangen / klippet, når svaret afsløres</label>
          <label className="check"><input type="checkbox" checked={s.autoShowQuestion} onChange={(e) => save({ autoShowQuestion: e.target.checked })} /> Vis spørgsmål på TV med det samme (ellers læser quizmaster op og trykker "Vis spørgsmål")</label>
          <label className="check"><input type="checkbox" checked={s.soloEnabled !== false} onChange={(e) => save({ soloEnabled: e.target.checked })} /> SOLO-spørgsmål i Reaktionskampen</label>
          <label>Brætspil: felter på brættet<input type="number" min={10} max={100} defaultValue={s.boardSize ?? 40} onBlur={(e) => save({ boardSize: Math.max(10, +e.target.value) })} /></label>
          <label>Brætspil: skridt pr. point<input type="number" min={1} max={10} defaultValue={s.boardStepsPerPoint ?? 3} onBlur={(e) => save({ boardStepsPerPoint: Math.max(1, +e.target.value) })} /></label>
          <label>Reaktionskamp: chance for SOLO-spørgsmål (%)<input type="number" min={0} max={100} defaultValue={Math.round((s.soloChance ?? 0.35) * 100)} onBlur={(e) => save({ soloChance: Math.max(0, Math.min(100, +e.target.value)) / 100 })} /></label>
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
        <h3>Kategorier – rækkefølge (fuldt spil), svarform, antal, point og tid</h3>
        <p className="muted small">Antal spørgsmål gælder for 2 hold – med flere hold skaleres antallet automatisk op.</p>
        <table className="qtable">
          <thead><tr><th>#</th><th>Kategori</th><th>Svarform</th><th>Antal spørgsmål</th><th>Point</th><th>Sek. pr. spørgsmål</th><th /></tr></thead>
          <tbody>
            {[...order, ...CATEGORIES.map((c) => c.id).filter((id) => !order.includes(id))].map((id) => {
              const c = CATEGORIES.find((x) => x.id === id)!;
              const i = order.indexOf(id);
              const cs = s.categories[id];
              return (
                <tr key={id} className={i < 0 ? 'muted' : ''}>
                  <td>{i >= 0 ? i + 1 : '–'}</td>
                  <td>{c.icon} {c.name}</td>
                  <td>
                    <select value={cs.mode} onChange={(e) => setCat(id, 'mode', e.target.value)}>
                      {(Object.keys(MODE_INFO) as AnswerMode[]).map((m) => <option key={m} value={m}>{MODE_INFO[m].icon} {MODE_INFO[m].short}</option>)}
                    </select>
                  </td>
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
  const [filt, setFilt] = useState({ text: '', cat: '', quiz: 'alle', noChorus: false });
  const shown = songs.filter((x) => {
    const t = filt.text.trim().toLowerCase();
    if (t && !(x.title + ' ' + x.artist).toLowerCase().includes(t)) return false;
    const c = SONG_CATEGORIES.find((k) => k.id === filt.cat);
    if (c && !c.match(x)) return false;
    if (filt.quiz === 'ja' && !x.inMusicQuiz) return false;
    if (filt.quiz === 'nej' && x.inMusicQuiz) return false;
    if (filt.noChorus && x.chorusMs) return false;
    return true;
  });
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
          <button className="btn sm" onClick={async () => { await api('/api/songs-all', 'PUT', { inMusicQuiz: true }); load(); }}>☑ Vælg alle til musikquizzen</button>
          <button className="btn sm ghost" onClick={async () => { if (confirm('Fravælg alle sange i musikquizzen?')) { await api('/api/songs-all', 'PUT', { inMusicQuiz: false }); load(); } }}>☐ Fravælg alle</button>
          {status.connected && <button className="btn sm" onClick={matchAll} disabled={!!busy}>Find alle på Spotify</button>}
          {busy && <span className="muted">{busy}</span>}
          {music.status.playing && <button className="btn sm" onClick={music.stop}>■ Stop afspilning</button>}
          {music.status.error && <span className="error">{music.status.error}</span>}
        </div>
        <div className="row wrap song-filter">
          <input className="search" placeholder="Søg titel eller kunstner…" value={filt.text} onChange={(e) => setFilt({ ...filt, text: e.target.value })} />
          <select value={filt.cat} onChange={(e) => setFilt({ ...filt, cat: e.target.value })}>
            <option value="">Alle kategorier</option>
            {SONG_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <select value={filt.quiz} onChange={(e) => setFilt({ ...filt, quiz: e.target.value })}>
            <option value="alle">Med og uden musikquiz</option>
            <option value="ja">Kun i musikquizzen</option>
            <option value="nej">Kun uden for musikquizzen</option>
          </select>
          <label className="check"><input type="checkbox" checked={filt.noChorus} onChange={(e) => setFilt({ ...filt, noChorus: e.target.checked })} /> Mangler omkvæd</label>
          <small className="muted">Viser {shown.length} af {songs.length}</small>
          <button className="btn sm ghost" onClick={() => setFilt({ text: '', cat: '', quiz: 'alle', noChorus: false })}>Nulstil</button>
        </div>
        <table className="qtable songs-table">
          <thead><tr><th>Quiz</th><th>Titel</th><th>Kunstner</th><th>År</th><th>Tags</th><th>Kategorier</th><th>Spotify</th><th>Lokal fil</th><th>Start (sek)</th><th>Omkvæd (sek)</th><th /></tr></thead>
          <tbody>
            {shown.map((song) => (
              <tr key={song.id}>
                <td><input type="checkbox" checked={song.inMusicQuiz} onChange={(e) => updateSong({ ...song, inMusicQuiz: e.target.checked })} title="Med i musikquizzen" /></td>
                <td><input defaultValue={song.title} onBlur={(e) => e.target.value !== song.title && updateSong({ ...song, title: e.target.value })} /></td>
                <td><input defaultValue={song.artist} onBlur={(e) => e.target.value !== song.artist && updateSong({ ...song, artist: e.target.value })} /></td>
                <td><input type="number" style={{ width: 70 }} defaultValue={song.year} onBlur={(e) => updateSong({ ...song, year: +e.target.value })} /></td>
                <td><input style={{ width: 90 }} placeholder="jul, dansk" defaultValue={(song.tags ?? []).join(', ')} onBlur={(e) => updateSong({ ...song, tags: e.target.value.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean) })} /></td>
                <td>
                  <details className="cat-dd">
                    <summary>{song.categories?.length ? `${song.categories.length} valgt` : 'Vælg kategorier'}</summary>
                    <div className="cat-list">
                      {SONG_CATEGORIES.map((c) => {
                        const on = !!song.categories?.includes(c.id);
                        const auto = c.match({ ...song, categories: [] });
                        return (
                          <label key={c.id} className={`cat-item ${on || auto ? 'on' : ''} ${auto ? 'auto' : ''}`} title={auto ? 'Passer automatisk ud fra tags/år – kan ikke fjernes' : c.name}>
                            <input
                              type="checkbox"
                              checked={on || auto}
                              disabled={auto}
                              onChange={() => updateSong({ ...song, categories: on ? (song.categories ?? []).filter((x) => x !== c.id) : [...(song.categories ?? []), c.id] })}
                            />
                            <span>{c.icon} {c.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </details>
                </td>
                <td><input placeholder="spotify:track:…" defaultValue={song.spotifyUri ?? ''} onBlur={(e) => updateSong({ ...song, spotifyUri: e.target.value.trim() || undefined })} /></td>
                <td>
                  <select value={song.localFile ?? ''} onChange={(e) => updateSong({ ...song, localFile: e.target.value || undefined })}>
                    <option value="">–</option>
                    {files.map((f) => <option key={f}>{f}</option>)}
                  </select>
                </td>
                <td><input type="number" style={{ width: 60 }} defaultValue={(song.startMs ?? 0) / 1000} onBlur={(e) => updateSong({ ...song, startMs: Math.round(+e.target.value * 1000) })} /></td>
                <td><input type="number" style={{ width: 60 }} defaultValue={(song.chorusMs ?? 0) / 1000} title="Hvor omkvædet starter – afsløring af svaret spiller herfra" onBlur={(e) => updateSong({ ...song, chorusMs: Math.round(+e.target.value * 1000) })} /></td>
                <td className="nowrap">
                  <button className="btn sm" title="Test 5 sekunders klip" onClick={() => music.play(song, 5)}>▶ 5s</button>
                  <button className="btn sm" title="Afspil 10 sekunder fra omkvædet" disabled={!song.chorusMs} onClick={() => music.play(song, 10, song.chorusMs)}>▶ Omkvæd</button>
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

/** Wi-Fi og adresse til QR-koden, som deltagerne scanner på TV'et */
function PhoneSettings({ s, save }: P) {
  return (
    <section className="panel">
      <h3>📱 Telefoner og Wi-Fi</h3>
      <p className="muted small">
        Gæster scanner QR-koden på TV'et og deltager fra deres telefon. Udfyld Wi-Fi, så telefonerne også kan forbinde til netværket direkte fra QR-koden.
        Telefonerne skal være på samme Wi-Fi som computeren.
      </p>
      <div className="row wrap">
        <label>Wi-Fi navn<input defaultValue={s.wifiSsid} onBlur={(e) => save({ wifiSsid: e.target.value.trim() })} /></label>
        <label>Wi-Fi kodeord<input defaultValue={s.wifiPassword} onBlur={(e) => save({ wifiPassword: e.target.value })} /></label>
        <label>Adresse (valgfri)<input placeholder="fx 192.168.1.20" defaultValue={s.joinHost} onBlur={(e) => save({ joinHost: e.target.value.trim() })} /></label>
      </div>
    </section>
  );
}

function BuzzerHelp() {
  return (
    <section className="panel">
      <h3>Sådan bruges buzzeren</h3>
      <p>Buzzeren er en almindelig batteridrevet buzzer uden forbindelse til computeren. Derfor registrerer quizmaster selv, hvem der trykkede først:</p>
      <ol>
        <li>Se og hør, hvilket hold (eller hvilken person) der trykker først.</li>
        <li>Tryk på <b>HOLD RØD BUZZER</b> eller <b>HOLD BLÅ BUZZER</b> i quizmaster-panelet. Buzzeren låses, og TV'et viser en stor animation.</li>
        <li>Svarer holdet forkert, tryk <b>"Forkert – giv det andet hold chancen"</b>. Holdet, der svarede forkert, bliver låst ude.</li>
        <li>Tryk <b>Nulstil buzzer</b> før næste spørgsmål. Det sker også automatisk, når der skiftes spørgsmål.</li>
      </ol>
      <p><b>Individuelle drillerunder:</b> Slå "Individuel buzzer-mode" til (sker automatisk ved udfordringer). Klik på navnet på personen, der trykkede, eller skriv navnet. TV'et viser, at kun den person må svare. Spillernavne tilføjes, når spillet oprettes.</p>
      <p className="muted small">Tastaturgenveje i quizmaster-vinduet: R = Hold Rød · B = Hold Blå · ESC = nulstil buzzer · SPACE = start/pause nedtælling · V = vis/skjul spørgsmål på TV · F = fuld skærm (i TV-vinduet)</p>
    </section>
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
