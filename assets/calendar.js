/* 123calendar.online — interactive printable calendar (no dependencies) */
(function () {
  'use strict';
  var H = window.CalHolidays;
  var app = document.getElementById('cal-app');
  if (!app || !H) return;

  var $ = function (id) { return document.getElementById(id); };
  var today = new Date();

  var state = {
    year: parseInt(app.dataset.year, 10) || today.getFullYear(),
    month: parseInt(app.dataset.month, 10) || (today.getMonth() + 1),
    weekStart: 0,
    holidays: app.dataset.holidays !== 'off',
    observances: app.dataset.observances === 'on',
    font: 'inherit',
    textSize: 12,
    dateSize: 15,
    rowH: 96
  };

  /* ---------- notes storage ---------- */
  function noteKey() { return 'c123:' + state.year + '-' + state.month; }
  function loadNotes() {
    try { return JSON.parse(localStorage.getItem(noteKey()) || '{}'); }
    catch (e) { return {}; }
  }
  function saveNotes(obj) {
    try { localStorage.setItem(noteKey(), JSON.stringify(obj)); } catch (e) { /* private mode */ }
  }
  function setNote(day, text) {
    var n = loadNotes();
    if (text && text.trim()) n[day] = text; else delete n[day];
    saveNotes(n);
  }
  function loadTitle() {
    try { return localStorage.getItem('c123:title:' + noteKey()) || ''; } catch (e) { return ''; }
  }
  function saveTitle(t) {
    try { localStorage.setItem('c123:title:' + noteKey(), t); } catch (e) { }
  }

  /* ---------- render ---------- */
  function weekdayOrder() {
    var o = [];
    for (var i = 0; i < 7; i++) o.push((i + state.weekStart) % 7);
    return o;
  }

  function holidayMap() {
    var map = {};
    if (!state.holidays && !state.observances) return map;
    H.holidaysFor(state.year, state.month).forEach(function (h) {
      if (h.federal ? state.holidays : state.observances) {
        (map[h.day] = map[h.day] || []).push(h);
      }
    });
    return map;
  }

  function render() {
    var y = state.year, m = state.month;
    var dim = H.daysInMonth(y, m);
    var firstDow = H.dow(y, m, 1);
    var order = weekdayOrder();
    var lead = (firstDow - state.weekStart + 7) % 7;
    var cells = lead + dim;
    var rows = Math.ceil(cells / 7);
    var hmap = holidayMap();
    var notes = loadNotes();
    var isThisMonth = (y === today.getFullYear() && m === today.getMonth() + 1);

    var html = '<table class="cal-table"><thead><tr>';
    order.forEach(function (d) {
      html += '<th class="' + (d === 0 || d === 6 ? 'we' : '') + '">' + H.DAYS_SHORT[d] + '</th>';
    });
    html += '</tr></thead><tbody>';

    var day = 1;
    for (var r = 0; r < rows; r++) {
      html += '<tr>';
      for (var c = 0; c < 7; c++) {
        var idx = r * 7 + c;
        var wd = order[c];
        var we = (wd === 0 || wd === 6);
        if (idx < lead || day > dim) {
          html += '<td class="pad' + (we ? ' we' : '') + '"></td>';
        } else {
          var hs = hmap[day] || [];
          var cls = (we ? 'we ' : '') + (hs.length ? 'hol ' : '') +
            (isThisMonth && day === today.getDate() ? 'today' : '');
          html += '<td class="' + cls.trim() + '" data-day="' + day + '">' +
            '<span class="d-num">' + day + '</span>';
          hs.forEach(function (h) { html += '<span class="d-hol">' + esc(h.name) + '</span>'; });
          html += '<span class="d-note" contenteditable="true" data-day="' + day + '">' +
            esc(notes[day] || '') + '</span></td>';
          day++;
        }
      }
      html += '</tr>';
    }
    html += '</tbody></table>';

    var sheet = $('cal-grid');
    sheet.innerHTML = html;
    applyStyle();

    var titleEl = $('cal-title');
    if (titleEl) {
      var saved = loadTitle();
      titleEl.textContent = saved || (H.MONTHS[m - 1] + ' ' + y);
    }
    if ($('year-sel')) $('year-sel').value = String(y);
    if ($('month-sel')) $('month-sel').value = String(m);
    updateUrlLabel();
    bindNotes();
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function applyStyle() {
    var sheet = $('cal-grid');
    sheet.querySelectorAll('.d-note').forEach(function (n) {
      n.style.fontSize = state.textSize + 'px';
      n.style.fontFamily = state.font;
    });
    sheet.querySelectorAll('.d-num').forEach(function (n) {
      n.style.fontSize = state.dateSize + 'px';
    });
    sheet.querySelectorAll('td').forEach(function (td) { td.style.height = state.rowH + 'px'; });
    var t = $('cal-title');
    if (t) t.style.fontFamily = state.font;
  }

  function bindNotes() {
    $('cal-grid').querySelectorAll('.d-note').forEach(function (el) {
      el.addEventListener('input', function () {
        setNote(el.dataset.day, el.textContent);
        flashSaved();
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.stopPropagation(); }
      });
    });
  }

  var savedTimer;
  function flashSaved() {
    var n = $('save-note');
    if (!n) return;
    n.textContent = '✓ Saved automatically in this browser';
    n.style.opacity = '1';
    clearTimeout(savedTimer);
    savedTimer = setTimeout(function () { n.style.opacity = '.55'; }, 1600);
  }

  function updateUrlLabel() {
    var lbl = $('cal-month-label');
    if (lbl) lbl.textContent = H.MONTHS[state.month - 1] + ' ' + state.year;
  }

  /* ---------- navigation ---------- */
  function go(delta) {
    var m = state.month + delta, y = state.year;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    state.month = m; state.year = y;
    render();
  }

  /* ---------- canvas render (for PNG / PDF) ---------- */
  function drawCanvas() {
    var y = state.year, m = state.month;
    var dim = H.daysInMonth(y, m);
    var firstDow = H.dow(y, m, 1);
    var order = weekdayOrder();
    var lead = (firstDow - state.weekStart + 7) % 7;
    var rows = Math.ceil((lead + dim) / 7);
    var hmap = holidayMap();
    var notes = loadNotes();

    var W = 1680, pad = 28;
    var titleH = 96, headH = 56;
    var cellW = (W - pad * 2) / 7;
    var cellH = 168;
    var H_ = titleH + headH + rows * cellH + pad * 2;

    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H_;
    var x = cv.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H_);

    var titleEl = $('cal-title');
    var titleText = titleEl ? titleEl.textContent.trim() : (H.MONTHS[m - 1] + ' ' + y);
    x.fillStyle = '#0f172a';
    x.font = '700 44px Georgia, "Times New Roman", serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(titleText, W / 2, pad + titleH / 2 - 6);

    var gridTop = pad + titleH;
    // weekday header
    order.forEach(function (d, i) {
      var cx = pad + i * cellW;
      x.fillStyle = (d === 0 || d === 6) ? '#0f766e' : '#0d9488';
      x.fillRect(cx, gridTop, cellW, headH);
      x.fillStyle = '#ffffff';
      x.font = '700 20px Arial, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(H.DAYS_SHORT[d].toUpperCase(), cx + cellW / 2, gridTop + headH / 2);
    });

    var bodyTop = gridTop + headH;
    var day = 1;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < 7; c++) {
        var idx = r * 7 + c;
        var cx2 = pad + c * cellW, cy = bodyTop + r * cellH;
        var wd = order[c], we = (wd === 0 || wd === 6);
        var filled = !(idx < lead || day > dim);
        x.fillStyle = filled ? (we ? '#fafdfd' : '#ffffff') : '#f8fafc';
        x.fillRect(cx2, cy, cellW, cellH);
        x.strokeStyle = '#cbd5e1'; x.lineWidth = 1.4;
        x.strokeRect(cx2 + 0.5, cy + 0.5, cellW, cellH);
        if (!filled) continue;

        var hs = hmap[day] || [];
        x.textAlign = 'left'; x.textBaseline = 'top';
        x.fillStyle = (we || hs.length) ? '#e11d48' : '#0f172a';
        x.font = '700 26px Arial, sans-serif';
        x.fillText(String(day), cx2 + 12, cy + 10);

        var ty = cy + 46;
        x.font = '600 14px Arial, sans-serif';
        x.fillStyle = '#e11d48';
        hs.forEach(function (h) {
          ty = wrapText(x, h.name, cx2 + 12, ty, cellW - 22, 17, 2);
        });
        var note = notes[day];
        if (note) {
          x.font = '400 15px Arial, sans-serif';
          x.fillStyle = '#334155';
          wrapText(x, note, cx2 + 12, ty + 4, cellW - 22, 19, 5);
        }
        day++;
      }
    }

    // footer credit
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#94a3b8'; x.font = '400 15px Arial, sans-serif';
    x.fillText('123calendar.online', W / 2, H_ - 8);
    return cv;
  }

  function wrapText(ctx, text, x0, y0, maxW, lh, maxLines) {
    var words = String(text).split(/\s+/), line = '', y = y0, lines = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x0, y); y += lh; lines++; line = words[i];
        if (lines >= maxLines) return y;
      } else { line = test; }
    }
    if (line) { ctx.fillText(line, x0, y); y += lh; }
    return y;
  }

  function fileBase() {
    return (H.MONTHS[state.month - 1] + '-' + state.year + '-calendar').toLowerCase();
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- minimal PDF writer (embeds a JPEG, no libraries) ---------- */
  function bytesOf(str) {
    var a = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) a[i] = str.charCodeAt(i) & 0xff;
    return a;
  }
  function buildPdf(jpeg, iw, ih) {
    var landscape = iw >= ih;
    var pw = landscape ? 792 : 612, ph = landscape ? 612 : 792, mg = 22;
    var sc = Math.min((pw - mg * 2) / iw, (ph - mg * 2) / ih);
    var dw = iw * sc, dh = ih * sc;
    var px = (pw - dw) / 2, py = (ph - dh) / 2;
    var content = 'q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' +
      px.toFixed(2) + ' ' + py.toFixed(2) + ' cm /Im0 Do Q';

    var parts = [], offsets = [], pos = 0;
    function push(b) { parts.push(b); pos += b.length; }
    push(bytesOf('%PDF-1.4\n%âãÏÓ\n'));
    offsets[1] = pos; push(bytesOf('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n'));
    offsets[2] = pos; push(bytesOf('2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n'));
    offsets[3] = pos; push(bytesOf('3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + pw + ' ' + ph +
      ']/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>\nendobj\n'));
    offsets[4] = pos;
    push(bytesOf('4 0 obj\n<</Type/XObject/Subtype/Image/Width ' + iw + '/Height ' + ih +
      '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpeg.length + '>>\nstream\n'));
    push(jpeg);
    push(bytesOf('\nendstream\nendobj\n'));
    offsets[5] = pos;
    push(bytesOf('5 0 obj\n<</Length ' + content.length + '>>\nstream\n' + content + '\nendstream\nendobj\n'));
    var xrefPos = pos;
    var xref = 'xref\n0 6\n0000000000 65535 f \n';
    for (var i = 1; i <= 5; i++) xref += ('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n';
    push(bytesOf(xref + 'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n' + xrefPos + '\n%%EOF\n'));

    var total = 0, i2;
    for (i2 = 0; i2 < parts.length; i2++) total += parts[i2].length;
    var out = new Uint8Array(total), o = 0;
    for (i2 = 0; i2 < parts.length; i2++) { out.set(parts[i2], o); o += parts[i2].length; }
    return out;
  }

  function exportPng() {
    var cv = drawCanvas();
    cv.toBlob(function (b) { if (b) download(b, fileBase() + '.png'); }, 'image/png');
  }
  function exportPdf() {
    var cv = drawCanvas();
    cv.toBlob(function (b) {
      if (!b) return;
      var fr = new FileReader();
      fr.onload = function () {
        var jpeg = new Uint8Array(fr.result);
        var pdf = buildPdf(jpeg, cv.width, cv.height);
        download(new Blob([pdf], { type: 'application/pdf' }), fileBase() + '.pdf');
      };
      fr.readAsArrayBuffer(b);
    }, 'image/jpeg', 0.94);
  }

  /* ---------- controls ---------- */
  function bind(id, ev, fn) { var el = $(id); if (el) el.addEventListener(ev, fn); }

  bind('cal-prev', 'click', function () { go(-1); });
  bind('cal-next', 'click', function () { go(1); });
  bind('btn-print', 'click', function () { window.print(); });
  bind('btn-png', 'click', exportPng);
  bind('btn-pdf', 'click', exportPdf);
  bind('btn-today', 'click', function () {
    state.year = today.getFullYear(); state.month = today.getMonth() + 1; render();
  });
  bind('btn-clear', 'click', function () {
    if (!confirm('Clear all notes on this month? This cannot be undone.')) return;
    saveNotes({}); saveTitle(''); render();
  });
  bind('year-sel', 'change', function () { state.year = parseInt(this.value, 10); render(); });
  bind('month-sel', 'change', function () { state.month = parseInt(this.value, 10); render(); });
  bind('hol-toggle', 'change', function () { state.holidays = this.checked; render(); });
  bind('obs-toggle', 'change', function () { state.observances = this.checked; render(); });
  bind('week-start', 'change', function () { state.weekStart = parseInt(this.value, 10); render(); });
  bind('font-sel', 'change', function () { state.font = this.value; applyStyle(); });
  bind('text-size', 'change', function () { state.textSize = parseInt(this.value, 10); applyStyle(); });
  bind('date-size', 'change', function () { state.dateSize = parseInt(this.value, 10); applyStyle(); });
  bind('row-height', 'change', function () { state.rowH = parseInt(this.value, 10); applyStyle(); });

  var titleEl = $('cal-title');
  if (titleEl) {
    titleEl.addEventListener('input', function () { saveTitle(titleEl.textContent); flashSaved(); });
    titleEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
  }

  // populate year/month selects
  var ys = $('year-sel');
  if (ys && !ys.options.length) {
    var base = today.getFullYear();
    for (var yy = base - 2; yy <= base + 4; yy++) {
      var o = document.createElement('option');
      o.value = String(yy); o.textContent = String(yy);
      ys.appendChild(o);
    }
  }
  var ms = $('month-sel');
  if (ms && !ms.options.length) {
    H.MONTHS.forEach(function (name, i) {
      var o = document.createElement('option');
      o.value = String(i + 1); o.textContent = name;
      ms.appendChild(o);
    });
  }
  if ($('hol-toggle')) $('hol-toggle').checked = state.holidays;
  if ($('obs-toggle')) $('obs-toggle').checked = state.observances;

  render();
})();
