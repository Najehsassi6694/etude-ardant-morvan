/* Application installable : service worker, bouton d'installation, état hors connexion */
(function () {
  var root = document.documentElement;
  var installEvent = null;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* le site fonctionne aussi sans */ });
    });
  }

  // Le navigateur propose l'installation : on garde l'événement pour le bouton
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    installEvent = event;
  });
  window.addEventListener('appinstalled', function () {
    installEvent = null;
    root.classList.add('is-installed');
  });

  var ua = navigator.userAgent;
  var isIos = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var platform = isIos ? 'ios' : /Android/.test(ua) ? 'android' : 'desktop';

  var dialog = document.getElementById('install-help');
  function showHelp() {
    dialog.querySelectorAll('[data-platform]').forEach(function (el) {
      el.hidden = el.getAttribute('data-platform') !== platform;
    });
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
  }

  document.querySelectorAll('[data-install]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!installEvent) { showHelp(); return; }
      var event = installEvent;
      installEvent = null; // l'événement ne peut servir qu'une fois
      event.prompt();
    });
  });
  if (dialog) {
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
    });
  }

  // Bandeau « hors connexion »
  var offline = document.getElementById('offline-bar');
  function updateOnline() { offline.hidden = navigator.onLine; }
  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
  updateOnline();
})();
