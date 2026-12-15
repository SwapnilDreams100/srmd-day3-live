// Draws one slide from deck.json into a container, scaled to fit. Shared by all three views.
(function () {
  const FONTS = { 'Georgia': "Georgia, 'Times New Roman', serif", 'Arial': "Arial, Helvetica, sans-serif", 'Courier New': "'Courier New', ui-monospace, monospace" };
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function boxEl(e) {
    const d = document.createElement('div');
    d.className = 'el';
    Object.assign(d.style, { left: e.x + 'in', top: e.y + 'in', width: e.w + 'in', height: e.h + 'in' });
    if (e.fill) d.style.background = e.fill;
    if (e.stroke) d.style.border = `${(e.sw || 1)}pt ${e.dash ? 'dashed' : 'solid'} ${e.stroke}`;
    if (e.shape === 'oval') d.style.borderRadius = '50%';
    else if (e.shape === 'round') d.style.borderRadius = `${Math.min(e.w, e.h) * (e.rad ?? 0.1)}in`;
    if (e.p) {
      d.classList.add('tx', 'va-' + (e.va || 't'));
      d.innerHTML = e.p.map(p => {
        const ls = p.ls ? `line-height:${p.ls * 1.2}` : '';
        const runs = p.r.map(r => {
          const st = [r.sz ? `font-size:${r.sz}pt` : '', r.b ? 'font-weight:700' : '', r.i ? 'font-style:italic' : '', r.c ? `color:${r.c}` : '', r.f ? `font-family:${FONTS[r.f] || r.f}` : ''].filter(Boolean).join(';');
          return `<span style="${st}">${esc(r.s).replace(/\n/g, '<br>')}</span>`;
        }).join('') || '&nbsp;';
        return `<p style="text-align:${({ l: 'left', c: 'center', r: 'right' })[p.a] || 'left'};margin:0 0 ${p.sa || 0}pt;${ls}">${runs}</p>`;
      }).join('');
    }
    return d;
  }
  function render(slide, W, H, host) {
    host.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'stage';
    Object.assign(stage.style, { width: W + 'in', height: H + 'in', background: slide.bg || '#F8F4EC' });
    let svg = null;
    for (const e of slide.els) {
      if (e.t === 'img') {
        const im = document.createElement('img');
        im.className = 'el'; im.src = e.src; im.alt = ''; im.loading = 'lazy';
        Object.assign(im.style, { left: e.x + 'in', top: e.y + 'in', width: e.w + 'in', height: e.h + 'in' });
        stage.appendChild(im);
      } else if (e.t === 'line') {
        if (!svg) {
          svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.classList.add('lines');
          stage.appendChild(svg);
        }
        const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        l.setAttribute('x1', e.bx ?? e.x); l.setAttribute('y1', e.by ?? e.y);
        l.setAttribute('x2', e.ex ?? (e.x + e.w)); l.setAttribute('y2', e.ey ?? (e.y + e.h));
        l.setAttribute('stroke', e.c || '#9A968F'); l.setAttribute('stroke-width', (e.lw || 1.5) / 72);
        svg.appendChild(l);
      } else if (e.t === 'table') {
        const d = document.createElement('div'); d.className = 'el tbl';
        Object.assign(d.style, { left: e.x + 'in', top: e.y + 'in', width: e.w + 'in', height: e.h + 'in' });
        const cellHtml = (c, i) => { const o = typeof c === 'string' ? { s: c } : c; const tag = i ? 'td' : 'th';
          const st = [o.bg ? `background:${o.bg}` : '', o.c ? `color:${o.c}` : '', o.sz ? `font-size:${o.sz}pt` : '', o.b ? 'font-weight:700' : ''].filter(Boolean).join(';');
          return `<${tag} style="${st}">${esc(o.s)}</${tag}>`; };
        d.innerHTML = '<table>' + e.rows.map((r, i) => '<tr>' + r.map(c => cellHtml(c, i)).join('') + '</tr>').join('') + '</table>';
        stage.appendChild(d);
      } else {
        stage.appendChild(boxEl(e));
      }
    }
    host.appendChild(stage);
    fit(host);
    return stage;
  }
  // ---- live poll results drawn onto the slide's own option tiles ----
  const norm = o => String(o).replace(/^[^\p{L}\p{N}]+/u, '').replace(/^[A-D] · /, '').trim();
  function tileFor(slide, label) {
    // the text box whose first line is the option label, and the filled card it sits on
    const want = norm(label);
    const txt = slide.els.find(e => e.p && e.p.map(p => p.r.map(r => r.s).join('')).join('\n').split('\n')[0].trim() === want);
    if (!txt) return null;
    const cx = txt.x + txt.w / 2, cy = txt.y + txt.h / 2;
    const cards = slide.els.filter(e => e.t === 'box' && !e.p && (e.fill || e.stroke) && e.w > 1 && e.h > 1 &&
      cx >= e.x && cx <= e.x + e.w && cy >= e.y && cy <= e.y + e.h);
    cards.sort((a, b) => a.w * a.h - b.w * b.h);
    return cards[0] || null;
  }
  function overlay(stage, slide, poll) {
    stage.querySelectorAll('.pv-ov').forEach(n => n.remove());
    if (!poll || poll.type === 'text' || !(poll.open || poll.reveal)) return;
    const r = poll.result || {}, n = r.count || 0, counts = r.counts || [];
    const max = Math.max(1, ...counts);
    poll.options.forEach((label, i) => {
      const t = tileFor(slide, label); if (!t) return;
      const c = counts[i] || 0, pct = n ? Math.round(100 * c / n) : 0;
      const right = poll.reveal && poll.type === 'quiz' && poll.answer === i;
      const box = document.createElement('div');
      box.className = 'pv-ov' + (right ? ' right' : '') + (poll.reveal ? ' rev' : '');
      Object.assign(box.style, { left: t.x + 'in', top: t.y + 'in', width: t.w + 'in', height: t.h + 'in' });
      const barH = poll.reveal ? Math.max(0.03, 0.09 * (c / max)) : 0;   // a strip along the bottom edge, so tile text stays readable
      box.innerHTML = `<i class="pv-bar" style="height:${barH * t.h}in"></i>` +
        (poll.reveal ? `<b class="pv-n">${pct}%<small>${c} ${c === 1 ? 'vote' : 'votes'}</small></b>` : '');
      stage.appendChild(box);
      if (poll.reveal) placeBadge(stage, box);
    });
    const tag = document.createElement('div');
    tag.className = 'pv-ov pv-tag';
    tag.textContent = poll.open ? `● Live · ${n} ${n === 1 ? 'vote' : 'votes'}` : `Results · ${n} ${n === 1 ? 'vote' : 'votes'}`;
    stage.appendChild(tag);
  }
  // Put the result badge in whichever corner of the tile has no visible text under it.
  function placeBadge(stage, box) {
    const badge = box.querySelector('.pv-n'); if (!badge) return;
    const scale = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
    const tile = box.getBoundingClientRect();
    const words = [];
    stage.querySelectorAll('.tx').forEach(t => {
      const r = document.createRange(); r.selectNodeContents(t);
      for (const q of r.getClientRects()) if (q.width > 1 && q.right > tile.left && q.left < tile.right && q.bottom > tile.top && q.top < tile.bottom) words.push(q);
    });
    const bw = badge.offsetWidth * scale, bh = badge.offsetHeight * scale, pad = 6 * scale;
    const spots = [['right', 'top'], ['right', 'bottom'], ['left', 'bottom'], ['left', 'top']];
    let best = spots[0], bestHit = Infinity;
    for (const [h, v] of spots) {
      const L = h === 'right' ? tile.right - pad - bw : tile.left + pad, T = v === 'top' ? tile.top + pad : tile.bottom - pad - bh - 10 * scale;
      let hit = 0;
      for (const q of words) { const ix = Math.min(L + bw, q.right) - Math.max(L, q.left), iy = Math.min(T + bh, q.bottom) - Math.max(T, q.top); if (ix > 0 && iy > 0) hit += ix * iy; }
      if (hit < bestHit) { bestHit = hit; best = [h, v]; if (hit === 0) break; }
    }
    Object.assign(badge.style, { top: 'auto', bottom: 'auto', left: 'auto', right: 'auto' });
    badge.style[best[0]] = '.1in';
    badge.style[best[1]] = best[1] === 'bottom' ? '.16in' : '.1in';
    if (bestHit) {   // no clear corner (small tiles): sit just below the tile instead
      Object.assign(badge.style, { top: 'auto', bottom: 'auto', left: '50%', right: 'auto' });
      badge.classList.add('below');
      box.style.overflow = 'visible';
      badge.style.top = (box.offsetHeight + 4) + 'px';
    }
    badge.dataset.spot = bestHit ? 'below' : best.join('-');
  }
  function fit(host) {
    const stage = host.querySelector('.stage'); if (!stage) return;
    const ppi = 96, w = stage.offsetWidth || 1, h = stage.offsetHeight || 1;
    const s = Math.min(host.clientWidth / w, host.clientHeight / h);
    stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  }
  window.Deck = { render, fit, overlay };
})();
