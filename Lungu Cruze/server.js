const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
// Works whether the files sit in a public/ folder or all together next to server.js
const FLAT = !fs.existsSync(path.join(__dirname, 'public'));
const pub = FLAT ? __dirname : path.join(__dirname, 'public');
const OK = new Set(['/index.html', '/manifest.json', '/sw.js', '/icon-192.png', '/icon-512.png']);
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html';
  const f = path.join(pub, path.normalize(u));
  if (!f.startsWith(pub) || (FLAT && !OK.has(u))) { r.writeHead(404); return r.end('Not found'); }
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); return r.end('Not found'); }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d);
  });
});
const wss = new WebSocketServer({ server: srv, maxPayload: 2048 });

const MAX = 100, B = 300, VIEW = 150;
// City layout must match the client (same seeded generator) so the server can validate door teleports.
const shops = [];
{ let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let gx = -B + 40; gx < B - 20; gx += 50) for (let gz = -B + 40; gz < B - 20; gz += 50) {
    if (Math.abs(gx) < 30 && Math.abs(gz) < 30) continue;
    rnd(); const d = 20 + rnd() * 12; rnd(); rnd();
    if (rnd() < 0.4) shops.push({ dx: gx, dz: gz + d / 2 + 2.5, ix: 1000 + shops.length * 200, iz: 1000 });
  } }
const ipCount = new Map();
const players = new Map(), cars = [];
let nextId = 1;
const CC = [0xf5c518, 0xd63031, 0x0984e3, 0xffffff, 0x2d3436, 0x00b894];
for (let i = 0; i < 15; i++) cars.push({ id: i + 1, x: -235 + 50 * ((i * 7) % 10), z: -235 + 50 * ((i * 3 + (i / 10 | 0)) % 10), ry: (i % 4) * Math.PI / 2, c: CC[i % 6], d: 0, kind: 0, price: 0, owner: 0, nm: 'Car', mx: 28 });
// luxury cars for sale in the central plaza: [kind, price, colour, name, top speed, x, z]
[[1, 2000, 0x111111, 'Bavaro 7 Sedan', 32, -12, -8], [2, 3500, 0x2c3e50, 'Kruger SUV', 30, 12, -8],
 [3, 6000, 0xc0392b, 'Zephyr GT', 42, -12, 12], [4, 12000, 0xf1c40f, 'Aurelio Supercar', 50, 12, 12]]
  .forEach(([kind, price, c, nm, mx, x, z], i) => cars.push({ id: 16 + i, x, z, ry: 0, c, d: 0, kind, price, owner: 0, nm, mx }));

const tell = (x, z, r, msg) => { for (const o of players.values()) if (Math.hypot(o.x - x, o.z - z) < r) o.ws.send(JSON.stringify(msg)); };

