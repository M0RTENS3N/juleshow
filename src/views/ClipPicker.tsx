import { useEffect, useRef, useState } from 'react';
import type { Question } from '../../shared/types';
import { api, uploadFile } from '../lib/socket';
import { navigate } from '../components/common';
import { ClipTrimmer, CLIP_MAX, clamp } from '../components/ClipTrimmer';
import { youtubeId } from '../components/Clip';

const round = (n: number) => Math.round(n * 10) / 10;

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** Indlæser YouTube's afspiller, så vi kan læse og sætte tidspunktet */
function loadYouTube(): Promise<any> {
  return new Promise((resolve) => {
    if (window.YT?.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    if (!document.querySelector('script[src*="iframe_api"]')) {
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(s);
    }
  });
}

/** Vælg start og slut i et YouTube-klip. Afspilleren viser tiden, og klippet stopper ved slut. */
function YouTubeTrimmer({ videoId, start, end, onChange }: { videoId: string; start?: number; end?: number; onChange: (s: number, e: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const s = start ?? 0;
  const e = end ?? s + CLIP_MAX;

  useEffect(() => {
    let alive = true;
    loadYouTube().then((YT) => {
      if (!alive || !host.current) return;
      player.current = new YT.Player(host.current, { videoId, width: '100%', height: '280', playerVars: { rel: 0 }, events: { onReady: () => setLength(player.current.getDuration()) } });
    });
    const timer = setInterval(() => {
      const p = player.current;
      if (!p?.getCurrentTime) return;
      const t = p.getCurrentTime();
      setNow(t);
      if (p.getPlayerState?.() === 1 && t >= e) p.pauseVideo();
    }, 200);
    return () => {
      alive = false;
      clearInterval(timer);
      player.current?.destroy?.();
      player.current = null;
    };
  }, [videoId]);

  const apply = (ns: number, ne: number) => {
    const c = clamp(ns, ne, length);
    onChange(c.s, c.e);
  };
  const setStartNow = () => {
    const ns = round(now);
    apply(ns, e - ns < 0.5 ? ns + CLIP_MAX : e);
  };
  const setEndNow = () => {
    const ne = round(now);
    apply(ne - s < 0.5 ? ne - CLIP_MAX : s, ne);
  };
  const play = () => {
    player.current?.seekTo(s, true);
    player.current?.playVideo();
  };

  return (
    <div className="clip-trimmer">
      <div ref={host} />
      <div className="row wrap">
        <button className="btn sm" onClick={setStartNow}>⏮ Sæt start her ({round(now)} s)</button>
        <button className="btn sm" onClick={setEndNow}>⏭ Sæt slut her</button>
        <button className="btn sm gold" onClick={play}>▶ Afspil klip</button>
      </div>
      <p className="muted small">
        Klip: {round(s)} s → {round(e)} s ({round(Math.max(0, e - s))} s).
      </p>
    </div>
  );
}

/** Klip-valg: vælg start og slut for hvert filmklip i Film-jeopardy */
export default function ClipPicker() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ src: string; kind: 'youtube' | 'video' } | null>(null);
  const [link, setLink] = useState('');
  const [status, setStatus] = useState('');

  const load = () => api<Question[]>('/api/questions?category=filmjeopardy').then((list) => setQuestions(list.filter((q) => q.subtype === 'Filmklip')));
  useEffect(() => {
    load();
  }, []);

  const current = questions.find((q) => q.id === selected) ?? null;
  const media = current?.media;
  // Enten det gemte klip eller det, der er under redigering
  const src = draft?.src ?? media?.src ?? '';
  const kind = draft?.kind ?? (media?.kind === 'youtube' ? 'youtube' : 'video');
  const start = media?.start;
  const end = media?.end;

  const [answerDraft, setAnswerDraft] = useState('');
  const [pointsDraft, setPointsDraft] = useState(100);
  const [newAnswer, setNewAnswer] = useState('');
  const [newPoints, setNewPoints] = useState(100);
  const POINTS = [100, 200, 300, 400, 500];

  useEffect(() => {
    setAnswerDraft(current?.answer ?? '');
    setPointsDraft(current?.points ?? 100);
  }, [selected]);

  const saveMeta = async () => {
    if (!current) return;
    await api(`/api/questions/${current.id}`, 'PUT', { ...current, answer: answerDraft, points: pointsDraft });
    setStatus('Svar og point gemt');
    await load();
  };
  const createClip = async () => {
    if (!newAnswer.trim()) return;
    const created = await api<Question>('/api/questions', 'POST', {
      category: 'filmjeopardy', type: 'open', difficulty: 'medium', subtype: 'Filmklip',
      question: 'Hvilken film er klippet fra?', answer: newAnswer.trim(), points: newPoints,
    });
    setNewAnswer('');
    await load();
    setSelected(created.id);
    setDraft(null);
    setStatus('Nyt klip oprettet – indsæt et link eller upload en fil nedenfor');
  };

  const pick = (id: string) => {
    setSelected(id);
    setDraft(null);
    setLink('');
    setStatus('');
  };
  const useLink = () => {
    const id = youtubeId(link.trim());
    if (id) setDraft({ src: link.trim(), kind: 'youtube' });
    else setStatus('⚠ Kunne ikke finde et YouTube-video i linket.');
  };
  const useFile = async (file: File) => {
    setStatus('Uploader…');
    const url = await uploadFile(file);
    setDraft({ src: url, kind: 'video' });
    setStatus('');
  };
  // Uden slut spiller klippet til det er færdigt
  const save = async (s: number, e: number | undefined) => {
    if (!current || !src) return;
    const updated = { ...current, media: { kind: kind === 'youtube' ? 'youtube' : 'video', src, start: s, end: e } };
    await api(`/api/questions/${current.id}`, 'PUT', updated);
    setStatus(`Gemt: ${round(s)}–${e !== undefined ? round(e) : 'til slut'} s`);
    setDraft(null);
    await load();
  };

  return (
    <div className="page">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>🎞️ Klip-valg</h1>
      </header>

      <div className="row wrap">
        {questions.map((q) => (
          <button key={q.id} className={`btn sm ${selected === q.id ? 'gold' : 'ghost'}`} onClick={() => pick(q.id)}>
            {q.points} p · {q.answer} {q.media ? '✓' : ''}
          </button>
        ))}
      </div>

      <section className="panel">
        <h3>➕ Nyt klip</h3>
        <div className="row wrap">
          <input className="search" placeholder="Filmens navn (svar)" value={newAnswer} onChange={(e) => setNewAnswer(e.target.value)} />
          <select value={newPoints} onChange={(e) => setNewPoints(+e.target.value)}>
            {POINTS.map((p) => <option key={p} value={p}>{p} point</option>)}
          </select>
          <button className="btn sm gold" onClick={createClip}>Opret klip</button>
        </div>
      </section>

      {current && (
        <section className="panel">
          <div className="row wrap">
            <input className="search" value={answerDraft} onChange={(e) => setAnswerDraft(e.target.value)} />
            <select value={pointsDraft} onChange={(e) => setPointsDraft(+e.target.value)}>
              {POINTS.map((p) => <option key={p} value={p}>{p} point</option>)}
            </select>
            <button className="btn sm gold" onClick={saveMeta}>Gem svar og point</button>
            <button
              className="btn sm ghost"
              onClick={async () => {
                if (!confirm(`Slet klippet "${current.answer}"?`)) return;
                await api(`/api/questions/${current.id}`, 'DELETE');
                setSelected(null);
                load();
              }}
            >
              🗑 Slet klip
            </button>
          </div>
          <div className="row wrap">
            <input className="search" placeholder="Indsæt YouTube-link" value={link} onChange={(e) => setLink(e.target.value)} />
            <button className="btn sm" onClick={useLink}>Brug link</button>
            <label className="btn sm">Upload fil<input type="file" hidden accept="video/*" onChange={(e) => e.target.files?.[0] && useFile(e.target.files[0])} /></label>
          </div>

          {src && kind === 'youtube' && youtubeId(src) && (
            <YouTubeTrimmer
              key={src}
              videoId={youtubeId(src)!}
              start={draft ? undefined : start}
              end={draft ? undefined : end}
              onChange={(s, e) => void save(s, e)}
            />
          )}
          {src && kind === 'video' && (
            <ClipTrimmer key={src} src={src} start={draft ? undefined : start} end={draft ? undefined : end} onChange={(s, e) => void save(s, e)} />
          )}

          {src && (
            <div className="row wrap">
              <label>Start (sek.)<input key={`s${start}`} type="number" min={0} step={0.1} defaultValue={start ?? 0} onBlur={(ev) => void save(+ev.target.value, end)} /></label>
              <label>Slut (sek.)<input key={`e${end}`} type="number" min={0} step={0.1} placeholder="til slut" defaultValue={end ?? ''} onBlur={(ev) => void save(start ?? 0, ev.target.value ? +ev.target.value : undefined)} /></label>
            </div>
          )}
          {draft && src && (
            <div className="row">
              <small className="muted">Valgt, men ikke gemt endnu. Vælg start og slut, så gemmes klippet.</small>
            </div>
          )}
          {status && <p className="muted small">{status}</p>}
        </section>
      )}
    </div>
  );

}
