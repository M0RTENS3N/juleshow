import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { Server } from 'socket.io';
import { Store } from './db';
import { GameEngine } from './game';
import { loadSettings, saveSettings } from './settings';
import { SpotifyAuth } from './spotify';
import type { Question, Song } from '../shared/types';

// Data, musik og uploads ligger i projektmappen
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadDotEnv(path.join(root, '.env'));

const PORT = Number(process.env.PORT || 3000);
/** Data (spørgsmål, sange, indstillinger, klip) ligger udenfor programmappen, så de ikke forsvinder ved en ny version */
function defaultDataDir() {
  const home = os.homedir();
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'QUIZ MASTERS');
  if (process.platform === 'darwin') return path.join(home, 'Library', 'Application Support', 'QUIZ MASTERS');
  return path.join(home, '.quiz-masters');
}
const DATA_DIR = process.env.QM_DATA_DIR ? path.resolve(root, process.env.QM_DATA_DIR) : defaultDataDir();
const DB_PATH = process.env.DB_PATH ? path.resolve(root, process.env.DB_PATH) : path.join(DATA_DIR, 'juleshow.db');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const MUSIC_DIR = path.join(root, 'music');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(MUSIC_DIR, { recursive: true });

// Gammel data fra "data"-mappen i programmappen kopieres over første gang. Den gamle slettes ikke.
{
  const oldDb = path.join(root, 'data', 'juleshow.db');
  if (!fs.existsSync(DB_PATH) && fs.existsSync(oldDb)) {
    for (const suffix of ['', '-wal', '-shm']) {
      if (fs.existsSync(oldDb + suffix)) fs.copyFileSync(oldDb + suffix, DB_PATH + suffix);
    }
    console.log('  Gammel data er kopieret til datamappen.');
  }
  const oldUploads = path.join(root, 'uploads');
  if (fs.existsSync(oldUploads) && fs.readdirSync(UPLOAD_DIR).length === 0) {
    fs.cpSync(oldUploads, UPLOAD_DIR, { recursive: true });
  }
}

const store = new Store(DB_PATH);
const spotify = new SpotifyAuth(store);
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });

const broadcast = () => {
  io.to('qm').emit('view', game.view('qm'));
  io.to('tv').emit('view', game.view('tv'));
  io.to('phone').emit('view', game.view('tv'));
};
// Hver serverstart begynder med et nyt spil – et gammelt spil bliver ikke genoptaget af sig selv
store.setKV("game", null);
const game = new GameEngine(store, broadcast);

const presence = () => {
  const count = (room: string) => io.sockets.adapter.rooms.get(room)?.size ?? 0;
  io.emit('presence', { qm: count('qm'), tv: count('tv'), phone: count('phone') });
};

io.on('connection', (socket) => {
  const requested = socket.handshake.query.role;
  const role = requested === 'tv' ? 'tv' : requested === 'phone' ? 'phone' : 'qm';
  socket.join(role);
  // Telefoner får TV-visningen: den kender ikke facit før afsløring
  socket.emit('view', game.view(role === 'phone' ? 'tv' : role));
  presence();
  socket.on('action', (msg: { type: string; payload?: any }, ack?: (ok: boolean) => void) => {
    // TV-vinduet er kun en visning – al styring sker fra quizmaster
    if (role === 'tv') return ack?.(false);
    // Telefoner må kun deltage (phone:*) – ingen styring af spillet
    if (role === 'phone' && !String(msg?.type ?? '').startsWith('phone:')) return ack?.(false);
    let ok = false;
    try {
      ok = game.dispatch(msg.type, msg.payload ?? {});
    } catch (e) {
      console.error('Fejl i handling', msg?.type, e);
    }
    ack?.(ok);
  });
  socket.on('disconnect', presence);
});

app.use(express.json({ limit: '20mb' }));

// ---------- Spørgsmål ----------
app.get('/api/questions', (req, res) => res.json(store.listQuestions(req.query.category as string | undefined)));
app.get('/api/questions/export', (_req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="juleshow-spoergsmaal.json"');
  res.json({ questions: store.listQuestions(), songs: store.listSongs() });
});
app.post('/api/questions/import', (req, res) => {
  const body = req.body;
  const questions: Question[] = Array.isArray(body) ? body : body.questions ?? [];
  const songs: Song[] = Array.isArray(body?.songs) ? body.songs : [];
  const valid = questions.filter((q) => q && q.id && q.category && q.type && q.question !== undefined);
  store.importQuestions(valid);
  songs.filter((s) => s?.id && s.title).forEach((s) => store.upsertSong(s));
  broadcast();
  res.json({ imported: valid.length, songs: songs.length, skipped: questions.length - valid.length });
});
app.post('/api/questions/restore-defaults', (_req, res) => res.json({ added: store.restoreDefaults() }));
app.post('/api/questions', (req, res) => {
  const q = req.body as Question;
  if (!q.category || !q.type) return res.status(400).json({ error: 'Kategori og type er påkrævet' });
  if (!q.id) q.id = `${q.category}-u${Date.now().toString(36)}`;
  res.json(store.upsertQuestion(q));
  broadcast();
});
app.put('/api/questions/:id', (req, res) => {
  res.json(store.upsertQuestion({ ...req.body, id: req.params.id }));
  broadcast();
});
app.delete('/api/questions/:id', (req, res) => {
  store.deleteQuestion(req.params.id);
  res.json({ ok: true });
});

