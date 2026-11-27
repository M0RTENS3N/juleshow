// Bygger release/Juleshow.exe som en Node.js Single Executable Application (SEA):
// server + frontend + Node.js i én fil. Kør: npm run build:exe
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'build');
const release = path.join(root, 'release');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(release, { recursive: true });

const run = (cmd, args) => {
  // npx er en .cmd-fil på Windows og skal køres via shell; stier citeres pga. mellemrum
  const shell = cmd === 'npx' && process.platform === 'win32';
  execFileSync(cmd, shell ? args.map((a) => (a.includes(' ') ? `"${a}"` : a)) : args, { cwd: root, stdio: 'inherit', shell });
};

console.log('1/4 Bygger frontend…');
run('npx', ['vite', 'build']);

console.log('2/4 Samler serveren i én fil…');
await build({
  entryPoints: [path.join(root, 'server/index.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  outfile: path.join(out, 'server.cjs'),
  external: ['bufferutil', 'utf-8-validate'],
  logLevel: 'warning',
  logOverride: { 'empty-import-meta': 'silent' },
});

console.log('3/4 Pakker frontend som indbyggede filer…');
const assets = {};
const walk = (dir) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name);
    if (f.isDirectory()) walk(full);
    else assets[path.relative(root, full).replaceAll('\\', '/')] = full;
  }
};
walk(path.join(root, 'dist'));
const config = {
  main: path.join(out, 'server.cjs'),
  output: path.join(out, 'sea-prep.blob'),
  disableExperimentalSEAWarning: true,
  useCodeCache: false,
  useSnapshot: false,
  assets,
};
fs.writeFileSync(path.join(out, 'sea-config.json'), JSON.stringify(config, null, 2));
run(process.execPath, ['--experimental-sea-config', path.join(out, 'sea-config.json')]);

console.log('4/4 Laver Juleshow.exe…');
const exe = path.join(release, process.platform === 'win32' ? 'Juleshow.exe' : 'juleshow');
fs.copyFileSync(process.execPath, exe);
run('npx', [
  'postject', exe, 'NODE_SEA_BLOB', path.join(out, 'sea-prep.blob'),
  '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2',
  ...(process.platform === 'darwin' ? ['--macho-segment-name', 'NODE_SEA'] : []),
]);
fs.mkdirSync(path.join(release, 'music'), { recursive: true });
fs.writeFileSync(path.join(release, 'music', 'LÆS MIG.txt'), 'Læg lokale lydfiler (mp3/ogg/wav) her. De kan vælges i sanglisten under Indstillinger > Musik.\r\n');
fs.writeFileSync(path.join(release, '.env.example'), fs.readFileSync(path.join(root, '.env.example')));
console.log(`\n✔ Færdig: ${exe} (${(fs.statSync(exe).size / 1e6).toFixed(0)} MB)`);
