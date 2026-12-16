// Session 3 live deck server.
// - Serves the deck (public/) to two views: /present (presenter, the window you share) and / (participants).
// - One WebSocket channel keeps everyone on the presenter's slide and collects poll votes live.
// - Presenter actions, /present and the deck itself need PRESENTER_KEY (env). Without it, everything is open (dev only).
// - Participants (/) never get the slides: they only see the current poll.
const http = require('http');
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const KEY = process.env.PRESENTER_KEY || '';
const PUB = path.join(__dirname, 'public');
const DECK = JSON.parse(fs.readFileSync(path.join(PUB, 'deck.json'), 'utf8'));
const POLLS = JSON.parse(fs.readFileSync(path.join(__dirname, 'polls.json'), 'utf8'));

// ---------- state (in memory; one session at a time) ----------
const state = {
  slide: 0,                 // index into DECK.slides
  open: {},                 // pollId -> true when voting is open
  reveal: {},               // pollId -> true when results/answer are shown to participants
  votes: {},                // pollId -> { clientId: optionIndex }
  words: {},                // pollId -> { clientId: [text,...] } for free-text polls
};
const pollBySlide = {};
POLLS.forEach(p => { pollBySlide[p.slide] = p; });

function tally(p) {
  if (p.type === 'text') {
    const all = Object.values(state.words[p.id] || {}).flat();
    return { count: all.length, items: all.slice(-60) };
  }
  const counts = p.options.map(() => 0);
  Object.values(state.votes[p.id] || {}).forEach(i => { if (counts[i] != null) counts[i]++; });
  return { count: counts.reduce((a, b) => a + b, 0), counts };
}
function publicState() {
  const p = pollBySlide[state.slide + 1];
  return {
    type: 'state', slide: state.slide, total: DECK.slides.length,
    poll: p ? { ...p, open: !!state.open[p.id], reveal: !!state.reveal[p.id], result: tally(p) } : null,
    people: clients.size,
  };
}

// ---------- static files ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };
const ROUTES = { '/': 'join.html', '/present': 'present.html', '/deck.json': 'deck.json' };
const KEYED = new Set(['/present', '/deck.json']);                        // need ?key=
const HIDDEN = new Set(['present.html', 'deck.json']);                    // never served by their file name
function hasKey(url) {
  if (!KEY) return true;
  const a = Buffer.from(url.searchParams.get('key') || ''), b = Buffer.from(KEY);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (KEYED.has(url.pathname) && !hasKey(url)) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(`Presenter key missing or wrong. Open ${url.pathname}?key=YOUR_KEY`);
  }
  if (url.pathname === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (url.pathname === '/api/state') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(publicState())); }
  const routed = ROUTES[url.pathname];
  let rel = routed;
  if (!rel) { try { rel = decodeURIComponent(url.pathname).replace(/^\/+/, ''); } catch { res.writeHead(400); return res.end(); } }
  const file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  if (!routed && HIDDEN.has(path.basename(file))) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    const ext = path.extname(file).toLowerCase();
    const cache = /\/media\//.test(file) ? 'public, max-age=86400' : KEYED.has(url.pathname) ? 'no-store' : 'no-cache';
    res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': cache });
    res.end(buf);
  });
});

// ---------- realtime ----------
const wss = new WebSocketServer({ server, path: '/ws' });
const clients = new Map(); // ws -> { id, role }
function broadcast(msg) { const s = JSON.stringify(msg); for (const ws of clients.keys()) if (ws.readyState === 1) ws.send(s); }
let pending = null; // throttle broadcasts during vote storms
function pushState() { if (pending) return; pending = setTimeout(() => { pending = null; broadcast(publicState()); }, 120); }

wss.on('connection', (ws) => {
  clients.set(ws, { id: null, role: 'participant' });
  ws.send(JSON.stringify(publicState()));
  pushState();
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const c = clients.get(ws); if (!c) return;
    if (m.type === 'hello') {
      c.id = String(m.id || '').slice(0, 64) || Math.random().toString(36).slice(2);
      if (m.role === 'presenter') {
        if (!KEY || m.key === KEY) c.role = 'presenter';
        else return ws.send(JSON.stringify({ type: 'auth', ok: false }));
        ws.send(JSON.stringify({ type: 'auth', ok: true }));
      }
      return;
    }
    if (m.type === 'vote' || m.type === 'word') {
      const p = POLLS.find(x => x.id === m.poll); if (!p || !state.open[p.id] || !c.id) return;
      if (m.type === 'vote' && p.type !== 'text') {
        const i = +m.option; if (!(i >= 0 && i < p.options.length)) return;
        (state.votes[p.id] ||= {})[c.id] = i;
      } else if (m.type === 'word' && p.type === 'text') {
        const t = String(m.text || '').replace(/\s+/g, ' ').trim().slice(0, 80); if (!t) return;
        const list = ((state.words[p.id] ||= {})[c.id] ||= []); if (list.length < 3) list.push(t);
      }
      return pushState();
    }
    if (c.role !== 'presenter') return;
    // presenter-only actions
    if (m.type === 'goto') { state.slide = Math.max(0, Math.min(DECK.slides.length - 1, +m.slide | 0)); }
    else if (m.type === 'open') { state.open[m.poll] = !!m.on; }
    else if (m.type === 'reveal') { state.reveal[m.poll] = !!m.on; }
    else if (m.type === 'reset') { delete state.votes[m.poll]; delete state.words[m.poll]; state.open[m.poll] = false; state.reveal[m.poll] = false; }
    else return;
    broadcast(publicState());
  });
  ws.on('close', () => { clients.delete(ws); pushState(); });
});

// keep idle connections alive behind proxies
setInterval(() => { for (const ws of clients.keys()) { try { ws.ping(); } catch {} } }, 25000);

server.listen(PORT, () => console.log(`Day 3 live deck on :${PORT}  (presenter key ${KEY ? 'set' : 'NOT set: presenter mode is open'})`));