// ---------- Sange ----------
app.get('/api/songs', (_req, res) => res.json(store.listSongs()));
app.post('/api/songs', (req, res) => {
  const s = req.body as Song;
  if (!s.title) return res.status(400).json({ error: 'Titel mangler' });
  if (!s.id) s.id = 's' + Date.now().toString(36);
  res.json(store.upsertSong({ startMs: 0, ...s, inMusicQuiz: s.inMusicQuiz ?? true }));
  broadcast();
});
app.put('/api/songs-all', (req, res) => {
  // Vælg/fravælg alle sange til musikquizzen på én gang
  const on = !!req.body.inMusicQuiz;
  for (const s of store.listSongs()) if (s.inMusicQuiz !== on) store.upsertSong({ ...s, inMusicQuiz: on });
  broadcast();
  res.json({ ok: true });
});
app.put('/api/songs/:id', (req, res) => {
  res.json(store.upsertSong({ ...req.body, id: req.params.id }));
  broadcast();
});
app.delete('/api/songs/:id', (req, res) => {
  store.deleteSong(req.params.id);
  res.json({ ok: true });
});
app.get('/api/music-files', (_req, res) => {
  res.json(fs.readdirSync(MUSIC_DIR).filter((f) => /\.(mp3|ogg|wav|m4a|flac)$/i.test(f)));
});

// ---------- Indstillinger ----------
app.get('/api/settings', (_req, res) => res.json(loadSettings(store)));
app.put('/api/settings', (req, res) => {
  const s = saveSettings(store, req.body);
  broadcast();
  res.json(s);
});
app.get('/api/state', (_req, res) => res.json(game.view('qm')));
app.get('/api/version', (_req, res) => res.json({ version: APP_VERSION }));
app.get('/api/jeo-options', (req, res) => res.json(game.jeoOptions(String(req.query.key ?? ''))));
app.get('/api/quizzes', (_req, res) => res.json(store.getKV('savedQuizzes') ?? []));
app.post('/api/quizzes/import', (req, res) => {
  const b = req.body;
  if (!b || typeof b.name !== 'string' || !Array.isArray(b.keys) || !Array.isArray(b.cells)) return res.status(400).json({ error: 'Ugyldig quiz-fil' });
  // Felter med spørgsmål eller sange, der ikke findes i denne database, tømmes
  const cells = (b.cells as unknown[][]).map((col) => (Array.isArray(col) ? col : []).map((c: any) => ({
    questionId: c?.questionId && store.getQuestion(String(c.questionId)) ? String(c.questionId) : null,
    songId: c?.songId && store.getSong(String(c.songId)) ? String(c.songId) : null,
  })));
  const teams = Array.isArray(b.teams) && b.teams.length >= 2 && b.teams.length <= 6
    ? b.teams.map((t: any) => ({ name: String(t?.name ?? '').trim().slice(0, 40) || 'Hold', players: (Array.isArray(t?.players) ? t.players : []).map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 20) }))
    : undefined;
  const quiz = { id: 'q' + Date.now().toString(36), name: String(b.name).trim().slice(0, 60) || 'Importeret quiz', savedAt: Date.now(), keys: b.keys.map(String), cells, teams };
  const saved = (store.getKV('savedQuizzes') as unknown[]) ?? [];
  store.setKV('savedQuizzes', [...saved, quiz]);
  res.json(quiz);
});
app.get('/api/categories/stats', (_req, res) => {
  const stats: Record<string, number> = {};
  for (const q of store.listQuestions()) stats[q.category] = (stats[q.category] ?? 0) + 1;
  stats.musik = (stats.musik ?? 0) + store.listSongs().filter((s) => s.inMusicQuiz).length;
  res.json(stats);
});

