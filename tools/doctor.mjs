#!/usr/bin/env node
// tools/doctor.mjs — diagnose an install (docs/DEPLOY.md「排错」). Read-only: changes nothing.
//
//   node tools/doctor.mjs [--port 3000] [--host 0.0.0.0]
//
// Checks: Node/npm versions, dependencies, public/vendor, data/*.json, downloaded art/audio, optional local-client art,
// Python (only needed for the optional extraction), the port (free / our server running → /healthz / another
// program), LAN addresses friends can use (virtual adapters and VPNs labelled), firewall hints per OS, tunnel tools
// (Tailscale, ZeroTier, cloudflared) and the env vars the server reads.
// Exit code 1 when something essential is missing (the same rule as tools/setup.mjs --check).

import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ROOT, MIN_NODE, IS_WIN, IS_MAC, c, mark, capture, padDisplay, displayWidth,
  checkNode, checkDeps, checkVendor, checkData, checkAssets, checkLocal, findClient, findPython,
} from './setup.mjs';

// ---------------------------------------------------------------------------------------------------
// LAN addresses (also used by scripts/launch.mjs)
// ---------------------------------------------------------------------------------------------------

// 名字里带这些的网卡不对局域网开放：虚拟机 / 容器 / WSL / 代理软件的 TUN 适配器（Mihomo、Clash）。
// tun0 / tap0 不归这一类：classifyAddresses 先判下面的 VPN_IF，它的 `tun\d` / `tap` 是子串匹配，
// tun0 / tap0 先被它命中，归为 vpn（那正是同组好友互连用的地址）。
const VIRTUAL_IF = /(vethernet|virtualbox|vmware|vmnet|docker|^br-|^veth|wsl|hyper-v|vboxnet|bridge\d|utun|awdl|llw|parallels|loopback|mihomo|clash|sing-?box)/i;
// 点对点 VPN：这些地址就是同组好友互相访问用的（Tailscale / ZeroTier / WireGuard / Radmin VPN / Hamachi）。
const VPN_IF = /(tailscale|zerotier|^zt|wireguard|^wg\d|tun\d|tap|radmin|hamachi)/i;

function ipv4ToInt(ip) { return ip.split('.').reduce((n, x) => (n << 8) + Number(x), 0) >>> 0; }
function inCidr(ip, base, bits) { const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0; return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask); }

/**
 * Classify every non-internal IPv4 address: 'lan' (RFC 1918, what friends at home use), 'vpn' (Tailscale / ZeroTier /
 * Radmin / Hamachi / CGNAT 100.64/10), 'virtual' (Hyper-V, WSL, Docker, VirtualBox, a Clash/Mihomo TUN adapter … —
 * not reachable from other machines, sharing them only confuses people), 'public' (a public address directly on this
 * machine), 'linklocal' (169.254 — no DHCP, useless).
 * @returns {{ name: string, address: string, kind: string }[]} best first
 */
export function classifyAddresses(ifaces = os.networkInterfaces()) {
  const out = [];
  for (const [name, addrs] of Object.entries(ifaces)) {
    for (const a of addrs || []) {
      if (!(a.family === 'IPv4' || a.family === 4) || a.internal) continue;
      const ip = a.address;
      let kind;
      if (inCidr(ip, '169.254.0.0', 16)) kind = 'linklocal';
      // 198.18.0.0/15 是 RFC 2544 的基准测试段：代理软件（Clash / Mihomo 的 fake-ip 池）拿它做本地 TUN 地址，
      // 绝对不是能发给朋友的「公网 IP」。
      else if (inCidr(ip, '198.18.0.0', 15)) kind = 'virtual';
      else if (VPN_IF.test(name) || inCidr(ip, '100.64.0.0', 10)) kind = 'vpn';
      else if (VIRTUAL_IF.test(name)) kind = 'virtual';
      else if (inCidr(ip, '10.0.0.0', 8) || inCidr(ip, '172.16.0.0', 12) || inCidr(ip, '192.168.0.0', 16)) kind = 'lan';
      else kind = 'public';
      out.push({ name, address: ip, kind });
    }
  }
  const rank = { lan: 0, vpn: 1, public: 2, virtual: 3, linklocal: 4 };
  return out.sort((x, y) => rank[x.kind] - rank[y.kind]);
}

export const KIND_LABEL = { lan: 'Mạng LAN', vpn: 'VPN/Tailscale/ZeroTier', public: 'Địa chỉ IP công khai', virtual: 'Bộ điều hợp ảo (thường không thể kết nối từ máy khác)', linklocal: 'Địa chỉ không hợp lệ (chưa được gán IP)' };

