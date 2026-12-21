import { useEffect } from 'react';
import { useGame } from '../lib/socket';
import { navigate, Snow } from '../components/common';
import { openTV } from './Quizmaster';

export default function Menu() {
  const { view, connected } = useGame('qm');
  useEffect(() => {
    document.title = 'JULESHOW – Menu';
  }, []);
  const st = view?.state;
  const canResume = !!st?.gameId;
  const s = view?.settings;

  const scores = st?.teamIds?.map((t) => `${st.teams[t].name} ${st.teams[t].score}`).join(' · ') ?? '';
  const items: [string, string, string, () => void][] = [
    ['🎄', 'Start fuldt spil', 'Alle 10 runder i fast rækkefølge – ca. 30–45 min.', () => navigate('/setup?mode=full')],
    ['🎯', 'Vælg enkelte runder', 'Fri spiltilstand: vælg kategorier, rækkefølge og antal.', () => navigate('/setup?mode=free')],
    ['🎲', 'Brætspil-mode', 'Hver point giver skridt på brættet – chance- og uheldskort undervejs.', () => navigate('/setup?mode=free&board=1')],
    ['🎧', 'Musik-quiz-spil', 'Et helt spil kun med musikquiz – gæt sangen i flere runder: alle sange, dansk, MGP og årtier.', () => navigate('/setup?mode=full&preset=musik')],
    ['🎯', 'Jeopardy', 'Én samlet tavle med musik, Året der Gak og film. Du vælger kolonnerne – 5 felter pr. kategori.', () => navigate('/setup?mode=free&round=jeopardy')],
    ['⏯', 'Fortsæt tidligere spil', canResume ? scores : 'Intet gemt spil', () => canResume && navigate('/qm')],
    ['🎞️', 'Klip-valg', 'Vælg start og slut for filmklip – YouTube eller uploadet fil, maks. 5 sekunder.', () => navigate('/klip')],
    ['💾', 'Eksportér alt', 'Download spørgsmål, sange og indstillinger som én fil – til udgivelse.', () => navigate('/eksport')],
    ['🔴', 'Buzz-quiz', 'Musik og multiple choice – første buzz svarer, og musikken stopper af sig selv.', () => navigate('/setup?mode=free&preset=buzz')],
    ['📚', 'Gennemse spørgsmål', 'Se alle spørgsmål og svar – filtrér på kategori eller søg.', () => navigate('/spoergsmaal')],
    ['📝', 'Spørgsmålseditor', 'Opret, redigér, importér og eksportér spørgsmål.', () => navigate('/editor')],
    ['🎵', 'Musikindstillinger', 'Spotify-login, sangliste og lokale lydfiler.', () => navigate('/settings?tab=musik')],
    ['🔴', 'Buzzer', 'Sådan registrerer quizmaster buzzertryk og genveje.', () => navigate('/settings?tab=buzzer')],
    ['🔊', 'Lydindstillinger', 'Lydeffekter, lydstyrke og hvor lyden afspilles.', () => navigate('/settings?tab=lyd')],
    ['👥', 'Hold- og spilindstillinger', 'Holdnavne, point, tid, sværhedsgrad og rækkefølge.', () => navigate('/settings?tab=spil')],
  ];

  return (
    <div className={`menu theme-${s?.theme ?? 'jul'}`}>
      {s?.theme !== 'neutral' && <Snow count={50} />}
      <div className="menu-inner">
        <h1 className="logo big">{s?.showTitle ?? 'JULESHOW'}</h1>
        <p className="tagline">Det interaktive gameshow · Quizmaster-kontrol</p>
        <div className="menu-status">
          <span className={`dot ${connected ? 'ok' : 'bad'}`}>{connected ? 'Server kører' : 'Server ikke fundet – kør "npm start"'}</span>
          <button className="btn sm" onClick={openTV}>📺 Åbn TV-visning</button>
        </div>
        <div className="menu-grid">
          {items.map(([icon, title, desc, fn]) => (
            <button key={title} className={`menu-item ${title.startsWith('Fortsæt') && !canResume ? 'disabled' : ''}`} onClick={fn}>
              <span className="menu-icon">{icon}</span>
              <b>{title}</b>
              <small>{desc}</small>
            </button>
          ))}
        </div>
        <p className="muted small">Tip: Åbn TV-visningen, træk vinduet over på fjernsynet og tryk F for fuld skærm.</p>
      </div>
    </div>
  );
}
