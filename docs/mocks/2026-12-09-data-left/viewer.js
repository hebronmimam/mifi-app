/* One-screen mock viewer. index.html sets window.MOCK:
     frame: the page to show ('frame.html'); rows: [{ k, label, def, opts: [[value, label], ...], frame: true|false }];
     pick: the direction the owner picked (gets "your pick"); notes: { <direction>: { name, how, gives, costs } };
     same: [html, ...] true in every direction.
   Rows with frame !== false go into the page's query; 'view' picks phone or desktop size. State lives in the #hash. */
(() => {
  const M = window.MOCK;
  const S = Object.fromEntries(M.rows.map((r) => [r.k, r.def]));
  for (const [k, v] of new URLSearchParams(location.hash.slice(1))) {
    const r = M.rows.find((x) => x.k === k);
    if (r && r.opts.some(([o]) => o === v)) S[k] = v;
  }

  const stage = document.createElement('main');
  stage.className = 'mv-stage';
  stage.setAttribute('data-mock-area', '');
  const frame = document.createElement('iframe');
  stage.append(frame);
  const pill = document.createElement('div');
  pill.className = 'mock-pill';
  pill.setAttribute('role', 'group');
  pill.setAttribute('aria-label', 'Mock options');
  pill.setAttribute('data-mock-area', '');
  const sheet = document.createElement('aside');
  sheet.className = 'mock-sheet';
  sheet.hidden = true;
  sheet.setAttribute('aria-labelledby', 'mock-sheet-title');
  sheet.setAttribute('data-mock-area', '');
  document.body.append(stage, pill, sheet);

  const dirRow = M.rows[0];
  const label = (r, v) => (r.opts.find(([o]) => o === v) || [, v])[1];

  function fit() {
    stage.style.paddingInlineStart = '';
    if ((S.view || 'phone') !== 'phone') { frame.style.transform = ''; return; }
    const s = Math.min(1, (innerHeight - 32) / 844, (innerWidth - 32) / 390);
    frame.style.transform = `scale(${s})`;
    // Keep the phone clear of the options pill when the screen has room for both.
    const side = pill.getBoundingClientRect().right + 16;
    if (innerWidth - side >= 390 * s + 32) stage.style.paddingInlineStart = `${side}px`;
  }
  function load() {
    const q = new URLSearchParams();
    M.rows.forEach((r) => { if (r.frame !== false) q.set(r.k, S[r.k]); });
    frame.src = `${M.frame}?${q}`;
    frame.title = `${label(dirRow, S[dirRow.k])}, ${'phone'} size`;
    stage.dataset.view = S.view || 'phone';
    history.replaceState(null, '', `#${new URLSearchParams(S)}`);
    fit();
  }
  function drawPill() {
    const folded = 'folded' in pill.dataset;
    pill.innerHTML = M.rows.map((r) => `<div class="mock-row"><b>${r.label}</b>${r.opts.map(([v, l]) =>
      `<button type="button" data-k="${r.k}" data-v="${v}" aria-pressed="${S[r.k] === v}">${l}${r === dirRow && v === M.pick ? ' ✓ your pick' : ''}</button>`).join('')}</div>`).join('') +
      `<div class="mock-row mock-row--fold">${folded ? '' : '<button type="button" data-notes>How it works &amp; costs</button>'}<button type="button" class="mock-quiet" data-fold aria-expanded="${!folded}">${folded ? 'Mock options' : 'Hide options'}</button></div>`;
  }
  function drawSheet() {
    const n = M.notes[S[dirRow.k]] || {};
    sheet.innerHTML = `<button type="button" data-close>Close</button><h2 id="mock-sheet-title">${n.name || ''}</h2>` +
      (n.how ? `<p>${n.how}</p>` : '') + (n.gives ? `<p><strong>Gives:</strong> ${n.gives}</p>` : '') + (n.costs ? `<p><strong>Costs:</strong> ${n.costs}</p>` : '') +
      (M.same ? `<h3>The same in every direction</h3><ul>${M.same.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
  }

  pill.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) {
      S[b.dataset.k] = b.dataset.v;
      drawPill(); if (!sheet.hidden) drawSheet(); load();
      pill.querySelector(`[data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`)?.focus();
    } else if ('notes' in b.dataset) {
      drawSheet(); sheet.hidden = false; sheet.querySelector('[data-close]').focus();
    } else if ('fold' in b.dataset) {
      if ('folded' in pill.dataset) delete pill.dataset.folded; else pill.dataset.folded = '';
      drawPill(); fit(); pill.querySelector('[data-fold]').focus();
    }
  });
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) { sheet.hidden = true; pill.querySelector('[data-notes]')?.focus(); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { sheet.hidden = true; pill.querySelector('[data-notes]')?.focus(); } });
  addEventListener('resize', fit);
  // A phone draws its scrollbar over the page, so the phone frame hides the desktop one and is 390 wide inside.
  frame.addEventListener('load', () => {
    try { frame.contentDocument.documentElement.style.scrollbarWidth = 'none'; } catch (e) { /* another origin */ }
  });

  drawPill();
  load();
})();
