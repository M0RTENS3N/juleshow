import { useEffect, useRef, useState } from 'react';

/** Et filmklip må højst være så mange sekunder */
/** Standardlængden for et nyt klip: lang nok til at klippet ikke stopper af sig selv (man kan altid sætte slut selv) */
export const CLIP_MAX = 600;

const round = (n: number) => Math.round(n * 10) / 10;

/** Holder start og slut inden for videoen */
export function clamp(s: number, e: number, dur: number) {
  let ns = Math.max(0, Math.min(s, dur > 0 ? dur - 0.1 : s));
  let ne = Math.max(ns + 0.1, dur > 0 ? Math.min(e, dur) : e);
  return { s: round(ns), e: round(ne) };
}

/** Vælg start og slut på et filmklip ved at se videoen. Klippet afspilles kun mellem start og slut. */
export function ClipTrimmer({ src, start, end, onChange }: { src: string; start?: number; end?: number; onChange: (start: number, end: number) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [dur, setDur] = useState(0);
  const [now, setNow] = useState(0);
  const s = start ?? 0;
  const e = end ?? Math.min(dur || CLIP_MAX, s + CLIP_MAX);

  // Et klip skal altid have en slut, så det ikke løber længere end CLIP_MAX
  useEffect(() => {
    if (dur > 0 && end === undefined) {
      const c = clamp(s, s + CLIP_MAX, dur);
      onChange(c.s, c.e);
    }
  }, [dur]);

  const apply = (ns: number, ne: number) => {
    const c = clamp(ns, ne, dur);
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
    const v = ref.current;
    if (!v) return;
    v.currentTime = s;
    void v.play();
  };
  const onTime = () => {
    const v = ref.current;
    if (!v) return;
    setNow(v.currentTime);
    if (!v.paused && v.currentTime >= e) v.pause();
  };

  return (
    <div className="clip-trimmer">
      <video
        ref={ref}
        src={src}
        controls
        muted
        className="preview-img"
        onLoadedMetadata={(ev) => setDur(ev.currentTarget.duration)}
        onTimeUpdate={onTime}
      />
      <input
        type="range"
        min={0}
        max={dur || 0}
        step={0.1}
        value={now}
        onChange={(ev) => {
          const v = ref.current;
          if (v) v.currentTime = +ev.target.value;
          setNow(+ev.target.value);
        }}
        disabled={!dur}
      />
      <div className="row wrap">
        <button className="btn sm" onClick={setStartNow} disabled={!dur}>⏮ Sæt start her ({round(now)} s)</button>
        <button className="btn sm" onClick={setEndNow} disabled={!dur}>⏭ Sæt slut her</button>
        <button className="btn sm gold" onClick={play} disabled={!dur}>▶ Afspil klip</button>
      </div>
      <p className="muted small">
        Klip: {round(s)} s → {round(e)} s ({round(Math.max(0, e - s))} s).
      </p>
    </div>
  );
}
