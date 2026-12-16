// Smoke test: boots the server, connects a presenter and two participants, checks slide sync + voting.
const { spawn } = require('child_process');
const WebSocket = require('ws');
const PORT = 3999;
const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, PRESENTER_KEY: 'test-key' }, cwd: __dirname + '/..' });
srv.stdout.on('data', d => process.stdout.write('[srv] ' + d));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const conn = (hello) => new Promise(res => { const ws = new WebSocket(`ws://localhost:${PORT}/ws`); const msgs = []; ws.on('message', m => msgs.push(JSON.parse(m))); ws.on('open', () => { ws.send(JSON.stringify(hello)); res({ ws, msgs, last: t => [...msgs].reverse().find(x => x.type === t) }); }); });
(async () => {
  await sleep(800);
  const fail = (m) => { console.error('FAIL:', m); srv.kill(); process.exit(1); };
  // the slides need the key: participants only ever get polls
  const get = async (u) => (await fetch(`http://localhost:${PORT}${u}`)).status;
  for (const [u, want] of [['/', 200], ['/present', 403], ['/present?key=nope', 403], ['/present?key=test-key', 200], ['/screen', 404],
    ['/deck.json', 403], ['/deck.json?key=test-key', 200], ['/present.html', 404], ['/%64eck.json', 404], ['/media/../deck.json', 403]]) {
    const got = await get(u); if (got !== want) fail(`${u} -> ${got}, expected ${want}`);
  }
  const bad = await conn({ type: 'hello', id: 'x', role: 'presenter', key: 'nope' });
  await sleep(200); if (bad.last('auth')?.ok !== false) fail('wrong key accepted');
  const P = await conn({ type: 'hello', id: 'pres', role: 'presenter', key: 'test-key' });
  const A = await conn({ type: 'hello', id: 'a', role: 'participant' });
  const B = await conn({ type: 'hello', id: 'b', role: 'participant' });
  await sleep(300); if (P.last('auth')?.ok !== true) fail('presenter key rejected');
  A.ws.send(JSON.stringify({ type: 'goto', slide: 5 })); await sleep(300);
  if (B.last('state').slide !== 0) fail('participant was able to change slide');
  P.ws.send(JSON.stringify({ type: 'goto', slide: 14 })); await sleep(300);   // slide 15 = quiz
  const s = B.last('state'); if (s.slide !== 14 || s.poll?.id !== 'overlap') fail('slide sync / poll attach: ' + JSON.stringify(s).slice(0, 200));
  A.ws.send(JSON.stringify({ type: 'vote', poll: 'overlap', option: 3 })); await sleep(300);
  if (P.last('state').poll.result.count !== 0) fail('vote counted while closed');
  P.ws.send(JSON.stringify({ type: 'open', poll: 'overlap', on: true })); await sleep(200);
  A.ws.send(JSON.stringify({ type: 'vote', poll: 'overlap', option: 3 }));
  B.ws.send(JSON.stringify({ type: 'vote', poll: 'overlap', option: 1 }));
  B.ws.send(JSON.stringify({ type: 'vote', poll: 'overlap', option: 2 }));   // change of mind
  await sleep(400);
  const r = P.last('state').poll.result; if (r.count !== 2 || r.counts[3] !== 1 || r.counts[2] !== 1) fail('tally wrong: ' + JSON.stringify(r));
  P.ws.send(JSON.stringify({ type: 'goto', slide: 17 })); await sleep(200);   // slide 18 = text poll
  P.ws.send(JSON.stringify({ type: 'open', poll: 'add-to-plan', on: true })); await sleep(200);
  A.ws.send(JSON.stringify({ type: 'word', poll: 'add-to-plan', text: 'noise near the stage' })); await sleep(400);
  const t = P.last('state').poll.result; if (t.count !== 1 || t.items[0] !== 'noise near the stage') fail('text poll: ' + JSON.stringify(t));
  console.log('PASS: key-gated deck/present, auth, slide sync, participant cannot drive, closed/open voting, vote change, text answers');
  srv.kill(); process.exit(0);
})();
