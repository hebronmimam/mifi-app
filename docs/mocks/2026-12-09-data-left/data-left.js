/*
  Data balance mock. Loads after the real app.js (with dev.js standing in for the phone) and adds one direction:
    ?d=before | a | b | c      Today, A Band on Now, B Bundles in USSD, C Daily budget
    ?s=fresh | est | little | unread | router
    ?scr=app | shade           the app, or the phone's notification shade
  The engine is the same in every direction: the balance code a few times a day, the box's own byte count between
  replies, and the user's own figures when a reply can't be read. Everything here is made up.
*/
(() => {
  const { S, fmt, esc, $, val, tog, openSheet, closeSheet, toast, haptic, what, reading, status, isRouter, devName, nav } = window.__app;
  const Q = new URLSearchParams(location.search);
  const D = Q.get('d') || 'a', SCR = Q.get('scr') || 'app';
  let ST = Q.get('s') || 'est';
  const GB = 1e9, HR = 36e5, DAY = 864e5, now = Date.now();
  const day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const tstr = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const dstr = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const days = t => Math.max(0, Math.round((t - day0) / DAY));
  const inDays = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
  const g = b => fmt(b);
  const code = () => (S.ui && S.ui.ussd) || '*323*4#';

  // ---------- the engine's state ----------
  const expires = day0.getTime() + 13 * DAY - 1;          // end of the day, 12 days from now
  const PACE = 0.9 * GB;                                 // average a day over the last 7 days
  const base = {
    fresh:  { said: 8.4, at: now - 2 * 6e4, since: 0 },
    est:    { said: 8.4, at: now - 6 * HR - 18 * 6e4, since: 0.6 },
    little: { said: 1.2, at: now - 3 * HR, since: 0.3 },
    unread: { said: null, at: now - 40 * 6e4, since: 0 },
    router: { said: 8.4, at: now - 6 * HR - 18 * 6e4, since: 0.6 },
  };
  const M = { ...base[ST], manual: null, alert: true };
  const bundles = () => [
    { name: 'Night', note: 'Only 12 am to 5 am', left: 1.5 * GB, ends: day0.getTime() + DAY + 5 * HR, said: true },
    { name: 'Social', note: 'WhatsApp, Instagram, TikTok, Facebook', left: 2 * GB, ends: day0.getTime() + 5 * DAY + 23.99 * HR, said: true },
    { name: 'Main', note: 'Everything else', left: left(), ends: M.manual ? M.manual.ends : expires, main: true },
  ];
  const REPLY = 'Data balance: Main 8.40GB exp ' + dstr(expires) + '. Night 1.50GB (12am-5am) exp ' + dstr(day0.getTime() + DAY) + ' 05:00. Social 2.00GB exp ' + dstr(day0.getTime() + 6 * DAY) + '.';
  const MENU = 'Data services\n1. Data balance\n2. Buy data\n3. Gift data\n4. Borrow data\n0. Exit';

  const known = () => M.said != null || !!M.manual;
  function left() {
    if (M.manual) return Math.max(0, M.manual.left - M.since * GB);
    if (M.said == null) return null;
    return Math.max(0, (M.said - M.since) * GB);
  }
  const ends = () => M.manual ? M.manual.ends : expires;
  const low = () => known() && left() < 1 * GB;
  const runOut = () => now + left() / PACE * DAY;
  const lasts = () => runOut() >= ends();
  const estimated = () => M.manual || M.since > 0;
  const src = () => !known() ? 'Not read yet'
    : M.manual ? `Your figure from ${dstr(M.manual.at)}, counted since`
    : estimated() ? `Estimated, checked at ${tstr(M.at)}` : `Checked at ${tstr(M.at)}`;
  const forecast = () => {
    if (!known()) return 'The network’s reply couldn’t be read. Tap to answer it or enter your own figure.';
    const n = days(runOut());
    if (lasts()) return `At your pace it lasts until it expires on ${dstr(ends())}.`;
    if (n <= 1) return `Could run out ${inDays(n)} at your pace.`;
    return `At your pace it runs out around ${dstr(runOut())}, ${days(ends()) - n} days before it expires.`;
  };
  const budget = () => {                     // set at the start of the day, so it holds steady while you use data
    const atDayStart = left() + todayUsed();
    return atDayStart / Math.max(1, days(ends()) + 1);
  };
  const todayUsed = () => (ST === 'little' ? 0.4 : 0.45) * GB;

  // ---------- the sheet: same in every direction ----------
  function sheet() {
    const w = what();
    if (!known()) return openSheet(`<h3 class="scr">Data balance</h3>
      <p class="mute">The network answered ${esc(code())} with a menu, so the app couldn’t read a figure from it.</p>
      <div class="ussd-out dl-reply">${esc(MENU)}</div>
      <div class="sheet-actions"><button class="btn" data-dl="answer">Answer 1, Data balance</button><button class="btn ghost one" data-dl="own">Enter it myself</button></div>
      <p class="mp-note">The app remembers that this network needs a 1 and sends it next time on its own.</p>`);
    const b = bundles();
    openSheet(`<h3 class="scr">Data balance</h3>
      <div class="dl-big${low() ? ' low' : ''}"><b class="num">${estimated() ? '~' : ''}${g(left())}</b><span>left on your main bundle${estimated() ? ', estimated' : ''}</span></div>
      <div class="list">
        ${M.manual ? val('You entered', g(M.manual.left), `On ${dstr(M.manual.at)}`) : val('Network said', g(M.said * GB), `At ${tstr(M.at)}, from ${esc(code())}`)}
        ${val('Used since', g(M.since * GB), `Counted by the ${w}`)}
        ${val('Expires', dstr(ends()), inDays(days(ends())).replace(/^./, c => c.toUpperCase()))}
        ${val('At your pace', `${g(PACE)} a day`, lasts() ? 'Lasts until it expires' : `Runs out around ${dstr(runOut())}`)}
      </div>
      ${D === 'b' ? '' : `<p class="mp-note">${b.length - 1} more bundles: ${b.filter(x => !x.main).map(x => `${x.name} ${g(x.left)}`).join(', ')}.</p>`}
      ${M.manual ? '' : `<div class="sec">The network’s last reply</div><div class="ussd-out dl-reply">${esc(REPLY)}</div>`}
      <div class="list">${tog('Alert when it’s low', 'At 1 GB left, and the day before a bundle expires', M.alert, 'alert', 'dltog')}</div>
      <div class="sheet-actions"><button class="btn" data-dl="check">Check now</button><button class="btn ghost" data-dl="own">Enter it myself</button></div>
      <p class="mp-note">The app sends ${esc(code())} from the ${w} about 4 times a day. Between replies it counts what the ${w} uses, so the figure is an estimate until the next reply.</p>`);
  }
  function ownSheet() {
    const v = M.manual ? (M.manual.left / GB).toFixed(1) : '';
    const e = new Date(M.manual ? M.manual.ends : expires), d = `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, '0')}-${String(e.getDate()).padStart(2, '0')}`;
    openSheet(`<h3 class="scr">Enter it yourself</h3>
      <p class="mute">Use what your network last told you. The app counts down from here and uses the network’s reply again when it can read one.</p>
      <div class="field"><label for="dl-left">Data left now, in GB</label><input id="dl-left" name="dlleft" inputmode="decimal" autocomplete="off" placeholder="8.4" value="${v}"></div>
      <div class="field"><label for="dl-ends">It expires on</label><input id="dl-ends" name="dlends" type="date" value="${d}"></div>
      <p class="dl-err" data-dlerr role="alert" hidden></p>
      <div class="sheet-actions"><button class="btn ghost" data-act="no">Cancel</button><button class="btn" data-dl="save">Save</button></div>`);
  }

  async function check(btn) {
    btn.classList.add('busy'); btn.textContent = 'Checking…';
    await new Promise(r => setTimeout(r, 1400));
    const was = left();
    M.said = known() && was != null ? Math.round(was / GB * 10) / 10 - 0.1 : 8.4; M.at = Date.now(); M.since = 0; M.manual = null;
    if (ST === 'unread' || ST === 'est' || ST === 'router') ST = 'fresh';
    closeSheet(); paint(); toast(`Data balance updated: ${g(left())} left`, 'confirm'); haptic('confirm');
  }

  // ---------- A: a band on Now ----------
  function band() {
    const pad = $('[data-screen="now"] .stat3'); if (!pad) return;
    let el = $('[data-dlband]');
    if (!el) { el = document.createElement('button'); el.className = 'dl-band'; el.dataset.dlband = ''; el.dataset.dl = 'open'; pad.after(el); }
    const pct = known() ? Math.min(100, left() / (20 * GB) * 100) : 0;
    el.classList.toggle('low', low());
    el.innerHTML = `<span class="dl-h"><span>Data balance</span><span>${src()}</span></span>
      <span class="dl-n"><b class="num">${known() ? (estimated() ? '~' : '') + g(left()) : '—'}</b><small>${known() ? `left, expires ${dstr(ends())}` : 'not read yet'}</small></span>
      <i class="dl-bar" aria-hidden="true"><i style="width:${pct.toFixed(1)}%"></i></i>
      <span class="dl-f">${forecast()}</span>`;
    el.setAttribute('aria-label', `Data balance: ${known() ? g(left()) + ' left' : 'not read yet'}. ${forecast()}`);
  }

  // ---------- B: bundles at the top of USSD ----------
  function bundleList() {
    const box = $('[data-ussd]'); if (!box) return;
    $('[data-dlbundles]', box)?.remove();
    const el = document.createElement('div'); el.dataset.dlbundles = '';
    if (!known()) {
      el.innerHTML = `<div class="sec">Data balance</div><button class="dl-band" data-dl="open"><span class="dl-h"><span>Your bundles</span><span>Not read yet</span></span><span class="dl-f">${forecast()}</span></button>`;
    } else {
      const b = bundles().sort((x, y) => x.ends - y.ends), first = b.find(x => x.left > 0);
      const soon = x => days(x.ends) <= 1;
      el.innerHTML = `<div class="sec dl-sec"><span>Your bundles</span><span>${src()}</span></div>
        <p class="dl-first">${soon(first) ? `Use ${first.name.toLowerCase()} data first: ${g(first.left)} ends ${days(first.ends) === 0 ? 'tonight' : first.name === 'Night' ? 'at 5 am' : 'tomorrow'}.` : `${g(b.reduce((a, x) => a + x.left, 0))} left across ${b.length} bundles.`}</p>
        <div class="list">${b.map(x => `<button class="li dl-bun${soon(x) ? ' soon' : ''}${x.main && low() ? ' low' : ''}" data-dl="open"><div class="t"><b>${x.name}</b><span>${x.note}. ${soon(x) ? 'Ends' : 'Expires'} ${soon(x) && x.name === 'Night' ? 'at 5 am' : dstr(x.ends)}${x.main && estimated() ? ', estimated' : ''}</span></div><span class="v num">${x.main && estimated() ? '~' : ''}${g(x.left)}</span></button>`).join('')}</div>
        <p class="mp-note">Main is counted down between checks. Night and social only change when the network replies, because the ${what()} can’t tell which bundle paid for what.</p>`;
    }
    const h = $('h3.scr', box); h ? h.after(el) : box.prepend(el);
  }

  // ---------- C: daily budget on Now ----------
  function daily() {
    const cell = $('[data-screen="now"] .stat3 > div:last-child'); if (!cell) return;
    const bd = known() ? budget() : null, used = todayUsed(), over = bd != null && used > bd;
    $('b', cell).textContent = g(used); $('span:last-child', cell).textContent = bd != null ? `of ${g(bd)}` : 'used';
    cell.classList.toggle('dl-over', over);
    let el = $('[data-dldays]');
    if (!el) { el = document.createElement('button'); el.className = 'dl-band'; el.dataset.dldays = ''; el.dataset.dl = 'open'; $('[data-screen="now"] .stat3').after(el); }
    if (!known()) { el.innerHTML = `<span class="dl-h"><span>Daily budget</span><span>Not read yet</span></span><span class="dl-f">${forecast()}</span>`; return; }
    // Past 8 days, today, and the days still to come at the budget.
    const past = [0.5, 0.8, 0.55, 0.45, 0.9, 0.6, 0.35, 0.7].map(x => x * GB), ahead = days(ends());
    const n = past.length + 1 + ahead, W = 342, H = 56, gap = 2, bw = (W - gap * (n - 1)) / n, mx = Math.max(...past, used, bd) * 1.05;
    const bar = (i, v, cls) => { const h = Math.max(2, v / mx * H); return `<rect class="${cls}" x="${(i * (bw + gap)).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="1"/>`; };
    let s = past.map((v, i) => bar(i, v, v > bd ? 'over' : 'used')).join('');
    s += bar(past.length, bd, 'goal') + bar(past.length, used, over ? 'over' : 'today');
    for (let i = 1; i <= ahead; i++) s += bar(past.length + i, bd, 'ahead');
    const yb = (H - bd / mx * H).toFixed(1);
    el.classList.toggle('low', low());
    el.innerHTML = `<span class="dl-h"><span>Daily budget</span><span>${src()}</span></span>
      <span class="dl-n"><b class="num">${g(bd)}</b><small>a day, ${estimated() ? '~' : ''}${g(left())} left for ${ahead + 1} days</small></span>
      <svg class="dl-strip" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Data used each day against the daily budget"><line x1="0" x2="${W}" y1="${yb}" y2="${yb}" class="line"/>${s}</svg>
      <span class="dl-axis"><span>Last 8 days</span><span>Today</span><span>${dstr(ends())}</span></span>
      <span class="dl-f">${over ? `Today is ${g(used - bd)} over. Tomorrow’s budget drops a little to make up for it.` : `${g(bd - used)} of today’s budget left. ${lasts() ? 'Keep to it and the data lasts until it expires.' : forecast()}`}</span>`;
  }

  // ---------- the notification shade ----------
  function shade() {
    if (SCR !== 'shade') return;
    let el = $('[data-dlshade]');
    if (!el) { el = document.createElement('div'); el.className = 'dl-shade'; el.dataset.dlshade = ''; document.body.append(el); }
    const r = reading(), w = what(), name = devName();
    const line = !known() ? 'Data balance not read yet'
      : D === 'c' ? `Today ${g(todayUsed())} of ${g(budget())}, ${estimated() ? '~' : ''}${g(left())} left`
      : D === 'b' ? `${estimated() ? '~' : ''}${g(left())} main, night ${g(1.5 * GB)} ends 5 am`
      : D === 'before' ? `${(status().clients || []).length} on the Wi-Fi`
      : `${estimated() ? '~' : ''}${g(left())} left, ${lasts() ? `expires ${dstr(ends())}` : `may run out ${dstr(runOut())}`}`;
    const card = (t, b, x = '', acts = '') => `<div class="dl-note"><div class="dl-app"><i></i>MiFi<span>${x}</span></div><b>${t}</b><p>${b}</p>${acts}</div>`;
    el.innerHTML = `<div class="dl-sb"><span class="num">${tstr(now)}</span><span>${new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span></div>
      ${card(isRouter() ? `${esc(name)}, online` : `${esc(name)} ${r.battery ?? '—'}%`, esc(line), 'now')}
      ${D !== 'before' && low() && M.alert ? card('Data may be low', `About ${g(left())} left on the ${w}. ${forecast()}`, '3 min ago', '<div class="dl-acts"><button data-dl="shadecheck">Check now</button><button data-dl="shadeclose">Dismiss</button></div>') : ''}
      ${D === 'b' && known() ? card('Night data ends at 5 am', `${g(1.5 * GB)} of night data is left. It only works from 12 am.`, '1 h ago') : ''}
      <button class="dl-shut" data-dl="shadeclose">Close the shade</button>`;
  }

  function paint() {
    document.documentElement.dataset.dlstate = low() ? 'little' : ST;
    if (D === 'a') band();
    if (D === 'c') daily();
    if (D === 'b' && S.tab === 'ussd') bundleList();
    shade();
  }

  // Run after the app's own paints, so the additions survive every redraw.
  window.__app.after('paintNow', () => { try { if (D === 'a' || D === 'c') paint(); } catch (e) { console.error(e); } });
  window.__app.after('renderUssd', () => { try { if (D === 'b') bundleList(); } catch (e) { console.error(e); } });

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-dl], [data-dltog]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.dataset.dltog) { M.alert = t.getAttribute('aria-checked') !== 'true'; t.setAttribute('aria-checked', M.alert); haptic('tick'); return toast(M.alert ? 'Low data alerts on' : 'Low data alerts off', 'confirm'); }
    const k = t.dataset.dl;
    if (k === 'open') return sheet();
    if (k === 'own') return ownSheet();
    if (k === 'check') return check(t);
    if (k === 'answer') { t.classList.add('busy'); t.textContent = 'Sending 1…'; return setTimeout(() => { M.said = 8.4; M.at = Date.now(); M.since = 0; ST = 'fresh'; closeSheet(); paint(); toast(`Data balance read: ${g(left())} left`, 'confirm'); }, 1200); }
    if (k === 'save') {
      const v = parseFloat(($('#dl-left').value || '').replace(',', '.')), d = $('#dl-ends').value, err = $('[data-dlerr]');
      const bad = !(v >= 0 && v < 2000) ? 'Enter the data left as a number of GB, like 8.4.' : !d ? 'Pick the day it expires.' : new Date(d + 'T00:00').getTime() < day0.getTime() ? 'That day has passed. Pick the day it expires.' : '';
      if (bad) { err.textContent = bad; err.hidden = false; return; }
      M.manual = { left: v * GB, ends: new Date(d + 'T00:00').getTime() + DAY - 1, at: Date.now() }; M.since = 0;
      closeSheet(); paint(); return toast('Saved. The app counts down from here.', 'confirm');
    }
    if (k === 'shadecheck') { $('[data-dlshade]')?.remove(); return sheet(); }
    if (k === 'shadeclose') return $('[data-dlshade]')?.remove();
  }, true);

  // Open on the screen each direction lives on.
  addEventListener('load', () => setTimeout(() => {
    if (D === 'b' || D === 'before') nav('ussd');
    paint();
  }, 400));
})();