// ---------------------------------------------------------------------------------------------------
// Port probe
// ---------------------------------------------------------------------------------------------------

function getJson(url, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d) => { body += d; if (body.length > 65536) req.destroy(); });
      res.on('end', () => { let json = null; try { json = JSON.parse(body); } catch { /* not ours */ } resolve({ status: res.statusCode, json }); });
    });
    req.on('timeout', () => { req.destroy(); resolve({ error: 'timeout' }); });
    req.on('error', (e) => resolve({ error: e.code || e.message }));
  });
}

function canListen(port, host) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', (e) => resolve({ ok: false, code: e.code }));
    srv.listen({ port, host, exclusive: true }, () => srv.close(() => resolve({ ok: true })));
  });
}

/** 'ours' (our server answers /healthz), 'free', 'busy' (another program) or 'denied'. */
export async function probePort(port, host = '0.0.0.0') {
  const r = await getJson(`http://127.0.0.1:${port}/healthz`);
  if (r.json && r.json.ok === true && 'uptimeSec' in r.json) return { state: 'ours', health: r.json };
  const l = await canListen(port, host);
  if (l.ok) return { state: 'free' };
  if (l.code === 'EACCES') return { state: 'denied', code: l.code };
  return { state: 'busy', code: l.code, http: r.status };
}

// ---------------------------------------------------------------------------------------------------
// Firewall hints
// ---------------------------------------------------------------------------------------------------

function firewallHints(port) {
  const lines = [];
  if (IS_WIN) {
    const rule = capture('netsh', ['advfirewall', 'firewall', 'show', 'rule', 'name=Stronghold Protocol'], { timeout: 10000 });
    if (rule.ok) lines.push([mark.ok, 'Đã có quy tắc tường lửa cho Stronghold Protocol']);
    else {
      lines.push([mark.warn, 'Chưa có quy tắc tường lửa cho Stronghold Protocol. Nếu bạn bè không kết nối được, hãy chạy lệnh sau trong PowerShell với quyền quản trị:']);
      lines.push(['', c.cyan(`netsh advfirewall firewall add rule name="Stronghold Protocol" dir=in action=allow protocol=TCP localport=${port} profile=private,domain`)]);
      lines.push(['', c.dim('(hoặc chọn "Mạng riêng tư" và cho phép Node.js trong thông báo của Windows khi chạy lần đầu; scripts\\install-service-windows.ps1 cũng thêm quy tắc này)')]);
    }
    const prof = capture('powershell', ['-NoProfile', '-NonInteractive', '-Command',
      "Get-NetConnectionProfile | ForEach-Object { $_.InterfaceAlias + '|' + $_.NetworkCategory }"], { timeout: 15000 });
    if (prof.ok && prof.out) {
      for (const l of prof.out.split(/\r?\n/).filter(Boolean)) {
        const [alias, cat] = l.split('|');
        if (/public/i.test(cat || '')) {
          lines.push([mark.warn, `Mạng "${alias}" đang đặt là Công khai: Windows mặc định chặn kết nối đến. Với mạng gia đình, hãy chuyển sang Riêng tư:`]);
          lines.push(['', c.cyan(`Set-NetConnectionProfile -InterfaceAlias "${alias}" -NetworkCategory Private`) + c.dim(' (PowerShell với quyền quản trị)')]);
        } else lines.push([mark.ok, `Mạng "${alias}" loại: ${cat}`]);
      }
    }
  } else if (IS_MAC) {
    const fw = capture('/usr/libexec/ApplicationFirewall/socketfilterfw', ['--getglobalstate'], { timeout: 5000 });
    if (/enabled/i.test(fw.out) && !/disabled/i.test(fw.out)) {
      lines.push([mark.warn, 'Tường lửa macOS đang bật: lần đầu khởi chạy, hãy chọn "Cho phép" với kết nối đến của Node.js hoặc chạy:']);
      lines.push(['', c.cyan(`sudo /usr/libexec/ApplicationFirewall/socketfilterfw --add "${process.execPath}" --unblockapp "${process.execPath}"`)]);
    } else if (fw.out) lines.push([mark.ok, 'Tường lửa macOS đã tắt (có thể kết nối qua mạng LAN)']);
  } else {
    lines.push([c.dim('i'), `Linux: nếu ufw/firewalld đang bật, hãy mở cổng: sudo ufw allow ${port}/tcp  hoặc  sudo firewall-cmd --add-port=${port}/tcp --permanent && sudo firewall-cmd --reload`]);
  }
  return lines;
}