wss.on('connection', (ws, req) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (players.size >= MAX || (ipCount.get(ip) || 0) >= 5) { ws.close(); return; }
  ipCount.set(ip, (ipCount.get(ip) || 0) + 1);
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  const p = { id: nextId++, n: 'Player', c: 0xff8800, l: 0, w: 'juju', cash: 500, cdUntil: 0, invUntil: 0, x: 0, z: 0, ry: 0, v: 0, in: -1, t: Date.now(), has: false, ct: 0, ws };
  const myCar = () => cars.find(c => c.id === p.v);

  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch { return; }
    const now = Date.now(), joined = players.has(p.id);
    if (m.t === 'join' && !joined) {
      p.n = String(m.name || 'Player').replace(/[\u0000-\u001f<>]/g, '').slice(0, 16) || 'Player';
      p.c = (m.c >>> 0) & 0xffffff; p.l = (m.l >>> 0) & 63; p.w = m.w === 'money' ? 'money' : 'juju';
      players.set(p.id, p);
      ws.send(JSON.stringify({ t: 'hi', id: p.id }));
    } else if (!joined) return;
    else if (m.t === 'm') {
      const x = +m.x, z = +m.z, ry = +m.ry, c = myCar();
      if (![x, z, ry].every(Number.isFinite)) return;
      if (p.in >= 0 ? Math.hypot(x - shops[p.in].ix, z - shops[p.in].iz) > 10 : Math.abs(x) > B || Math.abs(z) > B) return;
      const dt = Math.max(0.05, (now - p.t) / 1000);
      if (p.has && Math.hypot(x - p.x, z - p.z) > (c ? c.mx * 1.25 : 14) * dt + 1) return; // too fast
      p.x = x; p.z = z; p.ry = ry; p.t = now; p.has = true;
      if (c) { c.x = x; c.z = z; c.ry = ry; }
    } else if (m.t === 'tp') { // only valid at a shop door (to go in) or the interior exit mat (to come out)
      const x = +m.x, z = +m.z;
      if (p.v || ![x, z].every(Number.isFinite)) return;
      if (p.in < 0) {
        const k = shops.findIndex(s => Math.hypot(s.dx - p.x, s.dz - p.z) < 4);
        if (k < 0 || Math.hypot(x - shops[k].ix, z - (shops[k].iz + 5.5)) > 1) return;
        p.in = k;
      } else {
        const s = shops[p.in];
        if (Math.hypot(p.x - s.ix, p.z - (s.iz + 6.8)) > 4 || Math.hypot(x - s.dx, z - s.dz) > 1) return;
        p.in = -1;
      }
      p.x = x; p.z = z; p.t = now; p.has = true;
    } else if (m.t === 'enter') {
      const c = cars.find(c => c.id === m.id);
      if (p.v || p.in >= 0 || !c || c.d || (c.price && c.owner !== p.id) || Math.hypot(c.x - p.x, c.z - p.z) > 7) return;
      c.d = p.id; p.v = c.id;
      ws.send(JSON.stringify({ t: 'v', id: c.id }));
    } else if (m.t === 'buy') {
      const c = cars.find(c => c.id === m.id);
      if (!c || !c.price || c.owner || c.d || Math.hypot(c.x - p.x, c.z - p.z) > 7) return;
      const cost = Math.round(c.price * (p.w === 'money' ? 0.8 : 1));
      if (p.cash < cost) return;
      p.cash -= cost; c.owner = p.id;
    } else if (m.t === 'exit') {
      const c = myCar(); if (!c) return;
      c.d = 0; p.v = 0; p.t = now - 1000;
    } else if (m.t === 'q') {
      if (now < p.cdUntil) return;
      if (p.w === 'juju') { // Vanish: invisible to others for 8s
        p.invUntil = now + 8000; p.cdUntil = now + 25000;
        tell(p.x, p.z, 80, { t: 'fx', k: 'poof', x: p.x, z: p.z });
      } else { // Make it rain: costs $100, nearby players get $50
        if (p.cash < 100) return;
        p.cash -= 100; p.cdUntil = now + 10000;
        for (const o of players.values()) if (o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 25) o.cash += 50;
        tell(p.x, p.z, 80, { t: 'fx', k: 'rain', x: p.x, z: p.z });
      }
    } else if (m.t === 'c') {
      if (now - p.ct < 500) return;
      p.ct = now;
      const msg = JSON.stringify({ t: 'c', n: p.n, m: String(m.m || '').slice(0, 120) });
      for (const o of players.values()) o.ws.send(msg);
    }
  });
  ws.on('close', () => {
    const c = myCar(); if (c) c.d = 0;
    for (const k of cars) if (k.owner === p.id) k.owner = 0;
    players.delete(p.id);
    ipCount.set(ip, Math.max(0, (ipCount.get(ip) || 1) - 1));
  });
});

setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 30000);
setInterval(() => { for (const p of players.values()) p.cash += p.w === 'money' ? 15 : 5; }, 5000);

setInterval(() => {
  const now = Date.now();
  const k = cars.map(c => ({ id: c.id, x: c.x, z: c.z, ry: c.ry, c: c.c, d: c.d, kind: c.kind, price: c.price, owner: c.owner, nm: c.nm, mx: c.mx }));
  for (const a of players.values()) {
    if (a.ws.readyState !== 1) continue;
    const near = [];
    for (const b of players.values())
      if (b.has && (b === a || now >= b.invUntil) && Math.hypot(a.x - b.x, a.z - b.z) < VIEW)
        near.push({ id: b.id, n: b.n, c: b.c, l: b.l, w: b.w, v: b.v, x: b.x, z: b.z, ry: b.ry });
    a.ws.send(JSON.stringify({ t: 's', n: players.size, p: near, k, me: { cash: a.cash, cd: Math.max(0, Math.ceil((a.cdUntil - now) / 1000)), inv: now < a.invUntil } }));
  }
}, 100);

srv.listen(process.env.PORT || 3000, () => console.log('Lungu Cruze server running'));
