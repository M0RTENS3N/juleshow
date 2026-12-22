import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import Menu from './views/Menu';
import Setup from './views/Setup';
import Quizmaster from './views/Quizmaster';
import TV from './views/TV';
import Jeopardy from './views/Jeopardy';
import Editor from './views/Editor';
import Browse from './views/Browse';
import ClipPicker from './views/ClipPicker';
import Export from './views/Export';
import Settings from './views/Settings';
import Phone from './views/Phone';
import { finishLogin } from './lib/spotify';
import { navigate } from './components/common';

let callbackStarted = false;

function Callback() {
  const [msg, setMsg] = useState('Logger ind på Spotify…');
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const code = p.get('code');
    if (!code) return setMsg(`Spotify-login afbrudt: ${p.get('error') ?? 'ukendt fejl'}`);
    if (callbackStarted) return;
    callbackStarted = true;
    finishLogin(code)
      .then(() => navigate('/settings?tab=musik'))
      .catch((e) => setMsg('Login fejlede: ' + e.message));
  }, []);
  return <div className="page"><p>{msg}</p><button className="btn" onClick={() => navigate('/settings?tab=musik')}>Tilbage</button></div>;
}

function App() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  switch (path) {
    case '/tv': return <TV />;
    case '/jeopardy': return <Jeopardy />;
    case '/qm': return <Quizmaster />;
    case '/setup': return <Setup key={location.search} />;
    case '/editor': return <Editor />;
    case '/spoergsmaal': return <Browse />;
    case '/klip': return <ClipPicker />;
    case '/eksport': return <Export />;
    case '/settings': return <Settings />;
    case '/p': return <Phone />;
    case '/callback': return <Callback />;
    default: return <Menu />;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
