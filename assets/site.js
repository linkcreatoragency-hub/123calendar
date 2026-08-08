/* 123calendar.online — shared site scripts */
(function () {
  var t = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (t && links) {
    t.addEventListener('click', function () { links.classList.toggle('open'); });
  }
  // Mobile: let submenu parents open on tap without navigating away
  if (window.matchMedia && window.matchMedia('(max-width:1000px)').matches) {
    document.querySelectorAll('.has-sub > a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var sub = a.parentNode.querySelector('.submenu');
        if (sub && !a.dataset.opened) {
          e.preventDefault();
          a.dataset.opened = '1';
          sub.style.display = 'block';
        }
      });
    });
  }
})();