function tool(cmd, args) {
  const r = capture(cmd, args, { timeout: 5000, shell: IS_WIN });
  return r.ok ? (r.out.split(/\r?\n/)[0] || 'ok') : null;
}

// ---------------------------------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------------------------------

function parseArgs(argv) {
  const o = { port: Number(process.env.PORT) || 3000, host: process.env.HOST || '0.0.0.0', help: false };
  for (let i = 0; i < argv.length; i++) {
    const [k, v] = argv[i].split('=');
    const val = () => (v !== undefined ? v : argv[++i]);
    if (k === '--port') o.port = Number(val()) || o.port;
    else if (k === '--host') o.host = val() || o.host;
    else if (k === '-h' || k === '--help') o.help = true;
    else throw new Error(`Tham số không hợp lệ: ${argv[i]}`);
  }
  return o;
}

async function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); return 2; }
  if (opts.help) { console.log('node tools/doctor.mjs [--port 3000] [--host 0.0.0.0] — kiểm tra chỉ đọc, không thay đổi tệp'); return 0; }
  const rows = [];
  let bad = false;
  const row = (state, label, detail = '') => { rows.push([state, label, detail]); if (state === 'err') bad = true; };
  const section = (title) => rows.push([null, title]);

  console.log(c.bold('\nStronghold Protocol: Liên Minh · Chẩn đoán') + c.dim(`  ${os.type()} ${os.release()} ${process.arch} · ${ROOT}`));

  section('Môi trường chạy');
  const node = checkNode();
  row(node.ok ? (node.recommended ? 'ok' : 'warn') : 'err', 'Node.js', `v${node.version}` + (node.ok ? (node.recommended ? '' : ' (khuyến nghị 22 / 24 LTS)') : ` (cần phiên bản ${MIN_NODE} trở lên: https://nodejs.org/)`));
  const npmV = tool(IS_WIN ? 'npm.cmd' : 'npm', ['--version']);
  row(npmV ? 'ok' : 'warn', 'npm', npmV ? `v${npmV}` : 'không tìm thấy (được cài cùng Node.js)');

  section('Cài đặt');
  const deps = checkDeps();
  row(deps.ok ? 'ok' : 'err', 'Thư viện node_modules', deps.ok ? '' : `thiếu ${deps.missing.join(', ')} → npm install`);
  const vendor = checkVendor();
  row(vendor.ok ? 'ok' : 'err', 'Thư viện giao diện public/vendor', vendor.ok ? (vendor.optionalMissing.length ? 'thiếu three.js (bàn cờ 3D sẽ chuyển sang 2D)' : '') : `thiếu ${vendor.missing.join(', ')} → node tools/vendor.mjs`);
  const data = checkData();
  row(data.ok ? 'ok' : 'err', 'Dữ liệu trò chơi data/*.json', data.ok ? '' : `thiếu hoặc bị lỗi: ${[...data.missing, ...data.broken].join(', ')}`);
  const assets = checkAssets();
  row(assets.ok ? 'ok' : 'warn', 'Hình ảnh/âm thanh public/assets', assets.ok ? `${assets.total} tệp`
    : !assets.present ? 'chưa tải → node tools/setup.mjs (trò chơi vẫn chạy bằng hình thay thế)' : `thiếu ${assets.missing}/${assets.total} (ví dụ ${assets.sample.join(' ')}) → node tools/setup.mjs`);
  const fonts = fs.existsSync(path.join(ROOT, 'public', 'fonts', 'fonts.css'));
  row(fonts ? 'ok' : 'warn', 'Phông chữ public/fonts', fonts ? '' : 'chưa tạo (được tạo khi tải tài nguyên; tạm thời dùng phông hệ thống)');
  const local = checkLocal();
  const client = findClient(null);
  row(local.manifest ? 'ok' : 'skip', 'Tài nguyên từ trò chơi gốc (tùy chọn)', local.manifest
    ? `${local.count} mục${local.board3d ? ', bàn cờ 3D sẵn sàng' : ', không có ảnh bàn cờ (dùng bàn cờ 2D)'}${local.board3d && !local.tiles ? '; thiếu tiles.json → node tools/setup.mjs' : ''}`
    : client ? `Đã phát hiện trò chơi ${client.kind} → node tools/setup.mjs --local` : 'chưa trích xuất: bàn cờ 3D sẽ chuyển sang 2D; một số biểu tượng giao diện và mô hình kẻ địch sẽ dùng hình thay thế (máy chủ không có trò chơi gốc có thể sao chép public/assets/local và data/local-assets.json từ bộ cài cùng phiên bản)');
  if (client || local.manifest) {
    const py = findPython();
    row(py ? 'ok' : 'skip', 'Python (chỉ dùng để trích xuất)', py ? `${py.cmd} ${py.version}` : 'không tìm thấy Python 3.8 trở lên');
  }

  section('Máy chủ');
  const port = await probePort(opts.port, opts.host);
  if (port.state === 'ours') {
    const h = port.health;
    row('ok', `Cổng ${opts.port}`, `máy chủ đang chạy${h.app ? ` (v${h.app})` : ''}: ${h.uptimeSec}s · phòng ${h.rooms ?? '?'} · trận ${h.matches ?? '?'} · kết nối ${h.sockets ?? '?'}`);
  } else if (port.state === 'free') row('ok', `Cổng ${opts.port}`, 'đang trống (máy chủ chưa chạy; khởi động bằng npm start)');
  else if (port.state === 'denied') row('err', `Cổng ${opts.port}`, 'không có quyền mở cổng (Linux yêu cầu quyền quản trị với cổng < 1024) → dùng cổng khác');
  else row('err', `Cổng ${opts.port}`, `đang được chương trình khác sử dụng (${port.code}) → đóng chương trình đó hoặc đổi cổng: ${IS_WIN ? '$env:PORT=3001; npm start' : 'PORT=3001 npm start'}`);
  const env = ['PORT', 'HOST', 'SP_COMBAT', 'SP_VERIFY', 'TRUST_PROXY', 'DEBUG'].filter((k) => process.env[k] != null && process.env[k] !== '');
  row('skip', 'Biến môi trường', env.length ? env.map((k) => `${k}=${process.env[k]}`).join(' ') : 'đang dùng giá trị mặc định (PORT=3000 HOST=0.0.0.0 SP_COMBAT=client SP_VERIFY=off)');

  section('Kết nối với bạn bè');
  const addrs = classifyAddresses();
  if (!addrs.length) row('warn', 'Mạng', 'không tìm thấy địa chỉ IPv4 có thể dùng (máy đang ngoại tuyến?)');
  for (const a of addrs) {
    const usable = a.kind === 'lan' || a.kind === 'vpn' || a.kind === 'public';
    row(usable ? 'ok' : 'skip', `http://${a.address}:${opts.port}`, `${KIND_LABEL[a.kind]} · ${a.name}`);
  }
  if (opts.host !== '0.0.0.0' && opts.host !== '::') row('warn', 'HOST', `HOST=${opts.host}: chỉ lắng nghe địa chỉ này; máy tính khác có thể không kết nối được (mặc định là 0.0.0.0)`);

  section('Tường lửa');
  for (const [m, text] of firewallHints(opts.port)) rows.push([m === '' ? 'raw' : 'mark', text, '', m]);

  section('Công cụ chơi qua Internet (tùy chọn)');
  const ts = tool('tailscale', ['version']);
  const zt = tool('zerotier-cli', ['-v']);
  const cf = tool('cloudflared', ['--version']);
  row(ts ? 'ok' : 'skip', 'Tailscale', ts || 'chưa cài (khuyến nghị: https://tailscale.com/download )');
  row(zt ? 'ok' : 'skip', 'ZeroTier', zt || 'chưa cài');
  row(cf ? 'ok' : 'skip', 'cloudflared', cf || 'chưa cài (tạo đường dẫn công khai tạm thời: cloudflared tunnel --url http://localhost:' + opts.port + ')');

  // print
  const width = Math.max(...rows.filter((r) => r[0] && r[0] !== 'raw' && r[0] !== 'mark').map((r) => displayWidth(r[1]))) + 2;
  for (const r of rows) {
    if (r[0] === null) { console.log(c.bold(`\n${r[1]}`)); continue; }
    if (r[0] === 'raw') { console.log(`  ${r[1]}`); continue; }
    if (r[0] === 'mark') { console.log(`${r[3]} ${r[1]}`); continue; }
    console.log(`${mark[r[0]]} ${padDisplay(r[1], width)}${r[2] ? c.dim(r[2]) : ''}`);
  }
  console.log(bad ? c.err('\nCó lỗi cần khắc phục (✘). Chạy node tools/setup.mjs để sửa phần lớn lỗi.') : c.ok('\nMôi trường đã sẵn sàng.'));
  return bad ? 1 : 0;
}

function isMain() {
  try { return !!process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
}

if (isMain()) main().then((code) => { process.exitCode = code; }, (e) => { console.error(e?.stack || e); process.exitCode = 1; });
