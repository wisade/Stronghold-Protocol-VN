#!/usr/bin/env node
// scripts/launch.mjs — chuẩn bị, khởi động máy chủ và mở trình duyệt trên nhiều hệ điều hành.
// Được gọi bởi scripts/start-windows.bat, scripts/start-windows.ps1 và scripts/start.sh.
//
//   node scripts/launch.mjs [--port 3000] [--host 0.0.0.0] [--no-open] [--no-setup] [tùy chọn setup…]
//
//   1. Nếu máy chủ đã chạy trên cổng này, chỉ mở trình duyệt (nhấp đúp nhiều lần không sao).
//   2. Chạy tools/setup.mjs --quiet để cài thư viện, tải tài nguyên và tiếp tục tải phần còn thiếu.
//      Các tùy chọn như --no-assets, --no-local, --local, --game <dir>, -y được chuyển tiếp.
//   3. Khởi động máy chủ; sau khi /healthz phản hồi, hiển thị địa chỉ để chia sẻ và mở trình duyệt.
//      Dùng --no-open, SP_NO_BROWSER=1 hoặc Linux không có giao diện đồ họa để không tự mở trình duyệt.
// Ctrl+C dừng máy chủ; mã thoát được lấy từ tiến trình máy chủ.

import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
// Dùng chung một cách mở trình duyệt mặc định của hệ điều hành.
import { openBrowser as openInBrowser } from './open-browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS_WIN = process.platform === 'win32';

if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error(`Node.js ${process.versions.node} đã cũ; cần phiên bản 22 trở lên (khuyến nghị 22 / 24 LTS): https://nodejs.org/`);
  process.exit(1);
}

const { c, mark } = await import('../tools/setup.mjs');
const { probePort, classifyAddresses, KIND_LABEL } = await import('../tools/doctor.mjs');

function parseArgs(argv) {
  const o = { port: Number(process.env.PORT) || 3000, host: process.env.HOST || '0.0.0.0', open: !/^(1|true|yes)$/i.test(process.env.SP_NO_BROWSER || ''), setup: true, setupArgs: [], help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const [k, v] = a.split('=');
    const val = () => (v !== undefined ? v : argv[++i]);
    if (k === '--port') o.port = Number(val()) || o.port;
    else if (k === '--host') o.host = val() || o.host;
    else if (a === '--no-open') o.open = false;
    else if (a === '--no-setup') o.setup = false;
    else if (a === '-h' || a === '--help') o.help = true;
    else if (a === '--game') o.setupArgs.push(a, argv[++i] ?? '');
    else o.setupArgs.push(a);
  }
  return o;
}

function openBrowser(url) {
  return openInBrowser(url) !== null;
}

function printShare(port) {
  const addrs = classifyAddresses().filter((a) => a.kind === 'lan' || a.kind === 'vpn' || a.kind === 'public');
  const line = c.dim('─'.repeat(56));
  console.log(`\n${line}`);
  console.log(`${mark.ok} ${c.bold('Máy chủ đã khởi động')}   Mở trên máy này: ${c.cyan(`http://localhost:${port}`)}`);
  if (addrs.length) {
    console.log('  Gửi cho bạn bè (họ cần kết nối được với mạng của máy này):');
    for (const a of addrs.slice(0, 4)) console.log(`    ${c.cyan(`http://${a.address}:${port}`)}  ${c.dim(KIND_LABEL[a.kind])}`);
  } else {
    console.log(c.warn('  Không tìm thấy địa chỉ mạng LAN; bạn bè chưa thể kết nối (hãy kiểm tra mạng dây/Wi-Fi).'));
  }
  console.log(c.dim('  Sau khi tạo phòng, gửi bạn bè mã Liên Minh gồm 4 chữ số hoặc đường dẫn sao chép có dạng …/?room=mã.'));
  console.log(c.dim('  Nếu bạn bè không truy cập được, chạy node tools/doctor.mjs để kiểm tra tường lửa. Nhấn Ctrl+C để dừng máy chủ.'));
  console.log(`${line}\n`);
}

async function waitHealthy(port, child, timeoutMs = 30000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until && child.exitCode === null) {
    const p = await probePort(port);
    if (p.state === 'ours') return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.help) {
    const src = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n');
    console.log(src.slice(1, 13).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return 0;
  }
  const localUrl = `http://localhost:${o.port}`;

  const before = await probePort(o.port, o.host);
  if (before.state === 'ours') {
    console.log(`${mark.ok} Máy chủ đang chạy trên cổng ${o.port}; mở trình duyệt.`);
    printShare(o.port);
    if (o.open) openBrowser(localUrl);
    return 0;
  }
  if (before.state !== 'free') {
    console.error(`${mark.err} Cổng ${o.port} đang được chương trình khác sử dụng hoặc không có quyền truy cập (${before.code || before.state}).`);
    console.error(`  Thử cổng khác: ${IS_WIN ? 'scripts\\start-windows.bat --port 3001' : 'scripts/start.sh --port 3001'}`);
    return 1;
  }

  if (o.setup) {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'setup.mjs'), '--quiet', ...o.setupArgs], { cwd: ROOT, stdio: 'inherit' });
    if (r.status !== 0) { console.error(`${mark.err} Bước chuẩn bị không thành công (xem thông báo phía trên).`); return r.status || 1; }
  }

  const env = { ...process.env, PORT: String(o.port), HOST: o.host };
  const child = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], { cwd: ROOT, env, stdio: 'inherit' });
  const forward = (sig) => { if (child.exitCode === null) { try { child.kill(sig); } catch { /* gone */ } } };
  // SIGINT reaches the server straight from the terminal (same process group / console); forwarding it too would make
  // the server's second-signal path force-exit. Other signals (service managers, `kill`) are forwarded.
  process.on('SIGINT', () => {});
  for (const sig of ['SIGTERM', 'SIGHUP', 'SIGBREAK']) { try { process.on(sig, () => forward(sig === 'SIGBREAK' ? 'SIGTERM' : sig)); } catch { /* unsupported here */ } }

  const exited = new Promise((resolve) => child.on('exit', (code, signal) => resolve(code ?? (signal ? 0 : 1))));
  if (await waitHealthy(o.port, child)) {
    printShare(o.port);
    if (o.open && !openBrowser(localUrl)) console.log(c.dim(`Không thể tự mở trình duyệt; hãy truy cập ${localUrl} thủ công.`));
  }
  return exited;
}

// Same convention as tools/setup.mjs: the helpers above are importable, but only running this file starts anything.
// Without the guard, importing launch.mjs would fall through to main() in the background and bind a port.
function isMain() {
  try { return !!process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
}

if (isMain()) {
  main().then((code) => { process.exitCode = code; }, (e) => { console.error(`Khởi chạy gặp lỗi: ${e?.stack || e}`); process.exitCode = 1; });
}