// ---------- Upload af billeder/lyd ----------
app.post('/api/upload', express.raw({ type: '*/*', limit: '50mb' }), (req, res) => {
  const original = String(req.headers['x-filename'] || 'fil');
  const ext = path.extname(original).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.bin';
  const name = `${Date.now().toString(36)}-${path.basename(original, path.extname(original)).replace(/[^a-z0-9_-]/gi, '_').slice(0, 40)}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), req.body);
  res.json({ url: `/uploads/${name}` });
});

// ---------- Spotify ----------
app.get('/api/spotify/status', (_req, res) => res.json(spotify.status()));
app.post('/api/spotify/token', async (req, res) => {
  try {
    await spotify.exchange(req.body.code, req.body.verifier, req.body.redirectUri);
    res.json(spotify.status());
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});
app.get('/api/spotify/access-token', async (_req, res) => {
  try {
    res.json({ token: await spotify.accessToken() });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});
app.post('/api/spotify/logout', (_req, res) => {
  spotify.logout();
  res.json({ ok: true });
});

// ---------- Telefoner (QR-kode) ----------
/** Den adresse, telefoner på samme Wi-Fi kan nå serveren på */
function lanIp(): string {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((n): n is os.NetworkInterfaceInfo => !!n && n.family === 'IPv4' && !n.internal)
    .map((n) => n.address);
  return ips.find((a) => a.startsWith('192.168.')) ?? ips.find((a) => a.startsWith('10.')) ?? ips[0] ?? '127.0.0.1';
}
app.get('/api/join', (_req, res) => {
  const s = loadSettings(store);
  const host = s.joinHost.trim() || lanIp();
  res.json({ url: `http://${host}:${PORT}/p`, wifi: s.wifiSsid ? { ssid: s.wifiSsid, password: s.wifiPassword } : null });
});

app.use('/uploads', express.static(UPLOAD_DIR));
app.use('/music', express.static(MUSIC_DIR));

// ---------- Produktionsbuild ----------
const dist = path.join(root, 'dist');
const prod = process.env.NODE_ENV === 'production';
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|socket\.io|uploads|music|sounds).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const APP_URL = `http://127.0.0.1:${PORT}`;

const APP_VERSION = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version as string;
const RELEASES_API = 'https://api.github.com/repos/M0RTENS3N/quiz-masters/releases/latest';

/** Tjekker GitHub for en nyere udgivelse. Stille, hvis der ikke er forbindelse eller repoet er privat. */
async function checkForUpdate() {
  try {
    const res = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'quiz-masters' }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return;
    const data = (await res.json()) as { tag_name?: string };
    const tag = String(data.tag_name ?? '');
    const latest = tag.replace(/^quiz-masters-/, '');
    const nums = (v: string) => v.split('.').map((x) => parseInt(x, 10) || 0);
    const a = nums(latest);
    const b = nums(APP_VERSION);
    const cmp = [0, 1, 2].map((i) => (a[i] ?? 0) - (b[i] ?? 0)).find((d) => d !== 0) ?? 0;
    const newer = cmp > 0;
    if (newer) console.log(`\n  ⬆  Ny version ${latest} er udgivet (du har ${APP_VERSION}).\n     Hent den på https://github.com/M0RTENS3N/quiz-masters/releases`);
  } catch {
    // Ingen forbindelse – det er ikke en fejl
  }
}

/** Åbner adressen i standardbrowseren – Windows, macOS og Linux */
function openBrowser(url: string) {
  const [cmd, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin' ? ['open', [url]]
    : ['xdg-open', [url]];
  const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
  child.on('error', () => console.log(`   Åbn selv: ${url}`));
  child.unref();
}

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE' && prod) {
    // QUIZ MASTERS kører allerede – åbn bare browseren
    console.log('QUIZ MASTERS kører allerede. Åbner browseren…');
    if (!process.env.JULESHOW_NO_BROWSER) openBrowser(APP_URL);
    setTimeout(() => process.exit(0), 1500);
  } else throw err;
});

server.listen(PORT, () => {
  const url = prod ? APP_URL : 'http://127.0.0.1:5173';
  const line = `QUIZ MASTERS ${APP_VERSION} · kører`;
  console.log(`\n  ╭${'─'.repeat(line.length + 4)}╮\n  │  ${line}  │\n  ╰${'─'.repeat(line.length + 4)}╯`);
  console.log(`\n  Quizmaster   ${url}/`);
  console.log(`  TV           ${url}/tv`);
  checkForUpdate();
  if (prod) {
    if (!fs.existsSync(dist)) console.log('   Mangler dist-mappen – kør "npm run build" først.\n');
    console.log(`   Data gemmes i: ${DATA_DIR}`);
    console.log('   Tryk Ctrl+C for at stoppe QUIZ MASTERS.\n');
    if (!process.env.JULESHOW_NO_BROWSER) openBrowser(url);
  }
});

function loadDotEnv(file: string) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
