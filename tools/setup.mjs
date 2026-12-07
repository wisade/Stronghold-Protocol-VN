#!/usr/bin/env node
// tools/setup.mjs — chuẩn bị môi trường để khởi chạy (docs/DEPLOY.md).
//
//   node tools/setup.mjs [tùy chọn]
//
// Các bước sau sẽ tự bỏ qua nếu đã hoàn tất, nên có thể chạy lại an toàn:
//   1. Kiểm tra Node.js ≥ 22; nếu phiên bản không phù hợp sẽ có hướng dẫn tải.
//   2. Cài thư viện bằng `npm ci` (chuyển sang `npm install` nếu cần) khi node_modules thiếu.
//   3. Chuẩn bị thư viện giao diện trong public/vendor khi còn thiếu.
//   4. Kiểm tra dữ liệu trò chơi data/*.json.
//   5. Tải hình ảnh/âm thanh (khoảng 270 MB) vào public/assets khi tệp bị thiếu; hỗ trợ tải tiếp.
//      Nếu tải lỗi, trò chơi vẫn chạy bằng hình thay thế và lần sau có thể tiếp tục.
//   6. Tùy chọn: trích xuất hình bàn cờ/giao diện từ trò chơi Arknights đã cài trên máy bằng Python.
//      Chỉ hỏi một lần trên terminal; câu trả lời được lưu trong .cache/setup-state.json.
//
// Tùy chọn:
//   --check          chỉ kiểm tra, không thay đổi gì (thoát 1 nếu thiếu thành phần thiết yếu)
//   --no-assets      bỏ qua tải hình ảnh/âm thanh
//   --no-local       bỏ qua tìm và trích xuất tài nguyên từ trò chơi gốc
//   --local          trích xuất ngay, không hỏi (trích xuất lại nếu đã hoàn tất)
//   --game <dir>     thư mục AssetBundle của trò chơi gốc
//   -y, --yes        trả lời "có" cho mọi câu hỏi
//   --quiet          giảm thông báo (dùng bởi scripts/launch.mjs)
//   -h, --help
//
// Mã thoát: 0 = sẵn sàng chạy `npm start` (có thể đã bỏ qua bước tùy chọn), 1 = thiếu thành phần thiết yếu.
// Helpers are exported for tools/doctor.mjs and scripts/launch.mjs; main() only runs when executed directly.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MIN_NODE = 22;
export const IS_WIN = process.platform === 'win32';
export const IS_MAC = process.platform === 'darwin';
const NODE_URL = 'https://nodejs.org/';

/** Data files the server expects (server/data.js DATA_FILES) + the emote catalogue used by the client. */
export const DATA_FILES = ['config', 'chess', 'bonds', 'garrisons', 'items', 'bands', 'effects', 'choices',
  'enemies', 'factions', 'waves', 'stages', 'bosses', 'tokens', 'assets', 'emotes'];
/** Runtime packages that must be installed (package.json dependencies). */
export const RUNTIME_PACKAGES = ['ws', 'pixi.js', 'pixi-spine', 'preact', 'htm'];
/** Vendor files the client cannot run without (tools/vendor.mjs; three.js is optional there). */
export const VENDOR_REQUIRED = ['pixi.min.js', 'pixi-spine.js', 'preact.module.js', 'hooks.module.js', 'htm.module.js'];
export const VENDOR_OPTIONAL = ['three.core.js', 'three.module.js'];

const STATE_FILE = path.join(ROOT, '.cache', 'setup-state.json');
export const VENV_DIR = path.join(ROOT, '.venv-extract');
const EXTRACT_PY = path.join(ROOT, 'tools', 'local-extract', 'extract.py');
const EXTRACT_REQ = path.join(ROOT, 'tools', 'local-extract', 'requirements.txt');
const LOCAL_MANIFEST = path.join(ROOT, 'data', 'local-assets.json');
const LOCAL_BOARD_ATLAS = path.join(ROOT, 'public', 'assets', 'local', 'map', 'autochess', 'TX_autochessi_D.png');
const LOCAL_BOARD_TILES = path.join(ROOT, 'public', 'assets', 'local', 'map', 'autochess', 'tiles.json');

// ---------------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------------

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (color ? `\x1b[${code}m${s}\x1b[0m` : String(s));
export const c = { ok: paint('32'), warn: paint('33'), err: paint('31'), dim: paint('2'), bold: paint('1'), cyan: paint('36') };
export const mark = { ok: c.ok('✔'), warn: c.warn('!'), err: c.err('✘'), skip: c.dim('–') };

