/* White Dragon Invoice. UK-first rework of sunergos-ro/invoice-generator (MIT, © 2025 Sunergos Invoice Generator). 2 Dec 2026. */
(function () {
  'use strict';
  var KEY = 'wdinv-v1', CKEY = 'wdinv-clients';
  var f = document.getElementById('editor');
  var $ = function (id) { return document.getElementById(id); };
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var today = new Date(), in30 = new Date(Date.now() + 30 * 864e5);
  var DEF = { fromName: '', fromAddr: '', fromEmail: '', vatReg: false, vatNo: '', logo: '', toName: '', toAddr: '',
    number: '0001', issued: iso(today), due: iso(in30), currency: 'GBP', payment: '', notes: '',
    items: [{ d: '', q: 1, p: 0, v: 20 }] };
  var S;
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = Object.assign({}, DEF); }
  if (!Array.isArray(S.items) || !S.items.length) S.items = DEF.items.slice();

  function money(n) { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: S.currency }).format(n || 0); }
  function date(s) { if (!s) return ''; var d = new Date(s + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { say('Could not save in this browser'); } }
  function say(m) { var t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(function () { t.classList.remove('on'); }, 1800); }
  function text(id, v) { $(id).textContent = v || ''; }

  function fillForm() {
    ['fromName', 'fromAddr', 'fromEmail', 'vatNo', 'toName', 'toAddr', 'number', 'issued', 'due', 'currency', 'payment', 'notes'].forEach(function (k) { f.elements[k].value = S[k] || ''; });
    f.elements.vatReg.checked = !!S.vatReg;
    renderItems();
  }
  function itemRow(it, i) {
    var row = document.createElement('div'); row.className = 'item';
    function field(label, cls, el) { var l = document.createElement('label'); l.className = cls; l.textContent = label; l.appendChild(el); return l; }
    var d = document.createElement('input'); d.value = it.d; d.placeholder = 'What you did or sold';
    var q = document.createElement('input'); q.type = 'number'; q.min = '0'; q.step = 'any'; q.inputMode = 'decimal'; q.value = it.q;
    var p = document.createElement('input'); p.type = 'number'; p.min = '0'; p.step = '0.01'; p.inputMode = 'decimal'; p.value = it.p;
    var v = document.createElement('select');
    [[20, '20%'], [5, '5%'], [0, '0%'], [-1, 'Exempt']].forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; if (+it.v === o[0]) op.selected = true; v.appendChild(op); });
    var x = document.createElement('button'); x.type = 'button'; x.className = 'remove'; x.setAttribute('aria-label', 'Remove item ' + (i + 1)); x.textContent = '×';
    d.addEventListener('input', function () { it.d = d.value; update(); });
    q.addEventListener('input', function () { it.q = parseFloat(q.value) || 0; update(); });
    p.addEventListener('input', function () { it.p = parseFloat(p.value) || 0; update(); });
    v.addEventListener('change', function () { it.v = +v.value; update(); });
    x.addEventListener('click', function () { S.items.splice(i, 1); if (!S.items.length) S.items.push({ d: '', q: 1, p: 0, v: 20 }); renderItems(); update(); });
    row.appendChild(field('Description', 'desc', d)); row.appendChild(field('Qty', 'qty', q)); row.appendChild(field('Unit price', 'price', p));
    row.appendChild(field('VAT', 'vat vat-only', v)); row.appendChild(x);
    return row;
  }
  function renderItems() { var box = $('items'); box.textContent = ''; S.items.forEach(function (it, i) { box.appendChild(itemRow(it, i)); }); }

  function update() {
    document.body.classList.toggle('no-vat', !S.vatReg);
    text('pNumber', S.number); text('pIssued', date(S.issued)); text('pDue', date(S.due)); text('pVatNo', S.vatNo);
    text('pFromName', S.fromName || 'Your business name'); text('pFromAddr', S.fromAddr); text('pFromEmail', S.fromEmail);
    text('pToName', S.toName || 'Client name'); text('pToAddr', S.toAddr); text('pPayment', S.payment); text('pNotes', S.notes);
    var logo = $('pLogo'); if (S.logo) { logo.src = S.logo; logo.hidden = false; } else { logo.hidden = true; logo.removeAttribute('src'); }
    $('logoRemove').hidden = !S.logo;
    var tb = $('pItems'); tb.textContent = '';
    var sub = 0, vatBy = {};
    S.items.forEach(function (it) {
      var amt = (it.q || 0) * (it.p || 0); sub += amt;
      if (S.vatReg && it.v > 0) vatBy[it.v] = (vatBy[it.v] || 0) + amt * it.v / 100;
      var tr = document.createElement('tr');
      [[it.d || '—', ''], [String(it.q), 'num'], [money(it.p), 'num'], [it.v < 0 ? 'Exempt' : it.v + '%', 'num vat-only'], [money(amt), 'num']].forEach(function (c) { var td = document.createElement('td'); td.textContent = c[0]; td.className = c[1]; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    var tot = $('pTotals'); tot.textContent = '';
    function line(k, v, cls) { var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; if (cls) { dt.className = cls; dd.className = cls; } tot.appendChild(dt); tot.appendChild(dd); }
    var vat = 0;
    if (S.vatReg) { line('Subtotal (excl. VAT)', money(sub)); Object.keys(vatBy).sort(function (a, b) { return b - a; }).forEach(function (r) { vat += vatBy[r]; line('VAT at ' + r + '%', money(vatBy[r])); }); }
    var total = sub + vat;
    line('Total due', money(total), 'grand');
    text('pTotalDue', money(total) + (S.due ? ' due ' + date(S.due) : ''));
    document.title = (S.number ? 'Invoice ' + S.number : 'Invoice') + (S.toName ? ' – ' + S.toName : '');
    save();
  }

  f.addEventListener('input', function (e) {
    var el = e.target; if (!el.name || el.name === 'logo') return;
    S[el.name] = el.type === 'checkbox' ? el.checked : el.value; update();
  });
  f.addEventListener('change', function (e) { if (e.target.name === 'vatReg') { S.vatReg = e.target.checked; update(); } });
  f.elements.logo.addEventListener('change', function () {
    var file = f.elements.logo.files[0]; if (!file) return;
    if (file.size > 400000) { say('Please use a logo under 400 KB'); f.elements.logo.value = ''; return; }
    var r = new FileReader(); r.onload = function () { S.logo = r.result; update(); }; r.readAsDataURL(file);
  });
  $('logoRemove').addEventListener('click', function () { S.logo = ''; f.elements.logo.value = ''; update(); });
  $('addItem').addEventListener('click', function () { S.items.push({ d: '', q: 1, p: 0, v: S.items.length ? S.items[S.items.length - 1].v : 20 }); renderItems(); update(); var ds = $('items').querySelectorAll('.desc input'); ds[ds.length - 1].focus(); });
  $('print').addEventListener('click', function () { if (window.loopTrack) window.loopTrack('print', {}); window.print(); });
  $('newInv').addEventListener('click', function () {
    var n = String(S.number || '0').replace(/(\d+)(?!.*\d)/, function (m) { return String(+m + 1).padStart(m.length, '0'); });
    S.number = n; S.toName = ''; S.toAddr = ''; S.notes = ''; S.items = [{ d: '', q: 1, p: 0, v: S.vatReg ? 20 : 0 }];
    S.issued = iso(new Date()); S.due = iso(new Date(Date.now() + 30 * 864e5));
    fillForm(); update(); say('New invoice ' + n + '. Your details are kept.');
  });
  function clients() { try { return JSON.parse(localStorage.getItem(CKEY) || '[]'); } catch (e) { return []; } }
  function renderClients() {
    var sel = $('clientPick'); while (sel.options.length > 1) sel.remove(1);
    clients().forEach(function (c, i) { var o = document.createElement('option'); o.value = i; o.textContent = c.name; sel.appendChild(o); });
  }
  $('clientSave').addEventListener('click', function () {
    if (!S.toName) { say('Add a client name first'); return; }
    var cs = clients().filter(function (c) { return c.name !== S.toName; }); cs.push({ name: S.toName, addr: S.toAddr });
    localStorage.setItem(CKEY, JSON.stringify(cs)); renderClients(); say('Client saved on this device');
  });
  $('clientPick').addEventListener('change', function (e) {
    var c = clients()[e.target.value]; if (!c) return; S.toName = c.name; S.toAddr = c.addr; f.elements.toName.value = c.name; f.elements.toAddr.value = c.addr; update();
  });
  fillForm(); renderClients(); update();
})();
