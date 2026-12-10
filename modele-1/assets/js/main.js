/* Office notarial Ardant & Morvan - scripts du site */
/* Envoi des formulaires par e-mail via le service FormSubmit */
var FORM_ENDPOINT = 'https://formsubmit.co/ajax/72f90b693d813c3e20ad62965f7106de';

function sendForm(subject, fields) {
  var data = Object.assign({
    _subject: subject,
    _template: 'table',
    _captcha: 'false'
  }, fields);
  return fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(data)
  }).then(function (response) {
    return response.json().then(function (json) {
      if (!response.ok || String(json.success) !== 'true') throw new Error(json.message || 'Envoi impossible');
      return json;
    });
  });
}

function setSending(button, sending) {
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.disabled = sending;
  button.textContent = sending ? 'Envoi en cours…' : button.dataset.label;
}

document.addEventListener('DOMContentLoaded', function () {

  /* ---------- Menu mobile ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- Année du pied de page ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Filtres des annonces ---------- */
  var filterType = document.getElementById('filter-type');
  var filterPrice = document.getElementById('filter-price');
  var filterSort = document.getElementById('filter-sort');
  var grid = document.querySelector('.listings[data-filterable]');
  var listings = document.querySelectorAll('.listings[data-filterable] .listing');
  var counter = document.getElementById('filters-count');

  function applyFilters() {
    var type = filterType.value;
    var max = parseInt(filterPrice.value, 10);
    var visible = 0;

    // Tri : on réinsère les cartes dans l'ordre choisi
    var sorted = Array.prototype.slice.call(listings).sort(function (a, b) {
      if (filterSort.value === 'prix-asc') return a.dataset.price - b.dataset.price;
      if (filterSort.value === 'prix-desc') return b.dataset.price - a.dataset.price;
      return b.dataset.date.localeCompare(a.dataset.date);
    });
    sorted.forEach(function (card) { grid.appendChild(card); });

    listings.forEach(function (card) {
      var okType = type === 'tous' || card.dataset.type === type;
      var okPrice = !max || parseInt(card.dataset.price, 10) <= max;
      card.hidden = !(okType && okPrice);
      if (!card.hidden) visible++;
    });
    counter.textContent = visible + (visible > 1 ? ' biens trouvés' : ' bien trouvé');
  }
  if (filterType && filterPrice && filterSort && listings.length) {
    [filterType, filterPrice, filterSort].forEach(function (select) {
      select.addEventListener('change', applyFilters);
    });
    applyFilters();
  }

  /* ---------- En-tête au défilement et bouton de retour en haut ---------- */
  var header = document.querySelector('.site-header');
  var backToTop = document.querySelector('.back-to-top');
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 10);
    if (backToTop) backToTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Calcul des mensualités (fiche d'un bien) ---------- */
  var loanForm = document.getElementById('loan-form');
  if (loanForm) {
    var loanPrice = parseInt(loanForm.dataset.price, 10);
    var loanOut = document.getElementById('loan-result');
    var loanDetail = document.getElementById('loan-detail');
    var parseNum = function (v) { return parseFloat(String(v).replace(/\s/g, '').replace(',', '.')) || 0; };
    var eur = function (n) { return Math.round(n).toLocaleString('fr-FR') + ' €'; };

    function computeLoan() {
      // Frais d'acquisition estimés à 8 % pour l'ancien
      var need = loanPrice * 1.08;
      var principal = Math.max(need - parseNum(document.getElementById('loan-contribution').value), 0);
      var rate = parseNum(document.getElementById('loan-rate').value) / 100 / 12;
      var months = parseInt(document.getElementById('loan-years').value, 10) * 12;
      var monthly = rate > 0 ? principal * rate / (1 - Math.pow(1 + rate, -months)) : principal / months;
      loanOut.textContent = principal ? eur(monthly) + ' / mois' : '-';
      loanDetail.textContent = 'Montant emprunté : ' + eur(principal) + ' (prix + frais estimés à 8 %, moins l\'apport). Coût total des intérêts : ' +
        eur(monthly * months - principal) + '. Hors assurance emprunteur, à titre indicatif.';
    }
    loanForm.addEventListener('input', computeLoan);
    loanForm.addEventListener('change', computeLoan);
    loanForm.addEventListener('submit', function (e) { e.preventDefault(); });
    computeLoan();
  }

  /* ---------- Demande de visite (fiche d'un bien) ---------- */
  var visitForm = document.getElementById('visit-form');
  if (visitForm) {
    var visitRules = [
      ['v-nom', function (v) { return v.trim().length > 1; }, 'Veuillez indiquer votre nom.'],
      ['v-email', function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, 'Adresse e-mail invalide.'],
      ['v-tel', function (v) { return v.replace(/\D/g, '').length >= 10; }, 'Numéro de téléphone incomplet.']
    ];
    visitForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      visitRules.forEach(function (r) {
        var field = document.getElementById(r[0]);
        var valid = r[1](field.value);
        field.classList.toggle('is-invalid', !valid);
        document.getElementById('error-' + r[0]).textContent = valid ? '' : r[2];
        if (!valid && ok) { field.focus(); ok = false; }
      });
      if (!ok) return;
      if (visitForm.elements._honey && visitForm.elements._honey.value) return;

      var done = document.getElementById('visit-success');
      var fail = document.getElementById('visit-failure');
      var btn = visitForm.querySelector('button[type="submit"]');
      var email = document.getElementById('v-email').value.trim();
      fail.hidden = true;
      setSending(btn, true);

      sendForm('Demande de visite : bien ' + visitForm.dataset.ref, {
        'Bien': visitForm.dataset.ref + ' - ' + document.title.split(' | ')[0],
        'Nom': document.getElementById('v-nom').value.trim(),
        'E-mail': email,
        'Téléphone': document.getElementById('v-tel').value.trim(),
        'Message': document.getElementById('v-message').value.trim() || '-',
        _replyto: email
      }).then(function () {
        done.textContent = 'Merci, votre demande de visite pour le bien ' + visitForm.dataset.ref + ' a bien été envoyée. Sophie Guérin vous rappellera rapidement.';
        done.hidden = false;
        visitForm.hidden = true;
        done.focus();
      }).catch(function () {
        fail.hidden = false;
        fail.focus();
      }).then(function () {
        setSending(btn, false);
      });
    });
  }

  /* ---------- Simulateur de frais d'acquisition ---------- */
  var simForm = document.getElementById('simulator-form');
  if (simForm) {
    var priceInput = document.getElementById('sim-price');
    var furnitureInput = document.getElementById('sim-furniture');
    var firstBuyRow = document.getElementById('sim-first-buy-row');

    var toNumber = function (value) {
      var n = parseInt(String(value).replace(/\D/g, ''), 10);
      return isNaN(n) ? 0 : n;
    };
    var euros = function (n) {
      return Math.round(n).toLocaleString('fr-FR') + ' €';
    };

    // Émoluments proportionnels de vente (barème réglementé, montants HT)
    function emoluments(price) {
      var brackets = [[6500, 0.03870], [17000, 0.01596], [60000, 0.01064], [Infinity, 0.00799]];
      var total = 0;
      var floor = 0;
      brackets.forEach(function (b) {
        if (price > floor) total += (Math.min(price, b[0]) - floor) * b[1];
        floor = b[0];
      });
      // Remise de 20 % sur la part du prix supérieure à 100 000 €
      if (price > 100000) total -= (price - 100000) * 0.00799 * 0.20;
      return Math.max(total, 90) * 1.2; // TVA 20 %
    }

    function simulate() {
      var price = toNumber(priceInput.value);
      var furniture = Math.min(toNumber(furnitureInput.value), price * 0.2);
      var isNew = simForm.querySelector('input[name="type"]:checked').value === 'neuf';
      var firstBuy = simForm.querySelector('input[name="primo"]:checked').value === 'oui';
      firstBuyRow.hidden = isNew;

      var base = price - furniture;
      var taxes;
      var taxesLabel;
      if (isNew) {
        taxes = base * 0.00715;
        taxesLabel = 'Taxe de publicité foncière : 0,715 %';
      } else {
        var dep = firstBuy ? 4.5 : 5;
        var rate = dep + 1.2 + dep * 0.0237;
        taxes = base * rate / 100;
        taxesLabel = 'Taux global : ' + rate.toLocaleString('fr-FR', { maximumFractionDigits: 3 }) + ' %';
      }
      var fees = emoluments(price);
      var disbursements = price > 0 ? 1200 : 0;
      var csi = price > 0 ? Math.max(price * 0.001, 15) : 0;
      var total = taxes + fees + disbursements + csi;

      document.getElementById('sim-total').textContent = price ? euros(total) : '-';
      document.getElementById('sim-percent').textContent = price
        ? 'soit ' + (total / price * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' % du prix, budget total ' + euros(price + total)
        : 'Indiquez le prix du bien';
      document.getElementById('sim-taxes').textContent = euros(taxes);
      document.getElementById('sim-taxes-label').textContent = taxesLabel;
      document.getElementById('sim-fees').textContent = euros(fees);
      document.getElementById('sim-disbursements').textContent = euros(disbursements);
      document.getElementById('sim-csi').textContent = euros(csi);
    }

    function formatField(input) {
      var n = toNumber(input.value);
      input.value = n ? n.toLocaleString('fr-FR') : '0';
    }

    simForm.addEventListener('input', simulate);
    simForm.addEventListener('change', simulate);
    simForm.addEventListener('submit', function (e) { e.preventDefault(); simulate(); });
    [priceInput, furnitureInput].forEach(function (input) {
      input.addEventListener('blur', function () { formatField(input); });
    });
    simulate();
  }

  /* ---------- Formulaire de rendez-vous ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var rules = {
      prenom: { test: function (v) { return v.trim() !== ''; }, message: 'Veuillez indiquer votre prénom.' },
      nom: { test: function (v) { return v.trim() !== ''; }, message: 'Veuillez indiquer votre nom.' },
      email: { test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, message: 'Adresse e-mail invalide (exemple : nom@domaine.fr).' },
      telephone: { test: function (v) { return v.replace(/\D/g, '').length >= 10; }, message: 'Numéro de téléphone incomplet (10 chiffres).' },
      objet: { test: function (v) { return v !== ''; }, message: 'Veuillez choisir l\'objet de votre demande.' }
    };

    function checkField(name) {
      var field = form.elements[name];
      var valid = rules[name].test(field.value);
      field.classList.toggle('is-invalid', !valid);
      field.setAttribute('aria-invalid', valid ? 'false' : 'true');
      document.getElementById('error-' + name).textContent = valid ? '' : rules[name].message;
      return valid;
    }

    Object.keys(rules).forEach(function (name) {
      form.elements[name].addEventListener('blur', function () { checkField(name); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var allValid = true;
      Object.keys(rules).forEach(function (name) {
        if (!checkField(name)) allValid = false;
      });
      var consent = form.elements.rgpd;
      document.getElementById('error-rgpd').textContent = consent.checked ? '' : 'Votre accord est nécessaire pour traiter la demande.';
      if (!consent.checked) allValid = false;

      if (!allValid) {
        var firstError = form.querySelector('.is-invalid') || consent;
        firstError.focus();
        return;
      }

      // Champ piège invisible : rempli uniquement par les robots
      if (form.elements._honey && form.elements._honey.value) return;

      var success = document.getElementById('form-success');
      var failure = document.getElementById('form-failure');
      var button = form.querySelector('button[type="submit"]');
      var prenom = form.elements.prenom.value.trim();
      var objet = form.elements.objet.value;
      failure.hidden = true;
      setSending(button, true);

      sendForm('Demande de rendez-vous : ' + objet, {
        'Prénom': prenom,
        'Nom': form.elements.nom.value.trim(),
        'E-mail': form.elements.email.value.trim(),
        'Téléphone': form.elements.telephone.value.trim(),
        'Objet': objet,
        'Notaire souhaité': form.elements.notaire.value,
        'Message': form.elements.message.value.trim() || '-',
        _replyto: form.elements.email.value.trim()
      }).then(function () {
        success.textContent = 'Merci ' + prenom + ', votre demande « ' + objet +
          ' » a bien été envoyée. Un collaborateur de l\'office vous recontactera sous 48 heures ouvrées.';
        success.hidden = false;
        form.reset();
        success.focus();
      }).catch(function () {
        failure.hidden = false;
        failure.focus();
      }).then(function () {
        setSending(button, false);
      });
    });
  }
});

/* ---------- Apparition des blocs au défilement ---------- */
document.addEventListener('DOMContentLoaded', function () {
  var items = document.querySelectorAll('[data-reveal]');
  if (!items.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.documentElement.classList.add('reveal-ready');
  items.forEach(function (el) { observer.observe(el); });
});

/* ---------- Ouvert ou fermé en ce moment (heure de Paris) ---------- */
document.addEventListener('DOMContentLoaded', function () {
  var targets = document.querySelectorAll('[data-open-status]');
  if (!targets.length) return;

  // Créneaux d'ouverture en minutes, du dimanche (0) au samedi (6)
  var slots = { 1: [[540, 750], [840, 1080]], 2: [[540, 750], [840, 1080]], 3: [[540, 750], [840, 1080]],
    4: [[540, 750], [840, 1080]], 5: [[540, 750], [840, 1020]] };
  var days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var hhmm = function (m) { var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + (r < 10 ? '0' : '') + r : ''); };

  var parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    .formatToParts(new Date());
  var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
  var day = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'].indexOf(get('weekday'));
  var now = parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10);

  var open = false, text = '';
  (slots[day] || []).forEach(function (s) {
    if (now >= s[0] && now < s[1]) { open = true; text = 'Ouvert, ferme à ' + hhmm(s[1]); }
  });
  if (!open) {
    for (var i = 0; i < 8 && !text; i++) {
      var d = (day + i) % 7;
      (slots[d] || []).some(function (s) {
        if (i > 0 || s[0] > now) {
          text = 'Fermé, ouvre ' + (i === 0 ? "aujourd'hui" : i === 1 ? 'demain' : days[d]) + ' à ' + hhmm(s[0]);
          return true;
        }
        return false;
      });
    }
  }
  targets.forEach(function (el) {
    el.textContent = text;
    el.classList.toggle('is-open', open);
  });
});