export const nodeMajor = () => Number(process.versions.node.split('.')[0]);
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const mb = (n) => `${(n / 1048576).toFixed(0)} MB`;
/** Terminal display width (CJK / full-width characters take two columns). */
export const displayWidth = (s) => [...String(s)].reduce((n, ch) => n + (ch.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
export const padDisplay = (s, w) => s + ' '.repeat(Math.max(0, w - displayWidth(s)));

/** Run a command with inherited stdio. `.cmd` shims (npm) need a shell on Windows (Node ≥ 18.20 refuses them otherwise). */
function run(cmd, args, { cwd = ROOT, env, shell = false } = {}) {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env }, shell });
  if (r.error) return { ok: false, code: -1, error: r.error };
  return { ok: r.status === 0, code: r.status };
}

/** Run a command and capture its output (never throws). */
export function capture(cmd, args, { timeout = 15000, shell = false, env } = {}) {
  try {
    const r = spawnSync(cmd, args, { encoding: 'utf8', timeout, shell, windowsHide: true, env: env ? { ...process.env, ...env } : process.env });
    return { ok: !r.error && r.status === 0, status: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim() };
  } catch (e) {
    return { ok: false, status: -1, out: String(e?.message || e) };
  }
}

function npmCommand() {
  const execPath = process.env.npm_execpath; // set when started through `npm run …`
  if (execPath && /npm-cli\.js$/i.test(execPath) && exists(execPath)) return { cmd: process.execPath, pre: [execPath], shell: false };
  return { cmd: IS_WIN ? 'npm.cmd' : 'npm', pre: [], shell: IS_WIN };
}

function loadState() { return readJson(STATE_FILE) || {}; }
function saveState(patch) {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify({ ...loadState(), ...patch }, null, 1) + '\n');
  } catch { /* best effort */ }
}

/** Ask a yes/no question on a TTY (default on Enter / timeout = `def`). Non-TTY → null (nobody to ask). */
async function ask(question, def, timeoutMs = 60000) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return null;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const hint = def ? '[C/k]' : '[c/K]';
  try {
    return await new Promise((resolve) => {
      const t = setTimeout(() => { process.stdout.write(c.dim(`\n  (Không có lựa chọn sau ${timeoutMs / 1000} giây; dùng mặc định)\n`)); resolve(def); }, timeoutMs);
      rl.question(`  ${question} ${hint} `, (a) => {
        clearTimeout(t);
        const s = String(a || '').trim().toLowerCase();
        resolve(s === '' ? def : /^(c|co|có|y|yes|是|好|1)$/.test(s));
      });
    });
  } finally {
    rl.close();
  }
}

// ---------------------------------------------------------------------------------------------------
// Checks (exported for tools/doctor.mjs)
// ---------------------------------------------------------------------------------------------------

/** Node.js version check. */
export function checkNode() {
  const major = nodeMajor();
  return { ok: major >= MIN_NODE, version: process.versions.node, major, recommended: major >= MIN_NODE };
}

/** Runtime dependencies installed? */
export function checkDeps() {
  const missing = RUNTIME_PACKAGES.filter((p) => !exists(path.join(ROOT, 'node_modules', ...p.split('/'), 'package.json')));
  return { ok: missing.length === 0, missing, hasNodeModules: exists(path.join(ROOT, 'node_modules')) };
}

/** public/vendor files present? */
export function checkVendor() {
  const dir = path.join(ROOT, 'public', 'vendor');
  const missing = VENDOR_REQUIRED.filter((f) => !exists(path.join(dir, f)));
  const optionalMissing = VENDOR_OPTIONAL.filter((f) => !exists(path.join(dir, f)));
  return { ok: missing.length === 0, missing, optionalMissing };
}

/** data/*.json present and parseable? */
export function checkData() {
  const missing = [];
  const broken = [];
  for (const name of DATA_FILES) {
    const p = path.join(ROOT, 'data', `${name}.json`);
    if (!exists(p)) { missing.push(name); continue; }
    if (readJson(p) == null) broken.push(name);
  }
  return { ok: !missing.length && !broken.length, missing, broken };
}

