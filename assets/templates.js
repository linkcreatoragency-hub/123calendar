/* 123calendar.online — blank templates & planners (autosave + print) */
(function () {
  'use strict';
  var sheet = document.querySelector('[data-tpl]');
  if (!sheet) return;
  var key = 'c123:tpl:' + sheet.dataset.tpl;

  function cells() { return sheet.querySelectorAll('[contenteditable]'); }

  function load() {
    var data = {};
    try { data = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { }
    cells().forEach(function (c, i) {
      var id = c.dataset.k || ('c' + i);
      if (data[id]) c.textContent = data[id];
    });
  }
  function save() {
    var data = {};
    cells().forEach(function (c, i) {
      var id = c.dataset.k || ('c' + i);
      var v = c.textContent.trim();
      if (v) data[id] = v;
    });
    try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { }
    var n = document.getElementById('save-note');
    if (n) { n.style.opacity = '1'; setTimeout(function () { n.style.opacity = '.55'; }, 1500); }
  }

  cells().forEach(function (c, i) {
    if (!c.dataset.k) c.dataset.k = 'c' + i;
    c.addEventListener('input', save);
  });
  load();

  var p = document.getElementById('btn-print');
  if (p) p.addEventListener('click', function () { window.print(); });

  var c2 = document.getElementById('btn-clear');
  if (c2) c2.addEventListener('click', function () {
    if (!confirm('Clear everything on this template?')) return;
    cells().forEach(function (c) { c.textContent = ''; });
    try { localStorage.removeItem(key); } catch (e) { }
  });

  var rows = document.getElementById('tpl-rows');
  if (rows) rows.addEventListener('change', function () {
    var n = parseInt(this.value, 10);
    sheet.querySelectorAll('tbody tr').forEach(function (tr, i) {
      tr.style.display = i < n ? '' : 'none';
    });
  });
})();
