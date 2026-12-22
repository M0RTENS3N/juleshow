// Opdaterer QUIZ MASTERS til nyeste udgivelse på GitHub. Kører før hver start.
// Data (data/, uploads/), egne musikfiler (music/), egne lydeffekter (public/sounds/) og .env røres ikke.
// Stille, hvis der ikke er forbindelse. Ingen ændringer, hvis checksum ikke passer.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const current = pkg.version;
const REPO = 'M0RTENS3N/quiz-masters';
const KEEP = new Set(['data', 'uploads', 'music', '.env', 'port.env', 'node_modules', 'dist', '.git']);

const nums = (v) => v.split('.').map((x) => parseInt(x, 10) || 0);
const newer = (a, b) => {
  const x = nums(a);
  const y = nums(b);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
};

async function main() {
  let rel;
  try {
    const res = await fetch('https://api.github.com/repos/' + REPO + '/releases/latest', {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'quiz-masters' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return;
    rel = await res.json();
  } catch {
    return; // ingen forbindelse
  }
  const latest = String(rel.tag_name ?? '').replace(/^quiz-masters-/, '');
  if (!latest || !newer(latest, current)) return;
  const asset = (rel.assets ?? []).find((a) => a.name === 'QUIZ-MASTERS-' + latest + '.zip');
  const expected = String(asset?.digest ?? '').replace(/^sha256:/, '');
  if (!asset || !expected) return console.log('  Ny version ' + latest + ' findes, men den kan ikke hentes automatisk.');

  console.log('\n  Opdaterer QUIZ MASTERS ' + current + ' -> ' + latest + ' ...');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qm-update-'));
  const zip = path.join(tmp, 'update.zip');
  try {
    const res = await fetch(asset.browser_download_url, { signal: AbortSignal.timeout(120000) });
    if (!res.ok) throw new Error('download');
    const buf = Buffer.from(await res.arrayBuffer());
    const sum = crypto.createHash('sha256').update(buf).digest('hex');
    if (sum !== expected) throw new Error('checksum');
    fs.writeFileSync(zip, buf);
    // Relativ sti i den midlertidige mappe, så også GNU tar og Windows' tar virker
    execFileSync('tar', ['-xf', 'update.zip'], { cwd: tmp });
    const src = path.join(tmp, 'QUIZ-MASTERS-' + latest);
    if (!fs.existsSync(path.join(src, 'package.json'))) throw new Error('layout');

    for (const name of fs.readdirSync(src)) {
      if (KEEP.has(name)) continue;
      const from = path.join(src, name);
      const to = path.join(root, name);
      if (name === 'public') {
        // egne lydeffekter ligger i public/sounds – de bevares
        for (const sub of fs.readdirSync(from)) {
          if (sub === 'sounds') continue;
          fs.rmSync(path.join(to, sub), { recursive: true, force: true });
          fs.cpSync(path.join(from, sub), path.join(to, sub), { recursive: true });
        }
        continue;
      }
      fs.rmSync(to, { recursive: true, force: true });
      fs.cpSync(from, to, { recursive: true });
    }
    // Build og installation laves igen af start-scriptet
    fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
    fs.rmSync(path.join(root, 'node_modules'), { recursive: true, force: true });
    console.log('  Opdateret til ' + latest + '. Installerer og bygger igen …');
  } catch (e) {
    console.log('  Opdateringen blev ikke gennemført (' + (e && e.message ? e.message : 'fejl') + '). Den nuværende version bruges.');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main();
