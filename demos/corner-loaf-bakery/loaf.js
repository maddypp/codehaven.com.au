/* Corner Loaf Bakery demo: live open sign and the order form. */
(function () {
  'use strict';

  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var OPEN = 6;   // 6 am
  var CLOSE = 14; // 2 pm

  /* ---------- Sydney time ---------- */

  function sydneyNow() {
    var parts = {};
    new Intl.DateTimeFormat('en-AU', {
      timeZone: 'Australia/Sydney', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    return {
      y: Number(parts.year), m: Number(parts.month), d: Number(parts.day),
      t: Number(parts.hour) + Number(parts.minute) / 60
    };
  }

  // A calendar date k days after y-m-d, as a UTC Date (only the date part is used).
  function addDays(y, m, d, k) { return new Date(Date.UTC(y, m - 1, d + k)); }

  // Easter Sunday (Gregorian), for Good Friday.
  function easter(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(y, month - 1, day);
  }

  // The name of the holiday the bakery closes for on this date, or ''.
  function holiday(date) {
    var y = date.getUTCFullYear();
    if (date.getUTCMonth() === 11 && date.getUTCDate() === 25) return 'Christmas Day';
    if (date.getTime() === easter(y) - 2 * 86400000) return 'Good Friday';
    return '';
  }

  function trades(date) { return date.getUTCDay() !== 1 && !holiday(date); }

  /* ---------- Open sign and the week ---------- */

  var statusText = document.querySelector('[data-status-text]');
  var dot = document.querySelector('[data-dot]');
  var dayRows = document.querySelectorAll('[data-day]');

  function nextOpening(now, today) {
    if (trades(today) && now.t < OPEN) return 'today';
    for (var k = 1; k <= 8; k++) {
      var date = addDays(now.y, now.m, now.d, k);
      if (trades(date)) return k === 1 ? 'tomorrow' : DAYS[date.getUTCDay()];
    }
    return 'soon';
  }

  function updateSign() {
    var now = sydneyNow();
    var today = addDays(now.y, now.m, now.d, 0);
    var hol = holiday(today);
    var open = trades(today) && now.t >= OPEN && now.t < CLOSE;
    var status;
    if (open) {
      status = 'Open now until 2 pm';
    } else if (hol) {
      status = 'Closed today for ' + hol + '. Open at 6 am ' + nextOpening(now, today);
    } else {
      status = 'Closed now. Open at 6 am ' + nextOpening(now, today);
    }
    if (statusText) statusText.textContent = status;
    if (dot) dot.className = open ? 'dot on' : 'dot';

    // data-day is 1 for Monday to 7 for Sunday.
    var dow = today.getUTCDay() || 7;
    Array.prototype.forEach.call(dayRows, function (li) {
      var isToday = Number(li.getAttribute('data-day')) === dow;
      var hours = li.querySelector('.h');
      if (!li.hasAttribute('data-hours')) li.setAttribute('data-hours', hours.textContent);
      li.classList.toggle('today', isToday);
      if (isToday) li.setAttribute('aria-current', 'date'); else li.removeAttribute('aria-current');
      var closedForHoliday = isToday && hol;
      hours.textContent = closedForHoliday ? 'Closed today' : li.getAttribute('data-hours');
      if (li.getAttribute('data-day') !== '1') li.classList.toggle('shut', !!closedForHoliday);
    });
  }

  updateSign();
  setInterval(updateSign, 30000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') updateSign();
  });

  /* ---------- Order form ---------- */

  var form = document.querySelector('[data-form]');
  if (!form) return;
  var err = form.querySelector('[data-err]');
  var sent = document.querySelector('[data-sent]');
  var fields = {
    name: form.elements.name,
    reach: form.elements.reach,
    msg: form.elements.msg
  };
  var CHECKS = [
    ['name', 'Add your name so we know who to look for.'],
    ['reach', 'Add a phone number or email so we can reply.'],
    ['msg', 'Tell us what you would like.']
  ];

  function clearError() {
    err.hidden = true;
    err.textContent = '';
    Object.keys(fields).forEach(function (k) {
      fields[k].removeAttribute('aria-invalid');
      fields[k].removeAttribute('aria-describedby');
    });
  }

  Object.keys(fields).forEach(function (k) {
    fields[k].addEventListener('input', function () { if (!err.hidden) clearError(); });
  });

  err.id = 'f-err';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearError();
    for (var i = 0; i < CHECKS.length; i++) {
      var field = fields[CHECKS[i][0]];
      if (!field.value.trim()) {
        err.textContent = CHECKS[i][1];
        err.hidden = false;
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', 'f-err');
        field.focus();
        return;
      }
    }
    sent.querySelector('[data-sent-name]').textContent = fields.name.value.trim();
    form.hidden = true;
    sent.hidden = false;
    sent.querySelector('[data-sent-h]').focus();
  });

  sent.querySelector('[data-again]').addEventListener('click', function () {
    fields.msg.value = '';
    sent.hidden = true;
    form.hidden = false;
    fields.msg.focus();
  });
})();
