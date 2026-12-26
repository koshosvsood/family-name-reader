// Builds the Windows folder and the two release files:
//   Family-Name-Reader-<version>-Windows.zip   everything, for a first install
//   update.zip + update.json                   program files only, used by Settings > Updates
// Run: npm ci --ignore-scripts && node tools/build.mjs [--no-full]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { brand } from './brand.mjs';
const R = path.resolve(import.meta.dirname, '..'), D = path.join(R, 'dist'), C = process.env.BUILD_CACHE || path.join(R, '.cache'), J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')), parts = J('tools/parts.json'), pkg = J('package.json'), sha = b => crypto.createHash('sha256').update(b).digest('hex');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true }); fs.mkdirSync(C, { recursive: true });
async function part(name, url, want) { const f = path.join(C, name); if (!fs.existsSync(f) || sha(fs.readFileSync(f)) !== want) { console.log('download', name); const r = await fetch(url); if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); if (sha(b) !== want) throw new Error(`${name}: checksum does not match`); fs.writeFileSync(f, b); } return f; }
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true }); }, zip = (cwd, out, what, level) => execFileSync('zip', ['-r', '-q', '-X', `-${level}`, out, ...what], { cwd, stdio: 'inherit', maxBuffer: 1e9 });
// the program itself
const app = path.join(D, 'app'); for (const n of ['src', 'data', 'assets', 'support.json']) copy(path.join(R, n), path.join(app, n)); { const { devDependencies, ...p } = pkg; fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify(p, null, 1)); }
for (const f of fs.readFileSync(path.join(R, 'tools/node-files.txt'), 'utf8').split('\n').filter(Boolean)) copy(path.join(R, 'node_modules', f), path.join(app, 'node_modules', f));
for (const f of fs.readdirSync(path.join(R, 'models'))) copy(path.join(R, 'models', f), path.join(app, 'models', f));
const up = path.join(D, 'update.zip'); zip(app, up, ['.'], 9);
fs.writeFileSync(path.join(D, 'update.json'), JSON.stringify({ version: pkg.version, sha256: sha(fs.readFileSync(up)), shell: parts.electron.version, voices: parts.voices }, null, 1));
console.log('update.zip', (fs.statSync(up).size / 1e6).toFixed(1), 'MB');
if (!process.argv.includes('--no-full')) {
  const F = path.join(D, 'Family Name Reader'), e = await part(`electron-${parts.electron.version}.zip`, parts.electron.url, parts.electron.sha256); fs.mkdirSync(F); execFileSync('unzip', ['-q', e, '-d', F]);
  brand(path.join(F, 'electron.exe'), path.join(F, 'Family Name Reader.exe'), pkg.version, path.join(R, 'assets/icon.png')); fs.rmSync(path.join(F, 'electron.exe')); fs.renameSync(path.join(F, 'LICENSE'), path.join(F, 'LICENSE.electron.txt')); for (const f of ['version']) fs.rmSync(path.join(F, f), { force: true }); fs.rmSync(path.join(F, 'resources/default_app.asar'), { force: true }); for (const f of fs.readdirSync(path.join(F, 'locales'))) if (!/^(en-US|fr)\.pak$/.test(f)) fs.rmSync(path.join(F, 'locales', f));
  copy(app, path.join(F, 'resources/app')); for (const v of parts.voices) copy(await part(v.name, v.url, v.sha256), path.join(F, 'resources/app/models', v.name)); for (const f of ['Start here.txt', 'Licenses and credits.txt']) fs.writeFileSync(path.join(F, f), fs.readFileSync(path.join(R, f), 'utf8').replace(/\r?\n/g, '\r\n'));
  const out = path.join(D, `Family-Name-Reader-${pkg.version}-Windows.zip`); zip(D, out, ['Family Name Reader'], 6); console.log(path.basename(out), (fs.statSync(out).size / 1e6).toFixed(0), 'MB');
}
fs.rmSync(app, { recursive: true, force: true });
