/* Liste des documents : choix de la démarche, cases cochées gardées sur l'appareil */
(function () {
  var lists = document.querySelectorAll('.doc-list');
  if (!lists.length) return;
  var links = document.querySelectorAll('.doc-choice a');
  var KEY = 'ardant-morvan-documents';
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* stockage indisponible */ }

  function progress(list) {
    var total = list.querySelectorAll('input').length, done = list.querySelectorAll('input:checked').length;
    list.querySelector('.doc-count').textContent = done + (done > 1 ? ' documents prêts' : ' document prêt') + ' sur ' + total;
    list.querySelector('progress').value = done;
  }
  function show() {
    var id = location.hash.slice(1);
    var known = Array.prototype.some.call(lists, function (list) { return list.dataset.motif === id; });
    if (!known) id = lists[0].dataset.motif;
    lists.forEach(function (list) { list.hidden = list.dataset.motif !== id; });
    links.forEach(function (link) {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    });
  }

  lists.forEach(function (list) {
    list.querySelectorAll('input').forEach(function (box) { box.checked = !!saved[box.id]; });
    progress(list);
    list.addEventListener('change', function (event) {
      if (event.target.checked) saved[event.target.id] = 1; else delete saved[event.target.id];
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* la liste reste utilisable */ }
      progress(list);
    });
  });

  document.getElementById('doc-print').addEventListener('click', function () { window.print(); });
  var share = document.getElementById('doc-share');
  share.hidden = !navigator.share;
  share.addEventListener('click', function () {
    var list = document.querySelector('.doc-list:not([hidden])');
    var lines = Array.prototype.map.call(list.querySelectorAll('label'), function (item) {
      return (item.querySelector('input').checked ? '[x] ' : '[ ] ') + item.textContent.trim();
    });
    navigator.share({ title: 'Documents à préparer', text: list.querySelector('h2').textContent + '\n\n' + lines.join('\n') })
      .catch(function () { /* partage annulé */ });
  });

  window.addEventListener('hashchange', show);
  show();
})();
