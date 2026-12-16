// Shared client: loads the deck (presenter key needed), opens the socket, reconnects, and gives each browser a stable id.
(function () {
  const id = (() => { try { let v = localStorage.getItem('d3id'); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('d3id', v); } return v; } catch { return Math.random().toString(36).slice(2); } })();
  let ws, handlers = [], hello = {}, queue = [];
  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => { ws.send(JSON.stringify({ type: 'hello', id, ...hello })); queue.splice(0).forEach(m => ws.send(m)); handlers.forEach(h => h({ type: 'conn', ok: true })); };
    ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch { return; } handlers.forEach(h => h(m)); };
    ws.onclose = () => { handlers.forEach(h => h({ type: 'conn', ok: false })); setTimeout(connect, 1500); };
  }
  window.Live = {
    id,
    start(opts) { hello = opts || {}; connect(); },
    on(fn) { handlers.push(fn); },
    send(m) { const s = JSON.stringify(m); if (ws && ws.readyState === 1) ws.send(s); else queue.push(s); },
    key: new URLSearchParams(location.search).get('key') || '',
    loadDeck() { return fetch('/deck.json?key=' + encodeURIComponent(this.key), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('key'); return r.json(); }); },
  };
})();
