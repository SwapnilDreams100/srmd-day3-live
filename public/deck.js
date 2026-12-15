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
  function fit(host) {
    const stage = host.querySelector('.stage'); if (!stage) return;
    const ppi = 96, w = stage.offsetWidth || 1, h = stage.offsetHeight || 1;
    const s = Math.min(host.clientWidth / w, host.clientHeight / h);
    stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  }
  window.Deck = { render, fit };
})();
