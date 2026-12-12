/* Prise de rendez-vous : motif, date et heure, coordonnées */
(function () {
  var form = document.getElementById('booking-form');
  if (!form) return;

  var MORNING = ['09:00', '09:45', '10:30', '11:15'];
  var AFTERNOON = ['14:00', '14:45', '15:30', '16:15', '17:00'];
  var DURATION = 45; // minutes
  var DAY = 86400000;
  var ADDRESS = '11, rue des Écritoires, 41000 Blois';

  /* Les dates sont manipulées en texte (2027-01-14) pour ne pas dépendre du fuseau de l'appareil */
  function toTime(iso) { return Date.parse(iso + 'T00:00:00Z'); }
  function toIso(time) { return new Date(time).toISOString().slice(0, 10); }
  function format(iso, options) {
    return new Intl.DateTimeFormat('fr-FR', Object.assign({ timeZone: 'UTC' }, options)).format(new Date(toTime(iso)));
  }
  function longDate(iso) { return format(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function hour(h) { return h.replace(/^0/, '').replace(':00', ' h').replace(':', ' h '); }

  function holidays(year) {
    // Dimanche de Pâques (calendrier grégorien)
    var a = year % 19, b = Math.floor(year / 100), c = year % 100;
    var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31), day = (h + l - 7 * m + 114) % 31 + 1;
    var easter = Date.UTC(year, month - 1, day);
    return [1, 39, 50].map(function (n) { return toIso(easter + n * DAY); })
      .concat(['-01-01', '-05-01', '-05-08', '-07-14', '-08-15', '-11-01', '-11-11', '-12-25'].map(function (s) { return year + s; }));
  }
  function isWorkday(iso) {
    var weekday = new Date(toTime(iso)).getUTCDay();
    return weekday > 0 && weekday < 6 && holidays(+iso.slice(0, 4)).indexOf(iso) === -1;
  }

  var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  // L'office confirme sous 48 heures ouvrées : premier créneau le troisième jour ouvré
  var first = toTime(today);
  for (var n = 0; n < 3;) { first += DAY; if (isWorkday(toIso(first))) n++; }
  var firstDay = toIso(first), lastDay = toIso(toTime(today) + 92 * DAY);

  var state = { step: 1, date: '', time: '', month: firstDay.slice(0, 7) };
  var steps = form.querySelectorAll('[data-step]');
  var marks = document.querySelectorAll('.booking-progress li');
  var days = document.getElementById('booking-days');
  var slots = document.getElementById('booking-slots');
  var label = document.getElementById('booking-month');
  var previous = document.getElementById('booking-prev');
  var next = document.getElementById('booking-next');
  var failure = document.getElementById('booking-failure');

  function value(name) { return form.elements[name].value; }
  function setError(id, text) { document.getElementById('error-' + id).textContent = text; return !text; }

  function summary() {
    return value('motif') + ', ' + longDate(state.date) + ' à ' + hour(state.time) + ', ' + value('lieu').toLowerCase() +
      (value('notaire') === 'Pas de préférence' ? '' : ', avec ' + value('notaire'));
  }
  function showStep(number, focus) {
    state.step = number;
    steps.forEach(function (el) { el.hidden = +el.dataset.step !== number; });
    marks.forEach(function (el, i) {
      el.classList.toggle('is-done', i + 1 < number);
      if (i + 1 === number) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
    });
    if (number === 3) document.getElementById('booking-summary').textContent = summary();
    if (focus) {
      document.getElementById('rendez-vous').scrollIntoView();
      form.querySelector('[data-step="' + number + '"] h3').focus({ preventScroll: true });
    }
  }

  function drawMonth() {
    var start = toTime(state.month + '-01');
    label.textContent = format(state.month + '-01', { month: 'long', year: 'numeric' });
    previous.disabled = state.month <= firstDay.slice(0, 7);
    next.disabled = state.month >= lastDay.slice(0, 7);
    days.textContent = '';
    for (var time = start; toIso(time).slice(0, 7) === state.month; time += DAY) {
      var iso = toIso(time), button = document.createElement('button');
      button.type = 'button';
      button.textContent = +iso.slice(8);
      button.dataset.date = iso;
      button.setAttribute('aria-label', longDate(iso));
      button.setAttribute('aria-pressed', iso === state.date ? 'true' : 'false');
      button.disabled = iso < firstDay || iso > lastDay || !isWorkday(iso);
      if (time === start) button.style.gridColumnStart = (new Date(time).getUTCDay() + 6) % 7 + 1;
      days.appendChild(button);
    }
  }
  function moveMonth(step) {
    var date = new Date(toTime(state.month + '-01'));
    date.setUTCMonth(date.getUTCMonth() + step);
    state.month = date.toISOString().slice(0, 7);
    drawMonth();
  }
  function drawSlots() {
    slots.textContent = '';
    var friday = new Date(toTime(state.date)).getUTCDay() === 5; // fermeture à 17 h le vendredi
    var title = document.createElement('p');
    title.className = 'slots-title';
    title.textContent = longDate(state.date);
    slots.appendChild(title);
    [['Matin', MORNING], ['Après-midi', friday ? AFTERNOON.slice(0, 4) : AFTERNOON]].forEach(function (part) {
      var group = document.createElement('div');
      group.className = 'slot-group';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', part[0]);
      part[1].forEach(function (time) {
        var button = document.createElement('button');
        button.type = 'button';
        button.textContent = hour(time);
        button.dataset.time = time;
        button.setAttribute('aria-pressed', 'false');
        group.appendChild(button);
      });
      slots.appendChild(group);
    });
  }
  function press(container, button) {
    container.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === button ? 'true' : 'false'); });
    setError('creneau', '');
  }

  previous.addEventListener('click', function () { moveMonth(-1); });
  next.addEventListener('click', function () { moveMonth(1); });
  days.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    state.date = button.dataset.date;
    state.time = '';
    press(days, button);
    drawSlots();
    slots.scrollIntoView({ block: 'nearest' });
  });
  slots.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    state.time = button.dataset.time;
    press(slots, button);
  });

  var rules = {
    prenom: [function (v) { return v.trim() !== ''; }, 'Veuillez indiquer votre prénom.'],
    nom: [function (v) { return v.trim() !== ''; }, 'Veuillez indiquer votre nom.'],
    email: [function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, 'Adresse e-mail invalide (exemple : nom@domaine.fr).'],
    telephone: [function (v) { return v.replace(/\D/g, '').length >= 10; }, 'Numéro de téléphone incomplet (10 chiffres).']
  };
  function checkField(name) {
    var ok = rules[name][0](value(name)), field = form.elements[name];
    field.classList.toggle('is-invalid', !ok);
    field.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return setError(name, ok ? '' : rules[name][1]);
  }
  Object.keys(rules).forEach(function (name) {
    form.elements[name].addEventListener('blur', function () { checkField(name); });
  });

  form.addEventListener('click', function (event) {
    if (event.target.closest('[data-back]')) { showStep(state.step - 1, true); return; }
    if (!event.target.closest('[data-next]')) return;
    if (state.step === 1) {
      if (setError('motif', value('motif') ? '' : 'Veuillez choisir le motif du rendez-vous.')) showStep(2, true);
    } else if (setError('creneau', !state.date ? 'Veuillez choisir un jour.' : !state.time ? 'Veuillez choisir une heure.' : '')) {
      showStep(3, true);
    }
  });

  /* ---------- Agenda ---------- */
  function parisToUtc(iso, time) {
    var guess = Date.parse(iso + 'T' + time + ':00Z');
    var paris = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(new Date(guess));
    var offset = (parseInt(paris, 10) - parseInt(time, 10) + 24) % 24;
    return guess - offset * 3600000;
  }
  function stamp(time) { return new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, ''); }
  function escapeText(text) { return text.replace(/([\\;,])/g, '\\$1'); }
  function fillCalendarLinks() {
    var start = parisToUtc(state.date, state.time), end = start + DURATION * 60000;
    var place = value('lieu') === "À l'office" ? ADDRESS : value('lieu');
    var title = 'À confirmer : rendez-vous chez le notaire (' + value('motif') + ')';
    var details = "Office notarial Ardant & Morvan, 02 61 91 41 20. Créneau demandé, en attente de confirmation par l'office.";
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ardant Morvan//Rendez-vous//FR', 'BEGIN:VEVENT',
      'UID:' + start + '-' + Math.random().toString(36).slice(2) + '@ardant-morvan-notaires.fr', 'DTSTAMP:' + stamp(Date.now()),
      'DTSTART:' + stamp(start), 'DTEND:' + stamp(end), 'STATUS:TENTATIVE',
      'SUMMARY:' + escapeText(title), 'LOCATION:' + escapeText(place), 'DESCRIPTION:' + escapeText(details),
      'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    document.getElementById('booking-ics').href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    document.getElementById('booking-google').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
      encodeURIComponent(title) + '&dates=' + stamp(start) + '/' + stamp(end) + '&location=' + encodeURIComponent(place) + '&details=' + encodeURIComponent(details);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (state.step !== 3) return;
    var ok = Object.keys(rules).map(checkField).every(Boolean);
    var consent = form.elements.rgpd;
    if (!setError('rgpd', consent.checked ? '' : 'Votre accord est nécessaire pour traiter la demande.')) ok = false;
    if (!ok) { (form.querySelector('.is-invalid') || consent).focus(); return; }
    // Champ piège invisible : rempli uniquement par les robots
    if (form.elements._honey.value) return;

    var button = form.querySelector('button[type="submit"]');
    failure.hidden = true;
    setSending(button, true);
    sendForm('Demande de rendez-vous : ' + value('motif') + ', ' + format(state.date, { day: 'numeric', month: 'long' }) + ' à ' + hour(state.time), {
      'Motif': value('motif'),
      'Créneau souhaité': longDate(state.date) + ' à ' + hour(state.time),
      'Lieu': value('lieu'),
      'Notaire souhaité': value('notaire'),
      'Prénom': value('prenom').trim(),
      'Nom': value('nom').trim(),
      'E-mail': value('email').trim(),
      'Téléphone': value('telephone').trim(),
      'Message': value('message').trim() || '-',
      _replyto: value('email').trim()
    }).then(function () {
      var motif = form.querySelector('input[name="motif"]:checked').dataset.doc;
      var docs = document.getElementById('booking-docs');
      var done = document.getElementById('booking-done');
      document.getElementById('booking-done-text').textContent = summary();
      docs.hidden = !motif;
      docs.href = 'documents.html#' + motif;
      fillCalendarLinks();
      form.hidden = true;
      document.querySelector('.booking-progress').hidden = true;
      document.getElementById('booking-intro').hidden = true;
      done.hidden = false;
      document.getElementById('rendez-vous').scrollIntoView();
      done.querySelector('h3').focus({ preventScroll: true });
    }).catch(function () {
      failure.hidden = false;
      failure.focus();
    }).then(function () { setSending(button, false); });
  });

  // Motif déjà choisi depuis la page des documents
  var asked = new URLSearchParams(location.search).get('motif');
  var found = Array.prototype.find.call(form.querySelectorAll('input[name="motif"]'), function (input) { return input.dataset.doc === asked; });
  if (asked && found) found.checked = true;

  drawMonth();
  showStep(1, false);
})();
