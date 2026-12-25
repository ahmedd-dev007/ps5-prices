'use strict';
// This page holds no key and no data. The private link is given once and stays on the phone.
const $ = i => document.getElementById(i), IMG = 'https://image.api.playstation.com/';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------- Connection ----------
function readLink(text) {
  const m = String(text).match(/#s=([\w-]{20,120})&k=([\w-]{40,80})/);
  return m ? { s: m[1], k: m[2] } : null;
}
let link = readLink(location.hash) || store.get('link');
if (link) store.set('link', link);
async function call(fn, ...args) {
  // text/plain keeps this a simple request, which is the only kind Google Apps Script answers from another site
  let r;
  try { r = await fetch(`https://script.google.com/macros/s/${link.s}/exec`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ k: link.k, fn, args }), credentials: 'omit' }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  let j; try { j = await r.json(); } catch { throw new Error('Google did not answer. Try again in a minute.'); }
  if (j.err) throw new Error(j.err);
  return j.ok;
}

// ---------- Text ----------
const usd = r => r.u ? '$' + r.u.toFixed(2) : 'Free';
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const plusText = p => ({ month: 'Free this month with PS Plus', extra: 'Included in PS Plus Extra', premium: 'Included in PS Plus Premium', ea: 'Included in EA Play' }[p.k] || '');
function lowText(g, m) {
  const l = g.low; if (!l || !m || !m.u) return null;
  const n = +m.t.replace(/[^\d,]/g, '').replace(',', '.'), was = m.o ? n / (1 - m.o / 100) : n;
  if (l.p >= was * .98) return null;
  if (n <= l.p + .01) return ['Lowest price ever in France right now', true];
  return [`Lowest ever in France: €${l.p.toFixed(2).replace('.', ',')} on ${new Date(l.d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`, false];
}
function shade(c) { // same hue as the cover, dark enough for white text
  const hi = Math.max(...c, .001), s = (hi - Math.min(...c)) / hi, goal = s < .08 ? s : Math.min(.72, Math.max(.45, s)), v = .46 - .16 * (.3 * c[0] + .59 * c[1] + .11 * c[2]) / hi;
  return c.map(x => Math.round(255 * (s < .001 ? .24 : v * (1 - (1 - x / hi) / s * goal)))).join(',');
}
function mainColor(px) {
  const S = Array.from({ length: 24 }, () => [0, 0, 0, 0]); let n = 0, L = 0;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, hi = Math.max(r, g, b), d = hi - Math.min(r, g, b); n++; L += hi;
    if (hi < .15 || d / Math.max(hi, .001) < .25) continue;
    let h = hi === r ? (g - b) / d : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; if (h < 0) h += 6;
    const t = S[Math.floor(h * 4) % 24]; t[0] += r * d; t[1] += g * d; t[2] += b * d; t[3] += d;
  }
  let top = -1, at = 0; for (let i = 0; i < 24; i++) { const v = S[i][3] + .5 * (S[(i + 1) % 24][3] + S[(i + 23) % 24][3]); if (v > top) { top = v; at = i; } }
  const s = S[at]; if (s[3] < n * .012) { const q = Math.min(.5, L / n); return [q, q, q]; }
  return [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
}
const asked = {};
function tint(g) {
  if (g.tint || asked[g.id]) return; asked[g.id] = 1;
  call('cover', g.id).then(u => {
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(u)) return;
    const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 48, 48);
      g.tint = mainColor(x.getImageData(0, 0, 48, 48).data); keep(); draw(); call('tint', g.id, g.tint).catch(() => {});
    }; im.src = u;
  }).catch(() => {});
}

// ---------- Hours to finish ----------
const hrs = n => n < 1 ? Math.round(n * 60) + ' min' : (n % 1 ? Math.floor(n) + '½' : n) + (n === 1 ? ' hour' : ' hours');
function hoursText(h) { if (!h) return ''; const s = h[0] || h[1]; if (!s && !h[2]) return `About ${hrs(h[3])} of play`; return s ? hrs(s) + ' to finish' + (h[2] > s ? `, ${hrs(h[2]).replace(/ hours?$/, '')} for everything` : '') : hrs(h[2]) + ' for everything'; }
let hoursBusy = false;
async function loadHours() { // fills in games that have none yet, one at a time
  if (hoursBusy) return; hoursBusy = true;
  for (const id of data.games.filter(g => !g.hoursAt || Date.now() - g.hoursAt > (g.hours ? 2592e6 : 2592e5)).map(g => g.id)) {
    try { const r = JSON.parse(await call('hours', String(id))), g = data.games.find(x => x.id === id); if (g) { const was = hoursText(g.hours); Object.assign(g, r); keep(); if (hoursText(g.hours) !== was) draw(); } } catch { break; }
  }
  hoursBusy = false;
}

