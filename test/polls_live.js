// Live poll test against the deployed Render site: every poll, every type, then clean up.
const WebSocket = require('ws');
const URL = 'wss://srmd-day3-live.onrender.com/ws';
const KEY = process.env.PK;
const POLLS = require('../polls.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const conn = (hello) => new Promise((res, rej) => { const ws = new WebSocket(URL); const msgs = []; ws.on('message', m => msgs.push(JSON.parse(m))); ws.on('error', rej); ws.on('open', () => { ws.send(JSON.stringify(hello)); res({ ws, last: t => [...msgs].reverse().find(x => x.type === t) }); }); });
(async () => {
  const P = await conn({ type: 'hello', id: 'polltest-pres', role: 'presenter', key: KEY });
  const A = await conn({ type: 'hello', id: 'polltest-a', role: 'participant' });
  const B = await conn({ type: 'hello', id: 'polltest-b', role: 'participant' });
  await sleep(800);
  const report = [];
  if (P.last('auth')?.ok !== true) { console.log('AUTH FAILED'); process.exit(1); }
  for (const p of POLLS) {
    P.ws.send(JSON.stringify({ type: 'goto', slide: p.slide - 1 })); await sleep(700);
    const seen = A.last('state');
    const row = { slide: p.slide, id: p.id, type: p.type, attached: seen.slide === p.slide - 1 && seen.poll?.id === p.id };
    P.ws.send(JSON.stringify({ type: 'open', poll: p.id, on: true })); await sleep(500);
    if (p.type === 'text') {
      A.ws.send(JSON.stringify({ type: 'word', poll: p.id, text: 'test answer A' }));
      B.ws.send(JSON.stringify({ type: 'word', poll: p.id, text: 'test answer B' }));
    } else {
      A.ws.send(JSON.stringify({ type: 'vote', poll: p.id, option: 0 }));
      B.ws.send(JSON.stringify({ type: 'vote', poll: p.id, option: p.options.length - 1 }));
    }
    await sleep(800);
    const r = P.last('state').poll.result;
    row.count = r.count;
    row.ok = row.attached && r.count === 2;
    P.ws.send(JSON.stringify({ type: 'reveal', poll: p.id, on: true })); await sleep(400);
    row.revealedToParticipant = A.last('state').poll?.reveal === true;
    P.ws.send(JSON.stringify({ type: 'reset', poll: p.id })); await sleep(400);
    row.resetOk = P.last('state').poll?.result?.count === 0;
    report.push(row);
  }
  P.ws.send(JSON.stringify({ type: 'goto', slide: 0 })); await sleep(500);
  console.table(report);
  console.log('ALL OK:', report.every(r => r.ok && r.revealedToParticipant && r.resetOk), '| back on slide', A.last('state').slide + 1);
  process.exit(0);
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
