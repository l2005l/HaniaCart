// HaniaCart in the store, and where the whole basket is cheapest. Loaded when opened; it uses the app's own data
// and functions (all, put, favFor, PR, loadPrices, addMany), so the list stays one shared list for the household.
(function () {
  'use strict';
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var A = window.HCApp, X = null;
  function all(k) { return A.all(k); } function put(k, i, d) { return A.put(k, i, d); } function strip(r) { return A.strip(r); } function favFor(n) { return A.favFor(n); }
  function eff(r) { return A.eff(r); } function loadPrices(c) { return A.loadPrices(c); } function addMany(t) { return A.addMany(t); } function api(m, p, b) { return A.api(m, p, b); } function render() { return A.render(); }
  var CATS = A.CATS;
  function el(tag, attrs, kids) {
    var e = document.createElement(tag); attrs = attrs || {};
    for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    [].concat(kids || []).forEach(function (c) { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return e;
  }
  function ils(n) { return '₪' + (Math.round(n * 10) / 10).toLocaleString('he-IL', { minimumFractionDigits: n % 1 ? 1 : 0, maximumFractionDigits: 1 }); }
  function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function css() {
    if (document.getElementById('st-css')) return;
    var s = document.createElement('style'); s.id = 'st-css';
    s.textContent = [
      '.st{position:fixed;inset:0;z-index:2000;background:var(--bg,#F6F4EE);color:var(--ink,#1B2421);display:flex;flex-direction:column;font:16px/1.4 inherit;overscroll-behavior:contain}',
      '.st-hd{padding:calc(env(safe-area-inset-top,0px) + 10px) 14px 10px;background:#1E7A52;color:#fff;display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;box-shadow:0 4px 16px #0003}',
      '.st-x{width:42px;height:42px;border-radius:12px;border:0;background:#ffffff26;color:#fff;font-size:20px;cursor:pointer}',
      '.st-ring{width:62px;height:62px;position:relative}.st-ring svg{width:62px;height:62px;transform:rotate(-90deg)}',
      '.st-ring b{position:absolute;inset:0;display:grid;place-items:center;font:800 15px inherit}',
      '.st-sum b{display:block;font:800 22px/1.1 inherit}.st-sum small{opacity:.85;font-size:13px}',
      '.st-chips{display:flex;gap:6px;overflow-x:auto;padding:10px 14px 4px;scrollbar-width:none}.st-chips::-webkit-scrollbar{display:none}',
      '.st-chips button{flex:none;border:2px solid #1E7A5233;background:#fff;color:#1E7A52;border-radius:999px;padding:6px 12px;font:700 14px inherit;cursor:pointer}',
      '.st-chips button[aria-pressed="true"]{background:#1E7A52;color:#fff;border-color:#1E7A52}',
      '.st-body{flex:1;overflow-y:auto;padding:6px 12px 110px;-webkit-overflow-scrolling:touch}',
      '.st-g{position:sticky;top:0;z-index:1;background:var(--bg,#F6F4EE);padding:12px 4px 6px;font:800 15px inherit;color:#1E7A52;display:flex;justify-content:space-between}',
      '.st-r{position:relative;display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;width:100%;min-height:62px;margin:6px 0;padding:8px 12px;border:0;border-radius:16px;background:#fff;box-shadow:0 1px 3px #0001,0 0 0 1px #0000000d;text-align:start;font:inherit;color:inherit;cursor:pointer;touch-action:pan-y;transition:transform .25s,opacity .25s,background .25s}',
      '.st-r.im{grid-template-columns:44px 52px 1fr auto}.st-img{width:52px;height:52px;border-radius:10px;object-fit:contain;background:#fff;border:1px solid #0000000f}.st-r .n small.st-deal{color:#9A5A00;font-weight:700}',
      '.st-r .c{width:34px;height:34px;border-radius:50%;border:3px solid #1E7A52;display:grid;place-items:center;color:#fff;font:800 18px inherit;transition:background .2s}',
      '.st-r .n{font:700 18px/1.25 inherit}.st-r .n small{display:block;font:500 13px inherit;color:#5B6A64}',
      '.st-r .p{font:800 16px inherit;color:#1E7A52;text-align:left;white-space:nowrap}.st-r .p small{display:block;font:500 12px inherit;color:#7A8782}',
      '.st-r.done{background:#EEF3F0;opacity:.7}.st-r.done .c{background:#1E7A52}.st-r.done .n{text-decoration:line-through;text-decoration-thickness:2px}',
      '.st-r.pop .c{animation:stpop .35s}@keyframes stpop{50%{transform:scale(1.35)}}',
      '.st-cart{margin:16px 4px 6px;font:800 15px inherit;color:#5B6A64}',
      '.st-ft{position:absolute;bottom:0;inset-inline:0;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 12px);background:linear-gradient(transparent,var(--bg,#F6F4EE) 30%);display:flex;gap:8px}',
      '.st-ft form{flex:1;display:flex;gap:6px;background:#fff;border-radius:16px;padding:6px;box-shadow:0 4px 16px #0002}',
      '.st-ft input{flex:1;min-width:0;border:0;font:600 16px inherit;padding:8px;background:transparent;color:inherit}',
      '.st-mic{width:54px;height:54px;flex:none;border-radius:50%;border:0;background:#C77A0A;color:#1B2421;font-size:24px;cursor:pointer;box-shadow:0 4px 16px #0003}',
      '.st-mic.on{background:#D64545;color:#fff;animation:stmic 1s infinite}@keyframes stmic{50%{box-shadow:0 0 0 12px #D6454533}}',
      '.st-say{margin:8px 14px 0;border:2px dashed #1E7A5266;background:#fff;color:#1E7A52;border-radius:12px;padding:9px 12px;font:700 14px inherit;cursor:pointer;text-align:center}.st-say[disabled]{border-style:solid;opacity:.85;cursor:default}.st-new{display:inline-block;margin-inline-start:6px;font:700 11px inherit;background:#E8F4EC;color:#1E7A52;border-radius:99px;padding:1px 8px}',
      '.st-add{border:0;border-radius:12px;background:#1E7A52;color:#fff;font:800 15px inherit;padding:0 14px;cursor:pointer}',
      '.st-heard{position:absolute;bottom:90px;inset-inline:16px;background:#1B2421;color:#fff;border-radius:12px;padding:10px 14px;font-size:15px;text-align:center}',
      '.st-win{position:absolute;inset:0;z-index:5;background:#1E7A52ee;color:#fff;display:grid;place-items:center;text-align:center;padding:24px}',
      '.st-win h2{font:800 32px inherit;margin:0 0 8px}.st-win .in{position:relative;display:grid;gap:10px;max-width:340px;width:100%}',
      '.st-win canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
      '.st-btn{border:0;border-radius:14px;padding:13px;font:800 16px inherit;cursor:pointer}.st-btn.y{background:#C77A0A;color:#1B2421}.st-btn.w{background:#fff;color:#1E7A52}',
      /* the cheapest basket */
      '.bk-best{margin:12px 4px;padding:16px;border-radius:18px;background:linear-gradient(135deg,#1E7A52,#2F8F6A);color:#fff;box-shadow:0 8px 24px #1E7A5244}',
      '.bk-best b{display:block;font:800 26px/1.15 inherit}.bk-best p{margin:6px 0 0;opacity:.92}',
      '.bk-row{margin:8px 4px;padding:12px;border-radius:16px;background:#fff;box-shadow:0 1px 3px #0001}',
      '.bk-row .t{display:flex;justify-content:space-between;gap:8px;font:800 17px inherit}',
      '.bk-bar{height:10px;border-radius:5px;background:#EEF3F0;margin:8px 0 6px;overflow:hidden}.bk-bar i{display:block;height:100%;border-radius:5px;background:#2F8F6A;width:0;transition:width .9s cubic-bezier(.2,.8,.2,1)}',
      '.bk-row.top .bk-bar i{background:#C77A0A}',
      '.bk-row small{color:#5B6A64}.bk-row a{color:#1E7A52;font-weight:700}',
      '.bk-map{height:230px;margin:10px 4px;border-radius:16px;overflow:hidden;background:#E8EEE9}',
      '.bk-pin{background:#fff;color:#1E7A52;border:2px solid #1E7A52;border-radius:10px;padding:3px 7px;font:800 12px inherit;white-space:nowrap;box-shadow:0 2px 6px #0003}.bk-pin.top{background:#C77A0A;color:#1B2421;border-color:#fff}',
      '.bk-split{margin:12px 4px;padding:14px;border-radius:16px;background:#FFF5DE;color:#5A4300}',
      '.st button:focus-visible,.st a:focus-visible,.st input:focus-visible{outline:3px solid #C77A0A;outline-offset:2px}',
      '@media (prefers-color-scheme:dark){.st-r,.bk-row,.st-chips button,.st-ft form{background:#1E2725;color:#E8EEEB}.st-r.done{background:#17201D}.st-r .n small,.bk-row small{color:#9DB0A8}.bk-split{background:#3A3010;color:#F5E2A8}}',
      '@media (prefers-reduced-motion:reduce){.st-r,.bk-bar i{transition:none}.st-r.pop .c,.st-mic.on{animation:none}}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function shell(title, sub) {
    css();
    var e = el('div', { class: 'st', dir: 'rtl', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    document.body.appendChild(e);
    X = { el: e, prev: document.body.style.overflow, ret: document.activeElement, timers: [] };
    document.body.style.overflow = 'hidden';
    try { history.pushState({ st: 1 }, '', '#store'); X.pushed = true; } catch (er) {}
    X.key = function (ev) { if (ev.key === 'Escape') close(); }; document.addEventListener('keydown', X.key);
    return e;
  }
  // Tells the others in the household (those with notifications on) that someone is in the store, and how it went at the end.
  function myEndpoint() { try { return navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (x) { return x ? x.endpoint : ''; }, function () { return ''; }); } catch (e) { return Promise.resolve(''); } }
  function tellHome() {
    if (!X || X.told || X.telling) return; X.telling = true; X.say.disabled = true;
    var count = all('list').filter(function (l) { return !l.done; }).length;
    myEndpoint().then(function (ep) { return A.api('POST', '/api/shop/start', { name: A.me(), count: count, endpoint: ep }); }).then(function (j) {
      if (!X) return; X.told = true; X.telling = false; X.say.textContent = '✓ הבית יודע שאתם בסופר' + (j && j.told ? ' (' + j.told + ' קיבלו התראה)' : '');
    }, function () { if (!X) return; X.telling = false; X.say.disabled = false; X.say.textContent = 'לא הצליח. לנסות שוב?'; });
  }
  function tellDone() {
    var list = all('list'), left = list.filter(function (l) { return !l.done; }).map(function (l) { return l.name; });
    myEndpoint().then(function (ep) { return A.api('POST', '/api/shop/end', { bought: list.length - left.length, total: list.length, left: left.slice(0, 4), endpoint: ep }); }).catch(function () {});
  }
  function close() {
    if (!X) return;
    if (X.told) tellDone();
    X.timers.forEach(clearInterval);
    try { if (X.rec) X.rec.abort(); } catch (e) {}
    try { if (X.lock) X.lock.release(); } catch (e) {}
    try { if (X.map) X.map.remove(); } catch (e) {}
    document.removeEventListener('keydown', X.key);
    X.el.remove(); document.body.style.overflow = X.prev || '';
    var pushed = X.pushed, ret = X.ret; X = null;
    if (pushed && location.hash === '#store') try { history.back(); } catch (e) {}
    try { render(); } catch (e) {}
    if (ret && ret.focus) try { ret.focus(); } catch (e) {}
  }
  addEventListener('popstate', function () { if (X && location.hash !== '#store') { X.pushed = false; close(); } });

  /* ---------- prices ---------- */
  function codeOf(name) { var f = favFor(name); return f && f.code; }
  function rowsOf(l) { var c = codeOf(l.name), PR = A.prices(); return c && PR[c] ? PR[c] : null; }
  function chainsOf(list) { var s = {}; list.forEach(function (l) { (rowsOf(l) || []).forEach(function (r) { s[r.chain] = 1; }); }); return Object.keys(s); }
  function priceIn(l, chain) {
    var rows = rowsOf(l); if (!rows || !rows.length) return null;
    if (chain) { var r = rows.filter(function (x) { return x.chain === chain; })[0]; return r ? { p: eff(r), r: r } : null; }
    var b = rows.slice().sort(function (a, c) { return eff(a) - eff(c); })[0]; return { p: eff(b), r: b };
  }

  /* ---------- in the store ---------- */
  function openStore() {
    var e = shell('קניות בסופר');
    e.innerHTML = '';
    var ring = el('div', { class: 'st-ring', 'aria-hidden': 'true' }); ring.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="#ffffff33" stroke-width="4"/><circle class="arc" cx="18" cy="18" r="15.5" fill="none" stroke="#C77A0A" stroke-width="4" stroke-linecap="round" stroke-dasharray="97.4" stroke-dashoffset="97.4" style="transition:stroke-dashoffset .5s"/></svg><b></b>';
    var sum = el('div', { class: 'st-sum', role: 'status', 'aria-live': 'polite' });
    e.append(el('div', { class: 'st-hd' }, [el('button', { class: 'st-x', 'aria-label': 'סגירה', onclick: close }, '✕'), sum, ring]));
    X.t0 = Date.now();
    X.say = el('button', { type: 'button', class: 'st-say', onclick: tellHome }, '📣 להודיע לבית שאני בסופר'); e.append(X.say);
    X.chips = el('div', { class: 'st-chips', role: 'group', 'aria-label': 'באיזו חנות' }); e.append(X.chips);
    X.body = el('div', { class: 'st-body' }); e.append(X.body);
    var inp = el('input', { 'aria-label': 'מוצר להוספה', placeholder: 'עוד משהו לרשימה…', enterkeyhint: 'done' });
    var form = el('form', { onsubmit: function (ev) { ev.preventDefault(); var v = inp.value.trim(); if (v) { addMany(v); inp.value = ''; later(); } } }, [inp, el('button', { class: 'st-add', type: 'submit' }, 'הוספה')]);
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var mic = SR ? el('button', { class: 'st-mic', type: 'button', 'aria-label': 'הוספה בקול', onclick: function () { listen(SR, mic); } }, '🎤') : null;
    e.append(el('div', { class: 'st-ft' }, [form, mic]));
    X.ring = ring; X.sum = sum; X.chain = ''; X.mode = 'store';
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (X) X.lock = l; else l.release(); }).catch(function () {}); } catch (er) {}
    var open = all('list').filter(function (l) { return !l.done; });
    loadPrices(open.map(function (l) { return codeOf(l.name); }).filter(Boolean));
    draw();
    // the list is shared: what others add or tick shows up here too
    X.timers.push(setInterval(function () { if (X && X.mode === 'store' && !X.busy) draw(); }, 3000));
    e.querySelector('.st-x').focus();
  }
  function later() { setTimeout(function () { if (X) draw(); }, 120); }
  function toggle(l, row) {
    var on = !l.done; put('list', l.id, Object.assign(strip(l), { done: on }));
    buzz(on ? 18 : 8);
    if (row && !REDUCE) { row.classList.add(on ? 'done' : 'x', 'pop'); }
    X.busy = true; setTimeout(function () { if (!X) return; X.busy = false; draw(); }, REDUCE ? 0 : 380);
  }
  function draw() {
    if (!X || X.mode !== 'store') return;
    var list = all('list'), open = list.filter(function (l) { return !l.done; }), done = list.filter(function (l) { return l.done; });
    var chains = chainsOf(list);
    // the store chips
    var cur = X.chain && chains.indexOf(X.chain) < 0 ? '' : X.chain; X.chain = cur;
    X.chips.replaceChildren.apply(X.chips, [['', 'הכי זול לכל מוצר']].concat(chains.map(function (c) { return [c, c]; })).map(function (c) {
      return el('button', { type: 'button', 'aria-pressed': String(c[0] === cur), onclick: function () { X.chain = c[0]; draw(); } }, c[1]);
    }));
    X.chips.hidden = !chains.length;
    // the header
    var n = list.length, k = done.length, left = 0, inCart = 0, unknown = 0;
    open.forEach(function (l) { var p = priceIn(l, cur); if (p) left += p.p * (l.qty || 1); else unknown++; });
    done.forEach(function (l) { var p = priceIn(l, cur); if (p) inCart += p.p * (l.qty || 1); });
    X.ring.querySelector('.arc').setAttribute('stroke-dashoffset', String(97.4 * (1 - (n ? k / n : 0))));
    X.ring.querySelector('b').textContent = k + '/' + n;
    X.sum.replaceChildren(el('b', null, open.length ? 'נשארו ' + open.length + (left ? ', כ־' + ils(left) : '') : n ? 'הכול בעגלה! 🎉' : 'הרשימה ריקה'),
      el('small', null, (inCart ? 'בעגלה כ־' + ils(inCart) + (cur ? ' ב' + cur : '') : cur ? 'מחירים של ' + cur : 'מחיר: הזול מבין החנויות שלך') + (unknown ? (unknown === 1 ? ', למוצר אחד אין מחיר' : ', ל־' + unknown + ' מוצרים אין מחיר') : '')));
    // the rows, in the order of the aisles
    var kids = [];
    Object.keys(CATS).forEach(function (c) {
      var g = open.filter(function (l) { return (CATS[l.cat] ? l.cat : 'other') === c; }); if (!g.length) return;
      kids.push(el('div', { class: 'st-g' }, [CATS[c].he, el('span', null, String(g.length))]));
      g.forEach(function (l) { kids.push(rowEl(l, cur)); });
    });
    if (done.length) { kids.push(el('div', { class: 'st-cart' }, '🛒 בעגלה (' + done.length + ')')); done.forEach(function (l) { kids.push(rowEl(l, cur)); }); }
    if (!list.length) kids.push(el('p', { style: 'text-align:center;color:#5B6A64;padding:30px 10px' }, 'הרשימה ריקה. אפשר להוסיף למטה, או בקול עם המיקרופון.'));
    var y = X.body.scrollTop; X.body.replaceChildren.apply(X.body, kids); X.body.scrollTop = y;
    if (n && !open.length && !X.won) { X.won = true; win(); } else if (open.length) X.won = false;
  }
  function imgEl(l) {
    var u = window.HCImg && window.HCImg(l); if (!u || l.done) return null;
    var im = el('img', { class: 'st-img', src: u, alt: '', loading: 'lazy' }); im.onerror = function () { var r = im.parentNode; im.remove(); if (r) r.classList.remove('im'); }; return im;
  }
  function rowEl(l, cur) {
    var p = priceIn(l, cur), q = l.qty || 1, im = imgEl(l);
    var b = el('button', { type: 'button', class: 'st-r' + (l.done ? ' done' : '') + (im ? ' im' : ''), 'aria-pressed': String(!!l.done), 'aria-label': (l.done ? 'בעגלה: ' : '') + l.name + (q > 1 ? ', ' + q + ' יחידות' : '') },
      [el('span', { class: 'c', 'aria-hidden': 'true' }, l.done ? '✓' : ''),
       im,
       el('span', { class: 'n' }, [l.name + (q > 1 ? ' ×' + q : ''), l.note ? el('small', null, '📝 ' + l.note) : null, X && X.t0 && !l.done && l.added > X.t0 && l.by && l.by !== A.me() ? el('small', { class: 'st-new' }, '🆕 נוסף עכשיו') : null, l.deal && !l.done ? el('small', { class: 'st-deal' }, 'מבצע ב' + l.deal.chain + ': ' + l.deal.promo + (l.deal.name && l.deal.name !== l.name ? ' · ' + l.deal.name : '')) : null, l.by && !l.done ? el('small', null, 'הוסיף/ה ' + l.by) : null]),
       p ? el('span', { class: 'p' }, [ils(p.p * q), !cur ? el('small', null, p.r.chain) : p.r.promo ? el('small', null, 'מבצע') : null]) : el('span', { class: 'p' }, '')]);
    b.addEventListener('click', function () { if (b.dataset.sw) { delete b.dataset.sw; return; } toggle(l, b); });
    // a swipe sideways also puts it in the cart
    var x0 = null;
    b.addEventListener('pointerdown', function (ev) { x0 = ev.clientX; });
    b.addEventListener('pointermove', function (ev) { if (x0 == null) return; var dx = ev.clientX - x0; if (Math.abs(dx) > 8) b.style.transform = 'translateX(' + dx + 'px)'; });
    var end = function (ev) { if (x0 == null) return; var dx = (ev.clientX || x0) - x0; x0 = null; b.style.transform = ''; if (Math.abs(dx) > 70) { b.dataset.sw = '1'; toggle(l, b); } };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', function () { x0 = null; b.style.transform = ''; });
    return b;
  }
  // "תוסיף חלב ולחם" -> חלב, לחם
  function heard(t) {
    t = String(t || '').trim().replace(/^(תוסיפ[יו]?|תוסיף|הוסיפ[יו]?|הוסף|צריך|צריכה|צריכים|לקנות|תקנה|תקני|קנה|קני)\s+/, '').replace(/[.!?]+$/, '');
    return t.split(/\s*,\s*|\s+וגם\s+|\s+ו(?=[א-ת]{2,})/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; }).join(', ');
  }
  function listen(SR, mic) {
    if (X.rec) { try { X.rec.stop(); } catch (e) {} return; }
    var r = new SR(); r.lang = 'he-IL'; r.interimResults = true; r.maxAlternatives = 1; X.rec = r; mic.classList.add('on');
    var bub = el('div', { class: 'st-heard', role: 'status' }, 'מקשיבים… אמרו מה להוסיף'); X.el.append(bub);
    var last = '';
    r.onresult = function (ev) { last = Array.from(ev.results).map(function (x) { return x[0].transcript; }).join(' '); bub.textContent = '🎤 ' + last; };
    r.onerror = function () { bub.textContent = 'לא שמעתי. נסו שוב.'; };
    r.onend = function () {
      if (!X) return; X.rec = null; mic.classList.remove('on');
      var t = heard(last); if (t) { addMany(t); bub.textContent = '✓ נוסף: ' + t; buzz(20); later(); }
      setTimeout(function () { bub.remove(); }, 1800);
    };
    try { r.start(); } catch (e) { X.rec = null; mic.classList.remove('on'); bub.remove(); }
  }
  function win() {
    buzz([60, 40, 60, 40, 160]);
    var w = el('div', { class: 'st-win', role: 'alertdialog', 'aria-label': 'הכול בעגלה' });
    w.innerHTML = '<canvas aria-hidden="true"></canvas>';
    var go = el('button', { class: 'st-btn y', onclick: function () { close(); var f = document.getElementById('finish'); if (f && !f.disabled) f.click(); } }, 'סיימתי, להכניס הכול למלאי');
    w.append(el('div', { class: 'in' }, [el('h2', null, 'הכול בעגלה! 🎉'), el('p', null, 'כשמסיימים, מה שנקנה עובר למלאי עם תאריכי תפוגה.'), go, el('button', { class: 'st-btn w', onclick: function () { w.remove(); } }, 'עוד רגע')]));
    X.el.append(w); go.focus();
    if (!REDUCE) confetti(w.querySelector('canvas'));
  }
  function confetti(cv) {
    var g = cv.getContext('2d'), W = cv.width = innerWidth * (devicePixelRatio || 1), H = cv.height = innerHeight * (devicePixelRatio || 1), cols = ['#C77A0A', '#FFFFFF', '#7FD1A8', '#D64545'];
    var P = Array.from({ length: 120 }, function () { return { x: Math.random() * W, y: -Math.random() * H * 0.5, vx: (Math.random() - 0.5) * W * 0.004, vy: Math.random() * H * 0.006 + H * 0.004, r: Math.random() * 6 + 4, a: Math.random() * 6, c: cols[Math.floor(Math.random() * 4)] }; });
    var t0 = performance.now(), step = function (now) { if (!X || !cv.isConnected) return; g.clearRect(0, 0, W, H); P.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.a += 0.1; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); }); if (now - t0 < 3500) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- where the basket is cheapest ---------- */
  function openBasket() {
    var e = shell('איפה הסל הכי זול'); X.mode = 'basket';
    e.append(el('div', { class: 'st-hd' }, [el('button', { class: 'st-x', 'aria-label': 'סגירה', onclick: close }, '✕'), el('div', { class: 'st-sum' }, [el('b', null, 'איפה הסל הכי זול'), el('small', null, 'כל הרשימה, לפי המחירים בסניפים שבחרת')]), el('span')]));
    X.body = el('div', { class: 'st-body', style: 'padding-bottom:24px' }, el('p', { style: 'text-align:center;padding:30px' }, 'מחשבים…')); e.append(X.body);
    e.querySelector('.st-x').focus();
    var open = all('list').filter(function (l) { return !l.done; });
    loadPrices(open.map(function (l) { return codeOf(l.name); }).filter(Boolean));
    var tries = 0, wait = function () { if (!X) return; var PR = A.prices(), miss = open.filter(function (l) { var c = codeOf(l.name); return c && !(c in PR); }).length; if (miss && tries++ < 20) return setTimeout(wait, 300); basket(open); };
    wait();
    api('GET', '/api/stores/mine').then(function (j) { if (X) { X.branches = j.branches || []; if (X.drawn) mapIn(); } }, function () {});
  }
  function basket(open) {
    var items = open.map(function (l) { return { l: l, rows: rowsOf(l) || [] }; }), withP = items.filter(function (x) { return x.rows.length; });
    var S = {};
    withP.forEach(function (x) { x.rows.forEach(function (r) { var s = S[r.chain] = S[r.chain] || { chain: r.chain, sid: r.sid, total: 0, n: 0, prices: {} }; var v = eff(r) * (x.l.qty || 1); s.total += v; s.n++; s.prices[x.l.id] = v; }); });
    var list = Object.keys(S).map(function (k) { return S[k]; }).sort(function (a, b) { return (b.n - a.n) || a.total - b.total; });
    var kids = [];
    if (!list.length) {
      kids.push(el('div', { class: 'bk-row' }, [el('b', null, 'אין עדיין מחירים לרשימה'), el('p', null, 'המחירים מגיעים ממוצרים שיש להם ברקוד. סורקים ברקוד במסך המוצר (לוחצים על שם המוצר), ואז ההשוואה מתמלאת.')]));
      X.body.replaceChildren.apply(X.body, kids); return;
    }
    var best = list[0], full = list.filter(function (s) { return s.n === best.n; }), worst = full[full.length - 1], save = worst.total - best.total;
    kids.push(el('div', { class: 'bk-best' }, [el('span', null, 'הסל הכי זול'), el('b', null, best.chain + ': ' + ils(best.total)),
      el('p', null, best.n + ' מתוך ' + open.length + ' מוצרים' + (save >= 1 ? '. חוסכים ' + ils(save) + ' לעומת ' + worst.chain : '') + (withP.length < open.length ? (open.length - withP.length === 1 ? '. למוצר אחד עוד אין מחיר.' : '. ל־' + (open.length - withP.length) + ' מוצרים עוד אין מחיר.') : '.'))]));
    // two stores: the cheaper of the two for each item that the best one has
    var pair = null;
    list.slice(1).forEach(function (s) {
      var tot = 0, moved = [];
      withP.forEach(function (x) { var a = best.prices[x.l.id], b = s.prices[x.l.id]; if (a == null) return; if (b != null && b < a - 0.05) { tot += b; moved.push(x.l.name); } else tot += a; });
      var gain = best.total - tot; if (moved.length && gain >= 8 && (!pair || gain > pair.gain)) pair = { s: s, gain: gain, moved: moved };
    });
    if (pair) kids.push(el('div', { class: 'bk-split' }, [el('b', null, '💡 בשתי חנויות חוסכים עוד ' + ils(pair.gain)), el('p', { style: 'margin:4px 0 0' }, 'לקנות ב' + pair.s.chain + ': ' + pair.moved.slice(0, 6).join(', ') + (pair.moved.length > 6 ? ' ועוד ' + (pair.moved.length - 6) : '') + '. את השאר ב' + best.chain + '.')]));
    X.mapBox = el('div', { class: 'bk-map', role: 'img', 'aria-label': 'מפת הסניפים' }); X.mapBox.hidden = true; kids.push(X.mapBox);
    var max = Math.max.apply(null, list.map(function (s) { return s.total; }));
    list.forEach(function (s, i) {
      var missing = withP.filter(function (x) { return s.prices[x.l.id] == null; }).map(function (x) { return x.l.name; });
      var bar = el('i'); var row = el('div', { class: 'bk-row' + (i === 0 ? ' top' : '') }, [el('div', { class: 't' }, [el('span', null, (i === 0 ? '🏆 ' : '') + s.chain), el('span', null, ils(s.total))]), el('div', { class: 'bk-bar' }, bar),
        el('small', null, s.n + ' מוצרים' + (missing.length ? ', חסר כאן: ' + missing.slice(0, 4).join(', ') + (missing.length > 4 ? '…' : '') : ', הכול נמצא'))]);
      row.dataset.sid = s.sid || ''; kids.push(row);
      requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = Math.max(6, s.total / max * 100) + '%'; }); });
    });
    kids.push(el('p', { style: 'font-size:13px;color:#7A8782;margin:12px 6px' }, 'המחירים מהקבצים שהרשתות מפרסמות לפי חוק, מעודכנים פעם ביום. מחיר מבצע נחשב כשהוא מופיע בקובץ. כדאי לבדוק בקופה.'));
    X.body.replaceChildren.apply(X.body, kids); X.list = list; X.drawn = true;
    if (X.branches) mapIn();
  }
  function mapIn() {
    var bs = (X.branches || []).filter(function (b) { return b.lat != null && b.lon != null; }); if (!bs.length || !X.mapBox || X.map) return;
    try { var c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }
    if (!document.getElementById('ml-css')) { var l = document.createElement('link'); l.id = 'ml-css'; l.rel = 'stylesheet'; l.href = '/vendor/maplibre/maplibre-gl.css'; document.head.appendChild(l); }
    import('/vendor/maplibre/maplibre-gl.mjs').then(function (ml) {
      if (!X || X.map) return; X.mapBox.hidden = false;
      var map = X.map = new ml.Map({ container: X.mapBox, style: 'https://tiles.openfreemap.org/styles/liberty', center: [bs[0].lon, bs[0].lat], zoom: 11, attributionControl: { compact: true } });
      var top = X.list && X.list[0], b = new ml.LngLatBounds(), seen = {};
      bs.forEach(function (br) {
        var s = (X.list || []).filter(function (x) { return x.sid === br.sid || x.chain === br.show; })[0];
        var k = br.lat.toFixed(3) + ',' + br.lon.toFixed(3), n = seen[k] = (seen[k] || 0) + 1, off = (n - 1) * 0.004;   // branches in one town sit side by side
        var pin = el('div', { class: 'bk-pin' + (s && top && s === top ? ' top' : '') }, (br.show || br.chain) + (s ? ' ' + ils(s.total) : ''));
        new ml.Marker({ element: pin }).setLngLat([br.lon + off, br.lat - off * 0.4]).addTo(map); b.extend([br.lon + off, br.lat]);
      });
      map.on('load', function () { map.fitBounds(b, { padding: 50, maxZoom: 13, duration: 0 }); });
    }).catch(function () {});
  }

  window.HaniaStore = { store: openStore, basket: openBasket, close: close, _t: { heard: heard } };
})();