// ---------- Play time and trophies ----------
// Your Google script reads these through a spare PlayStation account. This phone only gets the numbers.
const playOf = id => data.play && data.play.on && data.play.g[id];
const playTime = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? h + 'h' + (m % 60 ? ` ${m % 60}m` : '') : m + 'm'; };
function playText(g) { const p = playOf(g.id); return p ? playTime(p.s) + ' played' + (p.t ? `, ${p.t[0]}/${p.t[1]} trophies` : '') : ''; }
const playBad = () => ({ signin: 'Play time has stopped. Connect the spare account again.', privacy: 'The spare account can no longer see your games. Check who can see your gaming history.' }[data.play && data.play.err] || '');
function gotPlay(r) { data.play = JSON.parse(r); keep(); draw(); }
function playSheet() {
  const i = el('input', 'find'), m = el('div', 'err'), go = btn('Connect', 'go', async () => {
    if (!/[A-Za-z0-9]{64}/.test(i.value)) { m.textContent = 'That is not the whole code. It is 64 letters and numbers.'; return; }
    go.disabled = true; go.textContent = 'Connecting...'; m.textContent = '';
    try { gotPlay(await call('play', { code: i.value })); i.value = ''; close(); say('Connected. Play time and trophies now update by themselves.'); loadLib(true); } catch (e) { m.textContent = e.message; go.disabled = false; go.textContent = 'Connect'; }
  });
  i.type = 'password'; i.autocomplete = 'off'; i.placeholder = 'Paste the code'; i.setAttribute('aria-label', 'Code from the spare account');
  open(el('h2', '', 'Connect play time'), el('div', 'dim', 'Use your spare PlayStation account, never your main one. In a browser where the spare account is signed in, open the code page, copy the code after npsso and paste it here. The code itself is not saved.'), i, m, go, btn('Copy the address of the code page', '', async e => { try { await navigator.clipboard.writeText('https://ca.account.sony.com/api/v1/ssocookie'); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Not copied'; } }));
}
function playCard() { // shown only while something needs doing
  if (!data.play || (data.play.on && !playBad())) return null;
  const c = el('div', 'note ask'), k = el('button', 'on', 'Connect'); k.onclick = playSheet; c.append(el('div', '', playBad() || 'Show your real play time and trophies on the games you own.'), k); return c;
}

// ---------- My games: everything you have played ----------
let lib = store.get('lib') || { on: false, list: [] }, libBusy = false, libAt = 0, libErr = '', libSort = store.get('libSort') || 'new';
const CUP = '<svg viewBox="0 0 24 24"><path d="M7 3h10v2h4v3a5 5 0 0 1-4.600 5A5.500 5.500 0 0 1 13 15.900V18h3.500v3h-9v-3H11v-2.100A5.500 5.500 0 0 1 7.600 13 5 5 0 0 1 3 8V5h4zM5 7v1a3 3 0 0 0 2 2.800V7zm14 0h-2v3.800A3 3 0 0 0 19 8z"/></svg>';
function ago(t) { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? d + ' days ago' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
function drawPlayed() {
  const b = $('playedBody'), top = $('played').scrollTop; b.textContent = '';
  if (libErr) b.append(el('div', 'note err', libErr));
  if (!lib.on) { if (libBusy || !link) return; const c = el('div', 'note ask'), k = el('button', 'on', 'Connect'); k.onclick = playSheet; c.append(el('div', '', 'See every game you have played, with its play time and trophies. You connect once, not for each game.'), k); b.append(c); return; }
  const bad = { signin: 'Play time has stopped. Connect the spare account again.', privacy: 'The spare account can no longer see your games. Check who can see your gaming history.' }[lib.err];
  if (bad) { const c = el('div', 'note ask'), k = el('button', 'on', 'Connect'); k.onclick = playSheet; c.append(el('div', '', bad), k); b.append(c); }
  if (!lib.list.length) { b.append(el('div', 'empty', libBusy ? 'Loading your games...' : 'No games yet. They appear within an hour.')); return; }
  const c = el('div', 'card sum'), box = (n, t) => { const d = el('div'); d.append(el('div', 'big', n), el('div', 's', t)); c.append(d); }, L = lib.list, sum = f => L.reduce((n, g) => n + f(g), 0);
  box(L.length, L.length === 1 ? 'game' : 'games'); box(Math.round(sum(g => g.s) / 3600).toLocaleString('en-GB'), 'hours'); box(sum(g => g.t ? g.t[0] : 0).toLocaleString('en-GB'), 'trophies'); b.append(c);
  const S = el('div', 'sort'); for (const [k, t] of [['new', 'Recent'], ['most', 'Most played']]) { const x = el('button', '', t); x.setAttribute('aria-pressed', libSort === k); x.onclick = () => { libSort = k; store.set('libSort', k); drawPlayed(); }; S.append(x); } b.append(S);
  for (const g of [...L].sort((x, y) => libSort === 'most' ? y.s - x.s : y.l - x.l)) {
    const d = el('button', 'card g1'), n = el('div', 'in'), t = el('div', 'top'), h = el('div'), im = el('img'); im.alt = ''; im.loading = 'lazy'; im.onerror = () => im.removeAttribute('src'); if (g.i) im.src = IMG + g.i + '?w=180';
    h.append(el('div', 'name', g.n), el('div', 's', `${playTime(g.s)}, ${ago(g.l)}`)); t.append(im, h);
    if (g.t) { const q = el('div', 'cup' + (g.e && g.e[0] ? ' done' : '')); q.innerHTML = CUP; q.append(g.t.join('/')); q.setAttribute('aria-label', `${g.t[0]} of ${g.t[1]} trophies`); t.append(q); }
    n.append(t); d.append(n); d.onclick = () => playedSheet(g); b.append(d);
  }
  b.append(el('div', 'foot', lib.at ? 'Updated ' + new Date(lib.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')); $('played').scrollTop = top;
}
function playedSheet(g) {
  const P = [], pic = g.w || g.i; if (pic) { const a = el('div', 'banner'); a.style.backgroundImage = `url("${encodeURI(IMG + pic)}?w=1080")`; P.push(a); }
  const pr = el('div', 'pr'); pr.append(fact('Play time', playTime(g.s), ''), fact('Last played', ago(g.l).replace(/^./, x => x.toUpperCase()), ''));
  P.push(el('h2', '', g.n), pr);
  if (g.t && g.e) { const k = el('div', 'kinds'); ['Platinum', 'Gold', 'Silver', 'Bronze'].forEach((t, i) => { if (!g.d[i]) return; const d = el('div', 'k' + i); d.append(el('b', '', `${g.e[i]}/${g.d[i]}`), el('div', 's', t)); k.append(d); }); k.style.gridTemplateColumns = `repeat(${k.children.length},1fr)`; P.push(k, el('div', 'dim', `${g.t[0]} of ${g.t[1]} trophies`)); }
  else P.push(el('div', 'dim', g.z ? 'No trophies found for this game.' : 'Trophies appear within an hour.'));
  open(...P);
}
async function loadLib(now) {
  if (!link || libBusy || (!now && Date.now() - libAt < 300000)) return; libBusy = true; drawPlayed();
  try { lib = JSON.parse(await call('lib')); libErr = ''; libAt = Date.now(); store.set('lib', lib); } catch (e) { libErr = e.message; }
  libBusy = false; drawPlayed();
}

// ---------- Downloads ----------
// Your Mac reads the router and sends the progress through your Google script. This only shows it.
let dls = store.get('dls') || { items: [], mac: 0, note: '' }, dlAt = 0, dlBusy = 0;
const GB = 1073741824, dlOf = id => dls.items.find(d => d.id === String(id)), dlLive = () => dls.items.some(d => d.st !== 'done');
const gbText = b => { const g = b / GB; return g >= 10 ? Math.round(g) + ' GB' : g >= .95 ? g.toFixed(1) + ' GB' : Math.round(g * 1024) + ' MB'; };
const dlPart = d => d.st === 'done' ? 1 : d.gb && !d.late && d.st !== 'wait' ? Math.min(.99, d.got / (d.gb * GB)) : null;
const dlBig = d => { const p = dlPart(d); return d.st === 'done' ? 'Done' : p !== null ? Math.floor(p * 100) + '%' : d.st === 'wait' ? '' : gbText(d.got); };
function dlLeft(s) { const m = Math.max(1, Math.ceil(s / 60)); if (m < 60) return m + ' min left'; const h = Math.floor(m / 60), r = Math.floor(m % 60 / 5) * 5; return h >= 10 || !r ? h + ' h left' : `${h} h ${r} min left`; }
function dlLine(d) {
  const size = d.gb * GB, of = d.gb ? `${gbText(Math.min(d.got, size))} of ${gbText(size)}` : '', speed = d.bps ? (d.bps / 1048576).toFixed(1) + ' MB/s' : 'slowing down';
  if (d.st === 'wait') return 'Waiting for the PS5 to start' + (d.gb ? ', ' + gbText(size) : '');
  if (d.st === 'done') return 'Download finished';
  if (d.st === 'pause') return dlPart(d) !== null ? `Stopped at ${of}. Paused, or already finished.` : 'Stopped. Paused, or already finished.';
  if (d.late) return 'Counted since your Mac woke up, ' + speed;
  if (!d.gb) return 'Size not listed, ' + speed;
  if (d.got >= size * .99) return 'Almost done, ' + of;
  return [of, speed].concat(d.bps > 50000 ? dlLeft((size - d.got) / d.bps) : []).map(x => x.replace(/ /g, '\u00a0')).join(', ');
}
function dlNote() {
  if (!dlLive()) return ''; const now = Date.now();
  if (!dls.mac) return 'Set up downloads in PS5 Prices on your Mac to see the progress.';
  if (now - dls.mac > 300000) { const t = new Date(dls.mac); return `Your Mac is asleep or offline, so this stopped updating ${now - dls.mac < 72e6 ? 'at ' + t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : 'on ' + day(t)}. It catches up when the Mac wakes.`; }
  return { router: "Your Mac can't reach the router right now.", password: 'The router refused the sign-in. Check it in PS5 Prices on your Mac.' }[dls.note] || '';
}
function drawDl() {
  const b = $('dl'); b.textContent = ''; const t = dlNote();
  for (const d of [...dls.items].sort((a, c) => (a.st === 'done') - (c.st === 'done') || a.at - c.at)) {
    const c = el('div', 'card dl' + (d.st === 'done' ? ' fin' : '')), n = el('div', 'in'), top = el('div', 'top'), h = el('div'), im = el('img'), g = data.games.find(x => String(x.id) === d.id), col = g && g.tint || infos[d.id] && infos[d.id].tint, p = dlPart(d);
    if (col) { const a = el('div', 'art'), v = el('div', 'veil'), k = shade(col); c.style.background = `rgb(${k})`; if (d.img.startsWith(IMG)) a.style.backgroundImage = `url("${encodeURI(d.img)}?w=180")`; v.style.background = `rgba(${k},.6)`; c.append(a, v); }
    im.alt = ''; if (d.img.startsWith(IMG)) im.src = d.img + '?w=180'; h.append(el('div', 'name', d.name), el('div', 's', dlLine(d))); top.append(im, h); const big = dlBig(d); if (big) top.append(el('div', 'big', big));
    const bar = el('div', 'bar' + (p === null && d.st !== 'wait' ? ' run' : '')), f = el('i'); if (p !== null) f.style.width = p * 100 + '%'; bar.append(f); if (p !== null) { bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuenow', Math.floor(p * 100)); bar.setAttribute('aria-label', d.name); }
    n.append(top, bar); c.append(n); c.onclick = () => dlSheet(d.id); b.append(c);
  }
  if (t) { const x = el('div', 'note ask'); x.append(el('div', '', t)); if (!dls.mac) { const k = el('button', 'on', 'Copy link'); k.onclick = () => macLink(k); x.append(k); } b.append(x); }
}
async function dlCall(arg) {
  dlBusy++; try { const r = JSON.parse(await call('dl', arg || {})); if (dlBusy === 1) { dls = { items: r.items, mac: r.mac, note: r.note || '' }; store.set('dls', dls); dlAt = Date.now(); drawDl(); } } finally { dlBusy--; }
}
const dlDo = (arg, text) => { if (text) say(text); return dlCall(arg).catch(e => { say(e.message, 1); drawDl(); }); };
function follow(id, name, img, gb) { dlDo({ add: [{ id: String(id), name: name.slice(0, 200), img, gb: gb || 0 }] }, `${name} will show its progress once the PS5 starts downloading.`); }
async function macLink(b) { try { await navigator.clipboard.writeText(location.origin + location.pathname + `#s=${link.s}&k=${link.k}`); b.textContent = 'Copied'; } catch { b.textContent = 'Not copied'; } }
function dlAsk(id, fresh) { // a download that is already running: count on from what the PS5 shows
  const d = dlOf(id); if (!d) return; const i = el('input', 'find'), m = el('div', 'err'); i.type = 'text'; i.inputMode = 'decimal'; i.placeholder = 'For example 45'; i.setAttribute('aria-label', 'Percent shown on the PS5');
  open(el('h2', '', d.name), el('div', 'dim', 'What % does your PS5 show for it right now, under Downloads?'), i, m, btn('Save', 'go', () => { const v = parseFloat(i.value.replace(',', '.')); if (!(v > 0 && v <= 99)) { m.textContent = 'Type a number from 1 to 99.'; return; } close(); dlDo({ pos: [{ id, pct: v }] }); }), ...(fresh ? [btn("It hasn't started yet", '', close)] : [])); i.focus();
}
function dlSheet(id) {
  const d = dlOf(id); if (!d) return; const go = (arg, t) => () => { close(); dlDo(arg, t); }, B = [];
  if (d.st !== 'done') B.push(btn(d.gb ? `Change the size (${d.gb} GB)` : 'Enter the size', '', () => {
    const i = el('input', 'find'); i.type = 'text'; i.inputMode = 'decimal'; i.placeholder = 'Size in GB'; i.value = d.gb || ''; i.setAttribute('aria-label', 'Size in GB'); const m = el('div', 'err');
    open(el('h2', '', d.name), el('div', 'dim', 'Use the size your PS5 shows under Downloads.'), i, m, btn('Save', 'go', () => { const v = parseFloat(i.value.replace(',', '.')); if (!(v > 0 && v <= 2000)) { m.textContent = 'Type a number, like 65.4'; return; } close(); dlDo({ size: [{ id, gb: v }] }); })); i.focus();
  }), btn('Set the % shown on the PS5', '', () => dlAsk(id)), btn('It has finished', '', go({ fin: [id] })), btn('Start counting again', '', go({ add: [{ id, name: d.name, img: d.img, gb: d.gb }] })));
  open(el('h2', '', d.name), el('div', 'dim', dlLine(d)), ...B, btn(d.st === 'done' ? 'Remove from downloads' : 'Stop following', 'bad', go({ drop: [id] })));
}
setInterval(() => { if (link && !document.hidden && dlLive() && Date.now() - dlAt > 19000) dlCall().catch(() => drawDl()); }, 5000);

// ---------- My Games ----------
let loaded = false, data = store.get('data') || { games: [], stores: {}, must: 'fr-FR' };
const keep = () => store.set('data', data);
const say = (t, bad) => { $('note').textContent = ''; if (t) $('note').append(el('div', 'note' + (bad ? ' err' : ''), t)); };
function price(lab, r, main, sub) {
  const d = el('div'); d.append(el('div', 's', lab)); if (!r) { d.append(el('div', 's', 'Not sold there')); return d; }
  d.append(el('div', 'big', main), el('div', 's', sub), r.o ? el('div', 'off', `-${r.o}%${r.e ? ', until ' + day(r.e) : ''}`) : el('div', 's', 'No discount')); return d;
}
function glow() { // faint light in the covers' colours, so the glass has something to pick up
  const at = ['12% 12%', '92% 38%', '18% 68%', '85% 96%'], c = data.games.filter(g => g.tint).slice(0, 4).map(g => shade(g.tint));
  $('glow').style.background = at.map((p, i) => `radial-gradient(circle at ${p},rgba(${c[i % c.length] || '40,62,110'},.9),transparent 46%)`).join(',');
}
function draw() {
  const L = $('list'); L.textContent = ''; glow();
  if (!data.games.length) { L.append(el('div', 'empty', link && loaded ? 'No games yet. Tap + to add one.' : '')); return; }
  const mine = data.games.filter(g => g.bought).sort((a, b) => b.bought - a.bought);
  for (const g of data.games.filter(g => !g.bought)) {
    const d = g.data, b = d.rows[0], m = d.rows.find(r => r.c === data.must), c = el('div', 'card'), n = el('div', 'in'), t = el('div', 'top'), h = el('div');
    if (g.tint) { const a = el('div', 'art'), v = el('div', 'veil'), k = shade(g.tint); c.style.background = `rgb(${k})`; if (g.img.startsWith(IMG)) a.style.backgroundImage = `url("${encodeURI(g.img)}?w=180")`; v.style.background = `rgba(${k},.6)`; c.append(a, v); } else tint(g);
    const im = el('img'); im.alt = ''; im.src = g.img + '?w=180'; h.append(el('div', 'name', g.name)); if (d.plus) h.append(el('div', 'pl', plusText(d.plus))); if (!d.ps5) h.append(el('div', 's', 'PS4 game, plays on PS5'));
    const bell = el('button', 'bell'); bell.setAttribute('aria-label', 'Alerts for ' + g.name); bell.setAttribute('aria-pressed', !!g.alert);
    bell.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3.500h16L18 13V9a6 6 0 0 0-6-6zM9.500 19a2.600 2.600 0 0 0 5 0z"/></svg>';
    bell.onclick = e => { e.stopPropagation(); g.alert = !g.alert; keep(); draw(); if (g.alert && canPush && Notification.permission === 'default') pushOn(); say(g.alert ? `You'll be told when ${g.name} drops.` : ''); call('alert', g.id, g.alert).catch(x => { g.alert = !g.alert; keep(); draw(); say(x.message, 1); }); };
    t.append(im, h, bell); const p = el('div', 'pr'); p.append(price(data.stores[b.c], b, usd(b), b.t), price(data.stores[data.must], m, m && m.t, m && m.u ? 'about ' + usd(m) : '')); n.append(t, p);
    const more = el('div', 'more'), lines = el('div'), got = el('button', 'got', 'Bought it'); got.setAttribute('aria-label', 'I bought ' + g.name); got.onclick = e => { e.stopPropagation(); setBought(g, true); }; more.append(lines, got);
    const lw = lowText(g, m); if (lw) n.append(el('div', 'low' + (lw[1] ? ' now' : ''), lw[0]));
    const ho = hoursText(g.hours); if (ho) lines.append(el('div', 'low', ho));
    const seen = new Set(); for (const a of [d.alt, d.altFr]) if (a && !seen.has(a.c + a.n)) { seen.add(a.c + a.n); n.append(el('div', 'alt', `${a.n} costs less: ${a.t} in ${data.stores[a.c]} (about ${usd(a)})`)); }
    n.append(more); c.append(n); c.onclick = () => details(g); L.append(c);
  }
  if (mine.length) { const w = el('div', 'mine'); for (const g of mine) w.append(ownedCard(g)); L.append(w); const pc = playCard(); if (pc) L.append(pc); }
  const f = el('div', 'foot', 'Tap a game for every region. Hours from HowLongToBeat, through Deku Deals. '), x = el('button', '', 'Send a test alert'); x.onclick = () => call('test').then(m => say(`Test alert sent to ${m}.`)).catch(e => say(e.message, 1)); f.append(x); if (link) { const k = el('button', '', 'Copy link for your Mac'); k.onclick = () => macLink(k); f.append(k); } if (data.play && data.play.on) { const o = el('button', '', 'Stop reading play time'); o.onclick = () => call('play', { off: true }).then(r => { gotPlay(r); lib = { on: false, list: [] }; store.set('lib', lib); drawPlayed(); say('Play time is off and the sign-in was deleted.'); }).catch(e => say(e.message, 1)); f.append(o); } L.append(f);
}
function ownedCard(g) { // a banner with the real artwork, so it never looks like a wishlist card
  const c = el('div', 'card owned'), art = el('div', 'hero'), n = el('div', 'in'), tag = el('div', 'tag'), ho = playText(g) || hoursText(g.hours);
  if (g.tint) c.style.setProperty('--c', shade(g.tint)); else tint(g);
  const pic = g.wide || g.img; if (pic.startsWith(IMG)) art.style.backgroundImage = `url("${encodeURI(pic)}?w=1080")`;
  tag.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5.500 12.500l4.500 4.500 8.500-9.500"/></svg>'; tag.setAttribute('role', 'img'); tag.setAttribute('aria-label', 'Purchased');
  n.append(tag, el('div', 'name', g.name)); if (ho) n.append(el('div', 's', ho));
  c.append(art, el('div', 'veil'), n); c.onclick = () => details(g); return c;
}
function setBought(g, on) {
  const was = g.bought; g.bought = on ? Date.now() : 0; keep(); draw(); if (on && !was) follow(g.id, g.name, g.img, 0); else { say(`${g.name} is back on your wishlist.`); if (dlOf(g.id)) dlCall({ drop: [String(g.id)] }).catch(() => {}); }
  call('bought', g.id, on).then(r => { const wide = JSON.parse(r).wide; if (wide !== undefined && wide !== g.wide) { g.wide = wide; keep(); draw(); } }).catch(x => { g.bought = was; keep(); draw(); say(x.message, 1); });
}
async function load() {
  if (!link) return setup();
  if (!data.games.length) say('Loading your games...');
  try { data = JSON.parse(await call('list')); loaded = true; keep(); say(''); draw(); loadHours(); if (data.play && data.play.on) call('play').then(gotPlay).catch(() => {}); for (const g of data.games.filter(g => g.bought && g.wide === undefined)) call('bought', g.id, true).then(r => { const w = JSON.parse(r).wide; const n = data.games.find(x => x.id === g.id); if (n && w !== undefined) { n.wide = w; keep(); draw(); } }).catch(() => {}); drawDl(); } catch (e) { say(e.message, 1); }
}
function put(g, old) {
  const i = data.games.findIndex(x => x.id === (old || g.id)); data.games = data.games.filter((x, k) => k === i || x.id !== g.id);
  if (i < 0) data.games.unshift(g); else data.games = data.games.map(x => x.id === (old || g.id) ? g : x); keep(); draw();
}
async function add(text) {
  const bad = [];
  for (const q of text.split(/[,\n]/).map(s => s.trim()).filter(Boolean)) { say(`Checking every region for ${q}...`); try { put(JSON.parse(await call('add', q, null))); } catch (e) { bad.push(e.message); } }
  say(bad.join(' '), 1); loadHours();
}

// ---------- Sheets ----------
function open(...kids) { if (!kids[0].classList.contains('about')) showing = null; const b = $('sheetBody'); b.textContent = ''; b.append(...kids); $('shade').hidden = $('sheet').hidden = false; $('sheet').scrollTop = 0; }
function close() { showing = null; $('shade').hidden = $('sheet').hidden = true; }
$('shade').onclick = close;
{ let y = 0, s = 0; const S = $('sheet'); S.addEventListener('touchstart', e => { y = e.touches[0].clientY; s = S.scrollTop; }, { passive: true }); S.addEventListener('touchend', e => { if (s <= 0 && e.changedTouches[0].clientY - y > 90) close(); }, { passive: true }); }
function btn(x, c, fn) { const b = el('button', 'btn ' + c, x); b.onclick = fn; return b; }
function addSheet() {
  const i = el('input', 'find'); i.placeholder = 'gow, elden ring, fc 26'; i.setAttribute('aria-label', 'Game names'); i.enterKeyHint = 'done'; i.autocomplete = 'off';
  const go = () => { const v = i.value; if (!v.trim()) return; i.blur(); close(); $('games').scrollTop = 0; add(v); }; i.onkeydown = e => { if (e.key === 'Enter') go(); };
  open(el('h2', '', 'Add games'), el('div', 'dim', 'One game, or several with commas.'), i, btn('Add', 'go', go)); i.focus();
}
function details(g) {
  const T = el('table'); for (const r of g.data.rows) { const R = el('tr'); R.append(el('td', '', data.stores[r.c]), el('td', '', r.t), el('td', '', usd(r)), el('td', 'off', r.o ? `-${r.o}%` : '')); T.append(R); }
  const b = g.data.rows[0];
  open(el('h2', '', g.name),
    btn(`Open the ${data.stores[b.c]} store`, 'go', () => window.open(`https://store.playstation.com/${b.c.toLowerCase()}/concept/${encodeURIComponent(g.id)}`, '_blank', 'noopener')),
    btn('Not this game?', '', async () => { open(el('h2', '', 'Which game did you mean?'), el('div', 'dim', 'Looking...')); try { const o = JSON.parse(await call('search', g.q)), k = o.map(m => { const r = el('button', 'row', m.name + (m.ps5 ? '' : ' (PS4)')); r.onclick = async () => { close(); say(`Checking every region for ${m.name}...`); try { const n = JSON.parse(await call('add', g.q, m)); if (n.id !== g.id) call('remove', g.id).catch(() => {}); put(n, g.id); say(''); loadHours(); } catch (e) { say(e.message, 1); } }; return r; }); open(el('h2', '', 'Which game did you mean?'), ...k); } catch (e) { open(el('div', 'err', e.message)); } }),
    ...(g.bought ? [dlOf(g.id) ? btn('See its download', '', () => dlSheet(String(g.id))) : btn('Follow its download', '', async () => { close(); $('games').scrollTop = 0; await dlDo({ add: [{ id: String(g.id), name: g.name.slice(0, 200), img: g.img, gb: 0 }] }); dlAsk(String(g.id), true); })] : []),
    btn(g.bought ? 'Put back on the wishlist' : 'I bought this game', '', () => { close(); setBought(g, !g.bought); }),
    btn('Remove', 'bad', () => { close(); data.games = data.games.filter(x => x !== g && x.id !== g.id); keep(); draw(); call('remove', g.id).catch(e => say(e.message, 1)); }), T);
}
function setup() {
  const i = el('input', 'find'); i.placeholder = 'Paste your private link'; i.setAttribute('aria-label', 'Private link'); const m = el('div', 'err');
  open(el('h2', '', 'Connect your tracker'), el('div', 'dim', 'Paste the private link you were given. It is saved only on this phone.'), i, m, btn('Connect', 'go', () => { const l = readLink(i.value); if (!l) { m.textContent = 'That link is not complete. Copy all of it and try again.'; return; } link = l; store.set('link', l); close(); load(); pushCard(); pushCheck(); dlCall().catch(() => {}); }));
}

// ---------- Notifications ----------
const inApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const born = Date.now();
if ('serviceWorker' in navigator) { // the app is kept on the phone, so it opens at once; a newer version is fetched behind it
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => { if (!e.data || !e.data.fresh || Date.now() - born > 20000 || !$('sheet').hidden || Date.now() - (store.get('reloaded') || 0) < 60000) return; store.set('reloaded', Date.now()); location.reload(); });
}
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let pushKey = store.get('pushKey') || '', pushKnown = !!store.get('pushKnown'), pushBusy = false, pushErr = '';
const worker = canPush ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready) : null; if (worker) worker.catch(() => {});
function pushCard() {
  const b = $('push'); b.textContent = ''; if (!link) return;
  const box = (t, act) => { const d = el('div', 'note ask'); d.append(el('div', pushErr ? 'err' : '', pushErr || t)); if (act) { const x = el('button', 'on', pushBusy ? 'Wait...' : 'Turn on'); x.disabled = pushBusy; x.onclick = pushOn; d.append(x); } b.append(d); };
  if (canPush) {
    if (Notification.permission === 'denied') box('Notifications are off. Turn them on in Settings > Notifications > PS5 Prices.');
    else if (Notification.permission === 'default' || !pushKnown) box('Get alerts as notifications on this iPhone.', true);
  } else if (/iPhone|iPad/.test(navigator.userAgent)) box(inApp ? 'Notifications need iOS 16.4 or later. Update your iPhone in Settings > General.' : 'To get notifications, tap Share, then Add to Home Screen, and open the app from there.');
}
async function subscribe() {
  if (!pushKey) { pushKey = JSON.parse(await call('push', '')).key; store.set('pushKey', pushKey); }
  const w = await worker; let s = await w.pushManager.getSubscription();
  const have = s && s.options.applicationServerKey ? btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : pushKey;
  if (s && have !== pushKey) { await s.unsubscribe(); s = null; }
  s = s || await w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKey });
  await call('pushOn', s.toJSON()); pushKnown = true; store.set('pushKnown', true);
}
async function pushOn() {
  if (pushBusy) return; pushBusy = true; pushErr = '';
  try { const ask = Notification.requestPermission(); pushCard(); if (await ask === 'granted') await subscribe(); } // the question must come straight from the tap
  catch (e) { pushErr = e.message; }
  pushBusy = false; pushCard();
}
async function pushCheck() { // each time the app opens: is this phone still registered, and did an alert fail to arrive?
  try {
    const s = canPush && Notification.permission === 'granted' ? await (await worker).pushManager.getSubscription() : null, r = JSON.parse(await call('push', s ? s.endpoint : ''));
    if (r.key !== pushKey) { pushKey = r.key; store.set('pushKey', pushKey); }
    pushKnown = r.on; store.set('pushKnown', r.on);
    if (r.missed.length) say('While notifications were not reaching you: ' + r.missed.join(' | '));
    if (canPush && Notification.permission === 'granted' && !r.on) await subscribe();
  } catch (e) { console.warn(e.message); }
  pushCard();
}
let goTo = new URLSearchParams(location.search).get('g');
function openGame() { if (goTo === 'pick') { goTo = null; history.replaceState(null, '', location.pathname + location.hash); pickOpen(); loadPick().then(pickOpen); return; } const g = goTo && data.games.find(x => String(x.id) === goTo); if (!g) return; goTo = null; if (location.search) history.replaceState(null, '', location.pathname + location.hash); tab(0); details(g); }
if (canPush) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.g) { goTo = String(e.data.g); if (goTo === 'pick') openGame(); else load().then(openGame); } });

// ---------- PS Plus pick ----------
// Your Mac chooses it every 4 weeks. What you tap here reaches the Mac through your Google script.
let pk = store.get('pick'), pkBusy = '', pkErr = '';
const pkSmall = (t, max) => { const s = (t || '').match(/[^.!?]+[.!?]+["”’']?/g) || [], o = []; for (const x of s) { if (o.length && (o.join('') + x).length > max) break; o.push(x); } return o.join('').trim(); };
function pkButtons() {
  const two = el('div', 'two'), a = el('button', 'pill', pk.next ? 'In Play next' : pkBusy === 'next' ? 'Adding...' : 'Play next'), b = el('button', 'pill', pkBusy === 'another' ? 'Choosing...' : 'Show another');
  a.disabled = pk.next || !!pkBusy; b.disabled = !!pkBusy; a.onclick = e => { e.stopPropagation(); pickDo('next'); }; b.onclick = e => { e.stopPropagation(); pickDo('another'); }; two.append(a, b); return two;
}
function pkBits(full) {
  const g = pk.now, i = infos[g.id], h = i && i.hours, s = h && (h[0] || h[1] || h[3]), p = el('p', 'fx'), d = el('div', 'in');
  p.append(el('b', '', `${g.score} on Metacritic`), s ? `. About ${hrs(s)} ${h[0] || h[1] ? 'to finish' : 'of play'}` : '');
  d.append(el('h2', '', g.name), el('div', 'pl', 'Included in your PS Plus')); const t = i ? pkSmall(i.text, full ? 260 : 150) : 'Loading the description...'; if (t) d.append(el('p', 'tx', t)); d.append(p);
  if (pkErr) d.append(el('p', 'err', pkErr)); d.append(pkButtons()); return d;
}
const pkImg = {}; // kept between redraws, so the artwork never flashes
function pkArt(w) { const u = (pk.now.wide || pk.now.img) + '?w=' + w; if (!pkImg[w] || pkImg[w].src !== u) { const im = pkImg[w] = el('img', 'a'); im.alt = ''; im.style.background = `url("${encodeURI(pk.now.img)}?w=180") center/cover`; im.src = u; } return pkImg[w]; }
function drawPick() {
  const c = $('pickCard'), f = $('pick'); c.textContent = ''; c.hidden = !pk || !!$('find').value.trim(); if (!pk) { f.hidden = true; return; }
  const k = el('div', 'pick'); k.setAttribute('role', 'group'); k.setAttribute('aria-label', 'PS Plus pick, ' + pk.now.name); k.append(pkArt(1080), pkBits(false)); k.onclick = pickOpen; c.append(k);
  if (f.hidden) return;
  const top = f.scrollTop, x = el('button', 'round'); x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg>'; x.onclick = () => { f.hidden = true; }; f.textContent = ''; f.append(pkArt(1600), x, pkBits(true)); f.scrollTop = top;
}
function pickOpen() { if (!pk) return; close(); tab(2); $('pick').hidden = false; drawPick(); $('pick').scrollTop = 0; pickInfo(); }
async function pickInfo() {
  if (!pk || infos[pk.now.id]) return; const id = pk.now.id;
  try { const r = JSON.parse(await call('info', id)), i = { at: Date.now(), type: r.type, text: r.text, gb: r.gb, on: r.on, hours: r.hours, tint: await colourOf(r.cover) }; infos[id] = i; if (!r.again) store.set('infos2', infos); }
  catch { infos[id] = { at: 0, text: '', hours: null }; } // tried again the next time the app opens
  if (pk && pk.now.id === id) drawPick();
}
async function pickDo(what) {
  if (pkBusy || !pk) return; pkBusy = what; pkErr = ''; drawPick();
  try { pk = JSON.parse(await call('pickDo', { do: what, id: pk.now.id })); store.set('pick', pk); } catch (e) { pkErr = e.message; if (/changed/.test(pkErr)) loadPick(); }
  pkBusy = ''; drawPick(); pickInfo();
}
async function loadPick() { try { const n = JSON.parse(await call('pickNow')); if (pkBusy) return; pk = n; store.set('pick', pk); drawPick(); } catch {} pickInfo(); }

// ---------- PS Plus ----------
let plus = store.get('plus'), plusBusy = false;
function tiles(L) { const d = el('div', 'tiles'); for (const g of L) { const a = el('button', 'tile'), im = el('img'); im.loading = 'lazy'; im.alt = ''; im.src = IMG + g[2] + '?w=260'; a.append(im, el('span', '', g[1])); a.onclick = () => about(g); d.append(a); } return d; }
const infos = store.get('infos2') || {}; let showing = null; // info is kept for 30 days
function colourOf(u) { return new Promise(ok => { if (!/^data:image\/(jpeg|png|webp);base64,/.test(u || '')) return ok(null); const im = new Image(); im.onerror = () => ok(null); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 48, 48); ok(mainColor(x.getImageData(0, 0, 48, 48).data)); }; im.src = u; }); }
function fact(lab, big, sub) { const d = el('div'); d.append(el('div', 's', lab), el('div', 'big', big), el('div', 's', sub)); return d; }
function aboutCard(g, i, err) { // same card as My Games
  const c = el('div', 'card about'), n = el('div', 'in'), t = el('div', 'top'), h = el('div'), im = el('img'), src = IMG + g[2];
  if (i && i.tint) { const a = el('div', 'art'), v = el('div', 'veil'), k = shade(i.tint); c.style.background = `rgb(${k})`; a.style.backgroundImage = `url("${encodeURI(src)}?w=180")`; v.style.background = `rgba(${k},.6)`; c.append(a, v); }
  im.alt = ''; im.src = src + '?w=180'; h.append(el('div', 'name', g[1]), el('div', 'pl', plus.month.includes(g) ? 'Free this month with PS Plus' + (g[3] ? ' (until ' + day(g[3]) + ')' : '') : 'Included in PS Plus Extra')); t.append(im, h); n.append(t);
  if (i) {
    const p = el('div', 'pr'), k = i.type ? i.type.split(', ') : ['Not listed'];
    p.append(fact('Download size', i.gb ? (i.gb < 10 ? i.gb.toFixed(1) : Math.round(i.gb)) + ' GB' : 'Not listed', i.gb ? i.on + ' version' : ''), fact('Type', k[0], k.slice(1).join(', ')));
    const H = i.hours; if (H) { const s = H[0] || H[1]; if (s) p.append(fact(H[0] ? 'Finish the story' : 'Finish with extras', hrs(s), '')); if (H[2]) p.append(fact('Do everything', hrs(H[2]), '')); if (H[3]) p.append(fact('Typical play time', hrs(H[3]), '')); }
    n.append(p, el('p', 'story', i.text || 'The store page has no description for this game.'));
  } else n.append(el('p', 'story', err || 'Loading game info...'));
  c.append(n); return c;
}
async function about(g) {
  const show = (i, err) => { const id = String(g[0]), d = dlOf(id); open(aboutCard(g, i, err), ...(err ? [btn('Try again', '', () => about(g))] : []), d ? btn(d.st === 'done' ? 'Download finished' : 'Following this download' + (dlBig(d) ? ': ' + dlBig(d) : ''), '', () => dlSheet(id)) : btn("I'm downloading this", 'go', () => { close(); tab(0); $('games').scrollTop = 0; follow(id, g[1], IMG + g[2], i && i.gb); })); };
  $('find').blur(); showing = g[0]; const old = infos[g[0]];
  if (old && Date.now() - old.at < 2592e6) return show(old);
  show(null);
  try {
    const r = JSON.parse(await call('info', g[0])), i = { at: Date.now(), type: r.type, text: r.text, gb: r.gb, on: r.on, hours: r.hours, tint: await colourOf(r.cover) };
    if (!r.again) { infos[g[0]] = i; store.set('infos2', infos); } if (showing === g[0] && !$('sheet').hidden) show(i);
  } catch (e) { if (showing === g[0] && !$('sheet').hidden) show(null, e.message); }
}
function drawPlus() {
  const v = $('plusBody'); v.textContent = ''; if (!plus) return;
  const h1 = el('h2', '', 'This month'), end = plus.month[0] && plus.month[0][3] ? el('div', 'gold', 'Claim before ' + day(plus.month[0][3])) : null, t1 = tiles(plus.month);
  const h2 = el('h2', '', 'Extra '), c = el('small', '', plus.extra.length + ' games'), t2 = tiles(plus.extra), none = el('div', 'empty', 'No PS Plus game with that name.'); h2.style.margin = '22px 4px 12px'; h2.append(c); none.hidden = true;
  v.append(h1); if (end) v.append(end); v.append(t1, h2, t2, none, el('div', 'foot', `Checked game by game in the Ukrainian store on ${day(plus.at)}. Hours from HowLongToBeat, through Deku Deals.`));
  filter = () => {
    const q = $('find').value.trim().toLowerCase(), pick = (L, t) => { let n = 0; L.forEach((g, k) => { const on = g[1].toLowerCase().includes(q); t.children[k].hidden = !on; n += on; }); return n; }, a = pick(plus.month, t1), b = pick(plus.extra, t2);
    $('pickCard').hidden = !pk || !!q; h1.hidden = t1.hidden = !a; if (end) end.hidden = !a; h2.hidden = t2.hidden = !b; c.textContent = b + (b === 1 ? ' game' : ' games'); none.hidden = !!(a + b);
  };
  filter();
}
let filter = () => {};
function seek(on) { $('plusHead').classList.toggle('on', on); $('seek').setAttribute('aria-expanded', on); $('seek').setAttribute('aria-label', on ? 'Close search' : 'Search PS Plus'); if (on) $('find').focus(); else { $('find').value = ''; $('find').blur(); filter(); } }
$('seek').onclick = () => seek(!$('plusHead').classList.contains('on'));
$('find').oninput = () => { filter(); $('psplus').scrollTop = 0; };
$('find').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') seek(false); };
async function loadPlus() {
  if (plusBusy || !link || (plus && Date.now() - plus.at < 43200000)) return; plusBusy = true;
  if (!plus) $('plusBody').append(el('div', 'note', 'Loading PS Plus in Ukraine...'));
  try { plus = JSON.parse(await call('plus')); store.set('plus', plus); drawPlus(); } catch (e) { if (!plus) { $('plusBody').textContent = ''; $('plusBody').append(el('div', 'note err', e.message)); } }
  plusBusy = false;
}
const NAV = document.querySelector('nav');
const VIEWS = ['games', 'played', 'psplus']; let at = 0;
function tab(n) { at = n; NAV.style.setProperty('--x', n); VIEWS.forEach((v, i) => { $(v).hidden = i !== n; $('tab' + i).classList.toggle('sel', i === n); }); if (n === 1) loadLib(); if (n === 2) { loadPlus(); pickInfo(); } }
VIEWS.forEach((v, i) => { $('tab' + i).onclick = () => at !== i ? tab(i) : $(v).scrollTo({ top: 0, behavior: 'smooth' }); });
{ // hold the glass and slide it, like the system tab bar
  let x0 = null, moved = false; const spot = e => { const r = NAV.getBoundingClientRect(); return Math.min(2, Math.max(0, (e.clientX - r.left - r.width / 6) / (r.width / 3))); };
  NAV.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; NAV.classList.add('hold'); });
  NAV.addEventListener('pointermove', e => { if (x0 === null) return; if (!moved && Math.abs(e.clientX - x0) > 8) { moved = true; NAV.classList.add('drag'); NAV.setPointerCapture(e.pointerId); } if (moved) NAV.style.setProperty('--x', spot(e)); });
  const end = e => { if (x0 === null) return; x0 = null; NAV.classList.remove('hold', 'drag'); if (moved) tab(e.type === 'pointerup' ? Math.round(spot(e)) : at); };
  NAV.addEventListener('pointerup', end); NAV.addEventListener('pointercancel', end); NAV.addEventListener('pointerleave', e => { if (!moved) end(e); });
  NAV.addEventListener('click', e => { if (moved) { e.stopPropagation(); moved = false; } }, true);
}
for (const v of document.querySelectorAll('.view')) v.addEventListener('scroll', () => { const s = Math.min(1, Math.max(0, v.scrollTop / 64)); v.style.setProperty('--s', s.toFixed(3)); v.classList.toggle('gone', s === 1); }, { passive: true }); // the title and + blur away while scrolling
$('plus').onclick = () => link ? addSheet() : setup();
let last = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden || !link) return; dlCall().catch(() => drawDl()); if (Date.now() - last > 600000) { last = Date.now(); load(); loadPick(); } });
draw(); drawDl(); drawPlayed(); drawPlus(); drawPick(); pushCard(); if (link) dlCall().catch(() => {}); if (goTo === 'pick' && link) { load(); openGame(); } else { load().then(openGame); if (link) loadPick(); } if (link) pushCheck();