/** Every '/assets/…' or '/fonts/…' URL of the manifest (same walk as test/assets.test.js). */
function manifestUrls(node, out = []) {
  if (typeof node === 'string') { if (/^\/(assets|fonts)\//.test(node)) out.push(node); }
  else if (Array.isArray(node)) for (const x of node) manifestUrls(x, out);
  else if (node && typeof node === 'object') for (const x of Object.values(node)) manifestUrls(x, out);
  return out;
}

/**
 * Downloaded art/audio complete? Compares data/assets.json with public/.
 * @returns {{ ok: boolean, present: boolean, manifest: boolean, total: number, missing: number, sample: string[], bytes: number }}
 */
export function checkAssets() {
  const pub = path.join(ROOT, 'public');
  const present = exists(path.join(pub, 'assets'));
  const m = readJson(path.join(ROOT, 'data', 'assets.json'));
  if (!m) return { ok: false, present, manifest: false, total: 0, missing: 0, sample: [], bytes: 0 };
  const urls = [...new Set(manifestUrls(m))];
  const missing = [];
  for (const u of urls) {
    let st = null;
    try { st = fs.statSync(path.join(pub, ...u.split('/').filter(Boolean).map(decodeURIComponent))); } catch { /* missing */ }
    if (!st || !st.size) missing.push(u);
  }
  return { ok: present && missing.length === 0 && urls.length > 0, present, manifest: true, total: urls.length, missing: missing.length, sample: missing.slice(0, 5), bytes: Number(m.stats?.bytes) || 0 };
}

/**
 * What the game draws instead when the local-client art is absent (DESIGN §13, docs/DEPLOY.md §6). The battle emotes and
 * the 玩法说明 pages are not in the list: step 5 downloads them from the public mirror with the other assets (GitHub
 * issue #42). Shown by setup and doctor.
 */
export const LOCAL_ART_FALLBACK = 'Bàn cờ 3D chuyển sang 2D; một số biểu tượng giao diện và mô hình kẻ địch sẽ dùng hình thay thế';
/** Where a machine without the client gets the local art (docs/DEPLOY.md §6「本地客户端素材」); shown by doctor (setup's row,
 * printed on every start by scripts/launch.mjs, only points to that section). */
export const LOCAL_ART_COPY_HINT = 'Máy chủ không có trò chơi gốc có thể sao chép public/assets/local và data/local-assets.json từ bộ cài cùng phiên bản';

/**
 * Local-client art (optional): manifest entry count, whether the 3D board atlas is on disk and whether the extraction
 * has the enemy models only the client has (`spine/enemy/*` groups, extract.py ENEMY_SPINES — added after 0.1.0).
 */
export function checkLocal() {
  const m = readJson(LOCAL_MANIFEST);
  const count = m && m.groups ? Object.values(m.groups).reduce((n, g) => n + Object.keys(g || {}).length, 0) : 0;
  const enemySpines = !!(m && m.groups && Object.keys(m.groups).some((g) => g.startsWith('spine/enemy/')));
  return { manifest: !!m, count, board3d: exists(LOCAL_BOARD_ATLAS), tiles: exists(LOCAL_BOARD_TILES), enemySpines, dirPresent: exists(path.join(ROOT, 'public', 'assets', 'local')) };
}

/**
 * Board tile crops of the extracted atlas (tools/crop-board-atlas.mjs → tiles.json, read by the 2D and 3D board
 * renderers; without it the client requests a missing file and keeps the procedural tiles). Output only on failure.
 */
function cropBoardTiles(log) {
  const r = capture(process.execPath, [path.join(ROOT, 'tools', 'crop-board-atlas.mjs')], { timeout: 120000 });
  if (!r.ok) log(c.warn(`  Không thể cắt ảnh bàn cờ (node tools/crop-board-atlas.mjs): ${r.out.split(/\r?\n/).slice(-3).join(' ')}`));
  return r.ok && exists(LOCAL_BOARD_TILES);
}

// ---------------------------------------------------------------------------------------------------
// Local Arknights client detection
// ---------------------------------------------------------------------------------------------------

const AB_TAIL = ['Arknights_Data', 'StreamingAssets', 'AB', 'Windows'];

/** Candidate AssetBundle roots for this OS (existence not checked). */
export function clientCandidates() {
  const home = os.homedir();
  const out = [];
  const add = (p, kind) => out.push({ path: p, kind });
  if (IS_WIN) {
    const drives = ['C', 'D', 'E', 'F', 'G', 'H'];
    const bases = [
      ['Program Files', 'Hypergryph Launcher', 'games', 'Arknights'],
      ['Program Files (x86)', 'Hypergryph Launcher', 'games', 'Arknights'],
      ['Hypergryph Launcher', 'games', 'Arknights'],
      ['Games', 'Hypergryph Launcher', 'games', 'Arknights'],
      ['Program Files', 'Hypergryph', 'Arknights'],
      ['Arknights'],
    ];
    for (const d of drives) for (const b of bases) add(path.win32.join(`${d}:\\`, ...b, ...AB_TAIL), 'Windows');
  }
  if (IS_MAC) {
    const bottles = path.join(home, 'Library', 'Application Support', 'CrossOver', 'Bottles');
    let names = [];
    try { names = fs.readdirSync(bottles); } catch { /* no CrossOver */ }
    names.sort((a, b) => (b === 'Arknights') - (a === 'Arknights'));
    for (const n of names) {
      for (const pf of ['Program Files', 'Program Files (x86)']) {
        add(path.join(bottles, n, 'drive_c', pf, 'Hypergryph Launcher', 'games', 'Arknights', ...AB_TAIL), `CrossOver (${n})`);
      }
    }
    add(path.join(home, 'Library', 'Containers', 'com.hypergryph.arknights', 'Data', 'Documents', 'Bundles'), 'PlayCover');
  }
  if (!IS_WIN) {
    for (const prefix of [path.join(home, '.wine'), path.join(home, 'Games', 'arknights')]) {
      add(path.join(prefix, 'drive_c', 'Program Files', 'Hypergryph Launcher', 'games', 'Arknights', ...AB_TAIL), 'Wine');
    }
  }
  return out;
}

/** Does the directory look like an AssetBundle root holding the autochess bundles? */
export function inspectClientRoot(dir) {
  if (!dir || !exists(dir)) return { exists: false, autochess: false };
  const autochess = exists(path.join(dir, 'ui', 'autochess')) || exists(path.join(dir, 'arts', 'maps', 'map_autochess'));
  return { exists: true, autochess };
}

/** First installed client (explicit dir first). */
export function findClient(explicit) {
  const list = explicit ? [{ path: path.resolve(explicit), kind: '--game' }] : clientCandidates();
  let partial = null;
  for (const cand of list) {
    const info = inspectClientRoot(cand.path);
    if (info.exists && info.autochess) return { ...cand, ...info };
    if (info.exists && !partial) partial = { ...cand, ...info };
  }
  return partial;
}

// ---------------------------------------------------------------------------------------------------
// Python (optional)
// ---------------------------------------------------------------------------------------------------

/** A usable Python ≥ 3.8 launcher: { cmd, args, version } or null. Windows Store stubs are skipped (no version). */
export function findPython() {
  const cands = IS_WIN ? [['py', ['-3']], ['python', []], ['python3', []]] : [['python3', []], ['python', []]];
  for (const [cmd, pre] of cands) {
    const r = capture(cmd, [...pre, '--version'], { timeout: 10000 });
    const m = /Python (\d+)\.(\d+)(?:\.(\d+))?/.exec(r.out);
    if (!r.ok || !m) continue;
    const major = Number(m[1]);
    const minor = Number(m[2]);
    if (major === 3 && minor >= 8) return { cmd, args: pre, version: `${m[1]}.${m[2]}${m[3] ? '.' + m[3] : ''}`, minor };
  }
  return null;
}

export function venvPython() {
  return IS_WIN ? path.join(VENV_DIR, 'Scripts', 'python.exe') : path.join(VENV_DIR, 'bin', 'python');
}

const PY_ENV = { PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', PYTHONDONTWRITEBYTECODE: '1', PIP_DISABLE_PIP_VERSION_CHECK: '1' };

/** Create .venv-extract and install tools/local-extract/requirements.txt (skipped when the imports already work). */
function ensureVenv(py, log) {
  const vpy = venvPython();
  if (!exists(vpy)) {
    log(`  Đang tạo môi trường Python ảo ${path.relative(ROOT, VENV_DIR)}…`);
    const r = run(py.cmd, [...py.args, '-m', 'venv', VENV_DIR], { env: PY_ENV });
    if (!r.ok || !exists(vpy)) return { ok: false, why: 'python -m venv không thành công (trên Debian/Ubuntu cần `sudo apt install python3-venv`)' };
  }
  if (capture(vpy, ['-c', 'import UnityPy, lz4, PIL'], { env: PY_ENV }).ok) return { ok: true, python: vpy };
  log('  Đang cài UnityPy / lz4 / Pillow (lần đầu mất khoảng 1–3 phút)…');
  const r = run(vpy, ['-m', 'pip', 'install', '-r', EXTRACT_REQ], { env: PY_ENV });
  if (!r.ok || !capture(vpy, ['-c', 'import UnityPy, lz4, PIL'], { env: PY_ENV }).ok) {
    return { ok: false, why: 'pip không cài được thư viện (nếu phiên bản Python quá mới và thiếu gói dựng sẵn, hãy cài Python 3.12, xóa .venv-extract rồi thử lại)' };
  }
  return { ok: true, python: vpy };
}

// ---------------------------------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------------------------------

function parseArgs(argv) {
  const o = { check: false, assets: true, local: 'ask', game: null, yes: false, quiet: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check') o.check = true;
    else if (a === '--no-assets') o.assets = false;
    else if (a === '--no-local') o.local = 'no';
    else if (a === '--local') o.local = 'force';
    else if (a === '--game') { o.game = argv[++i] || null; if (o.local !== 'no') o.local = 'force'; }
    else if (a.startsWith('--game=')) { o.game = a.slice(7) || null; if (o.local !== 'no') o.local = 'force'; }
    else if (a === '-y' || a === '--yes') o.yes = true;
    else if (a === '--quiet' || a === '-q') o.quiet = true;
    else if (a === '-h' || a === '--help') o.help = true;
    else throw new Error(`Tham số không hợp lệ: ${a} (dùng --help để xem hướng dẫn)`);
  }
  return o;
}

function helpText() {
  const src = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n');
  const start = src.findIndex((l) => l.startsWith('//   node tools/setup.mjs'));
  const end = src.findIndex((l, i) => i > start && l.startsWith('// Mã thoát:'));
  return src.slice(start, end + 1).map((l) => l.replace(/^\/\/ ?/, '')).join('\n');
}

async function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); return 2; }
  if (opts.help) { console.log(helpText()); return 0; }
  const log = (s = '') => console.log(s);
  const say = (s) => { if (!opts.quiet) log(s); };
  const summary = [];
  const add = (state, label, detail = '') => summary.push({ state, label, detail });
  let fatal = false;

  say(c.bold('\nStronghold Protocol: Liên Minh · Chuẩn bị khởi chạy') + c.dim(`  (${ROOT})`));

  // 1. Node
  const node = checkNode();
  if (!node.ok) {
    log(`${mark.err} Node.js ${node.version} đã cũ: cần phiên bản ${MIN_NODE} trở lên (khuyến nghị 22 / 24 LTS).`);
    log(`  Tải tại: ${NODE_URL}` + (IS_WIN ? '   hoặc chạy trong terminal: winget install OpenJS.NodeJS.LTS' : IS_MAC ? '   hoặc: brew install node@22' : ''));
    return 1;
  }
  add('ok', 'Node.js', `v${node.version}${node.recommended ? '' : ' (dùng được; khuyến nghị 22 / 24 LTS)'}`);

  // 2. npm dependencies
  let deps = checkDeps();
  if (!deps.ok && !opts.check) {
    log(`\n${c.cyan('▶')} Đang cài đặt thư viện (npm ci)…`);
    const npm = npmCommand();
    let r = run(npm.cmd, [...npm.pre, 'ci', '--no-audit', '--no-fund'], { shell: npm.shell });
    if (!r.ok) {
      log(c.warn('  npm ci không thành công, chuyển sang npm install…'));
      r = run(npm.cmd, [...npm.pre, 'install', '--no-audit', '--no-fund'], { shell: npm.shell });
    }
    deps = checkDeps();
  }
  if (deps.ok) add('ok', 'Thư viện node_modules');
  else { add('err', 'Thư viện node_modules', `Thiếu ${deps.missing.join(', ')} → chạy npm install`); fatal = true; }

  // 3. vendor
  let vendor = checkVendor();
  if (!vendor.ok && deps.ok && !opts.check) {
    log(`\n${c.cyan('▶')} Đang chuẩn bị thư viện giao diện trong public/vendor…`);
    run(process.execPath, [path.join(ROOT, 'tools', 'vendor.mjs')]);
    vendor = checkVendor();
  }
  if (vendor.ok) add('ok', 'Thư viện giao diện public/vendor', vendor.optionalMissing.length ? '(thiếu three.js: bàn cờ 3D sẽ chuyển sang 2D)' : '');
  else { add('err', 'Thư viện giao diện public/vendor', `Thiếu ${vendor.missing.join(', ')} → chạy node tools/vendor.mjs`); fatal = true; }

  // 4. data
  const data = checkData();
  if (data.ok) add('ok', 'Dữ liệu trò chơi data/*.json');
  else {
    add('err', 'Dữ liệu trò chơi data/*.json', [data.missing.length && `Thiếu ${data.missing.join(', ')}`, data.broken.length && `Không đọc được ${data.broken.join(', ')}`].filter(Boolean).join('; ') + ' → git checkout -- data/ hoặc node tools/build-data.mjs');
    if (data.missing.some((n) => n !== 'assets' && n !== 'emotes') || data.broken.length > 0) fatal = true;
  }

  // 5. assets
  let assets = checkAssets();
  if (!opts.assets) add(assets.ok ? 'ok' : 'skip', 'Hình ảnh/âm thanh public/assets', assets.ok ? `${assets.total} tệp` : 'Đã bỏ qua (--no-assets)');
  else if (!assets.ok && deps.ok && !opts.check) {
    const what = !assets.present ? `tải lần đầu khoảng ${assets.bytes ? mb(assets.bytes) : '270 MB'}, có thể dừng bất cứ lúc nào và tiếp tục khi chạy lại`
      : `bổ sung ${assets.missing} tệp còn thiếu`;
    log(`\n${c.cyan('▶')} Đang tải tài nguyên hình ảnh và âm thanh (${what})…`);
    const r = run(process.execPath, [path.join(ROOT, 'tools', 'fetch-assets.mjs')]);
    assets = checkAssets();
    if (!r.ok && !assets.ok) log(c.warn('  Chưa tải xong tài nguyên (có thể do mạng). Trò chơi vẫn chạy bằng hình thay thế; hãy chạy lại setup để tiếp tục.'));
  }
  if (opts.assets) {
    if (assets.ok) add('ok', 'Hình ảnh/âm thanh public/assets', `${assets.total} tệp`);
    else if (!assets.present) add('warn', 'Hình ảnh/âm thanh public/assets', 'Chưa tải (trò chơi sẽ dùng hình thay thế) → node tools/fetch-assets.mjs');
    else add('warn', 'Hình ảnh/âm thanh public/assets', `Thiếu ${assets.missing}/${assets.total} tệp → chạy lại setup để tiếp tục`);
  }

  // 6. local client (optional)
  const local = checkLocal();
  const state = loadState();
  if (opts.local === 'no') add(local.manifest ? 'ok' : 'skip', 'Tài nguyên từ trò chơi gốc (tùy chọn)', local.manifest ? `Đã trích xuất ${local.count} mục` : 'Đã bỏ qua (--no-local)');
  else {
    const client = findClient(opts.game);
    const already = local.manifest && local.dirPresent;
    if (!client) {
      if (already && local.board3d && !local.tiles && !opts.check) cropBoardTiles(log);
      add(already ? 'ok' : 'skip', 'Tài nguyên từ trò chơi gốc (tùy chọn)', already ? `Đã trích xuất ${local.count} mục`
        : `${opts.game ? `Không tìm thấy ${opts.game}` : 'Không phát hiện trò chơi gốc trên máy'}: ${LOCAL_ART_FALLBACK} (xem mục 6 trong docs/DEPLOY.md)`);
    } else if (!client.autochess) {
      add(already ? 'ok' : 'warn', 'Tài nguyên từ trò chơi gốc (tùy chọn)', `Bản cài ${client.kind} thiếu tài nguyên của Stronghold Protocol (hãy tải đầy đủ tài nguyên trong trò chơi): ${client.path}`);
    } else if (already && opts.local !== 'force') {
      if (local.board3d && !local.tiles && !opts.check) cropBoardTiles(log);
      add('ok', 'Tài nguyên từ trò chơi gốc (tùy chọn)', `Đã trích xuất ${local.count} mục${local.board3d ? ', bàn cờ 3D đã sẵn sàng' : ''}${local.enemySpines ? '' : ', thiếu mô hình địch mới'} (trích xuất lại: --local)`);
    } else if (opts.check) {
      add('skip', 'Tài nguyên từ trò chơi gốc (tùy chọn)', `Đã phát hiện trò chơi ${client.kind}; chạy node tools/setup.mjs --local để trích xuất`);
    } else {
      const py = findPython();
      if (!py) {
        add('skip', 'Tài nguyên từ trò chơi gốc (tùy chọn)', `Đã phát hiện trò chơi ${client.kind}, nhưng chưa có Python 3.8+ (${IS_WIN ? 'winget install Python.Python.3.12' : 'https://www.python.org/downloads/'})`);
      } else {
        let go = opts.local === 'force' || opts.yes;
        if (go || !state.localDeclined) {
          log(`\n${c.cyan('▶')} Đã phát hiện trò chơi gốc (${client.kind}):\n  ${c.dim(client.path)}`);
          log('  Có thể trích xuất bàn cờ 3D và biểu tượng giao diện chính thức (chỉ dùng trên máy này; thường mất 1–5 phút; cần khoảng 40 MB thư viện Python trong .venv-extract).');
        }
        let unattended = false;
        if (!go && !state.localDeclined) {
          const answer = await ask('Bạn muốn trích xuất ngay bây giờ không?', true);
          if (answer === null) unattended = true; // no terminal (service, pipe): don't install Python packages unasked
          else if (!answer) { saveState({ localDeclined: true }); log(c.dim('  Đã ghi nhớ lựa chọn; sẽ không hỏi lại. Khi cần, chạy node tools/setup.mjs --local')); }
          go = answer === true;
        }
        if (!go) add('skip', 'Tài nguyên từ trò chơi gốc (tùy chọn)', unattended ? 'Không có terminal nên chưa hỏi và chưa trích xuất (khi cần, chạy node tools/setup.mjs --local)' : 'Đã bỏ qua (khi cần, chạy node tools/setup.mjs --local)');
        else {
          const venv = ensureVenv(py, log);
          if (!venv.ok) add('warn', 'Tài nguyên từ trò chơi gốc (tùy chọn)', venv.why);
          else {
            log(`  ${c.cyan('▶')} Đang trích xuất (python tools/local-extract/extract.py --game …)`);
            const r = run(venv.python, [EXTRACT_PY, '--game', client.path], { env: PY_ENV });
            if (r.ok) cropBoardTiles(log);
            const after = checkLocal();
            if (r.ok && after.manifest) { add('ok', 'Tài nguyên từ trò chơi gốc (tùy chọn)', `Đã trích xuất ${after.count} mục${after.board3d ? ', bàn cờ 3D đã sẵn sàng' : ''}`); saveState({ localDeclined: false, localExtractedFrom: client.path }); }
            else add('warn', 'Tài nguyên từ trò chơi gốc (tùy chọn)', `Trích xuất không thành công (mã thoát ${r.code}): trò chơi vẫn chạy; ${LOCAL_ART_FALLBACK}. Có thể thử lại bằng node tools/setup.mjs --local`);
          }
        }
      }
    }
  }

  // summary
  log(c.bold('\n── Kiểm tra chuẩn bị ───────────────────────'));
  const width = Math.max(...summary.map((s) => displayWidth(s.label))) + 2;
  for (const s of summary) log(`${mark[s.state]} ${padDisplay(s.label, width)}${s.detail ? c.dim(s.detail) : ''}`);
  if (fatal) {
    log(c.err('\nChưa thể khởi động: hãy xử lý các mục ✘ ở trên (chạy node tools/doctor.mjs để chẩn đoán chi tiết).'));
    return 1;
  }
  if (!opts.quiet) {
    log(`\n${c.ok('Sẵn sàng khởi chạy:')} npm start   ${c.dim('(Windows: nhấp đúp scripts\\start-windows.bat)')}`);
    log(c.dim('Mở http://localhost:3000 trên trình duyệt; bạn bè cùng mạng dùng địa chỉ LAN hiển thị trong terminal.'));
  }
  return 0;
}

function isMain() {
  try { return !!process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
}

if (isMain()) {
  main().then((code) => { process.exitCode = code; }, (e) => {
    console.error(`${mark.err} Chuẩn bị khởi chạy gặp lỗi: ${e?.stack || e}`);
    process.exitCode = 1;
  });
}
