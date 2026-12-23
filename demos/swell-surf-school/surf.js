// Swell Surf School demo: page switching, motion switch, phone menu and the
// four-step booking. Everything runs in the browser. No booking is sent.
(function () {
  'use strict';

  const app = document.getElementById('app');
  if (!app) return;

  /* Motion switch ---------------------------------------------------------- */

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let saved = null;
  try { saved = localStorage.getItem('swell-motion'); } catch (e) { /* private mode */ }
  let motion = saved ? saved === 'on' : !reduceQuery.matches;
  const motionBtn = app.querySelector('[data-motion]');

  function applyMotion() {
    app.classList.toggle('m-on', motion);
    app.classList.toggle('m-off', !motion);
    if (motionBtn) {
      motionBtn.setAttribute('aria-pressed', motion ? 'true' : 'false');
      motionBtn.querySelector('.mt-txt').textContent = motion ? 'Motion on' : 'Motion off';
      motionBtn.setAttribute('aria-label', motion ? 'Motion on' : 'Motion off');
    }
  }
  if (motionBtn) {
    motionBtn.addEventListener('click', () => {
      motion = !motion;
      try { localStorage.setItem('swell-motion', motion ? 'on' : 'off'); } catch (e) { /* ignore */ }
      applyMotion();
    });
  }
  reduceQuery.addEventListener('change', () => {
    if (!saved) { motion = !reduceQuery.matches; applyMotion(); }
  });
  applyMotion();

  /* Phone menu ------------------------------------------------------------- */

  const menuBtn = app.querySelector('[data-menu]');
  const menuPanel = app.querySelector('[data-menu-panel]');
  function setMenu(open) {
    if (!menuBtn || !menuPanel) return;
    menuPanel.hidden = !open;
    app.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(menuPanel.hidden));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuPanel && !menuPanel.hidden) { setMenu(false); menuBtn.focus(); }
  });

  /* Pages ------------------------------------------------------------------ */

  const VIEWS = ['home', 'lessons', 'report', 'coaches', 'book', 'done'];
  const TITLES = {
    home: 'Swell Surf School | Demo surf school website by CodeHaven',
    lessons: 'Lessons and prices | Swell Surf School demo',
    report: 'Surf report | Swell Surf School demo',
    coaches: 'Meet the coaches | Swell Surf School demo',
    book: 'Book a lesson | Swell Surf School demo',
    done: "You're booked in | Swell Surf School demo"
  };
  let view = 'home';
  let doneInfo = null;

  function showView(v, opts) {
    opts = opts || {};
    if (!VIEWS.includes(v) || (v === 'done' && !doneInfo)) v = 'home';
    const swap = () => {
      view = v;
      app.querySelectorAll('[data-view]').forEach((el) => { el.hidden = el.dataset.view !== v; });
      app.querySelectorAll('[data-nav]').forEach((b) => {
        const on = b.dataset.nav === v;
        b.classList.toggle('on', on);
        if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      });
      document.title = TITLES[v];
      setMenu(false);
      if (v === 'book') renderBooking();
      if (v === 'done') fillDone();
      if (!opts.keepScroll) window.scrollTo(0, 0);
    };
    if (motion && document.startViewTransition && !opts.instant) {
      try { document.startViewTransition(swap); } catch (e) { swap(); }
    } else {
      swap();
    }
  }

  function go(v, opts) {
    const hash = v === 'home' ? '' : '#' + v;
    if (location.hash !== hash) history.pushState(null, '', hash || location.pathname + location.search);
    showView(v, opts);
  }

  window.addEventListener('popstate', () => showView(location.hash.slice(1) || 'home'));

  // Skip link goes to the main area of the page that is showing.
  const skip = document.querySelector('[data-skip]');
  if (skip) {
    skip.addEventListener('click', (e) => {
      const main = app.querySelector('[data-view="' + view + '"] main');
      if (!main) return;
      e.preventDefault();
      main.setAttribute('tabindex', '-1');
      main.focus();
    });
  }

  /* Lessons and booking data ------------------------------------------------ */

  const L = [
    { id: 'first', name: 'First Wave', level: 'Beginners', length: '2 hours', price: 79, unit: 'per person', tint: 't1', maxPeople: 6, kid: false,
      times: ['7:00 am', '9:30 am', '3:30 pm'] },
    { id: 'grom', name: 'Grommets', level: 'Kids', length: '90 minutes', price: 65, unit: 'per child', tint: 't2', maxPeople: 4, kid: true,
      times: ['8:00 am', '10:00 am'] },
    { id: 'private', name: 'Private lesson', level: 'Any level', length: '90 minutes', price: 169, unit: 'per session', tint: 't3', maxPeople: 2, kid: false,
      times: ['6:30 am', '11:00 am', '4:30 pm'] },
    { id: 'next', name: 'Next Level', level: 'Improvers', length: '2 hours', price: 95, unit: 'per person', tint: 't4', maxPeople: 4, kid: false,
      times: ['6:30 am', '4:00 pm'] },
    { id: 'pack', name: 'Five-lesson pack', level: 'Beginners', length: '5 lessons of 2 hours', price: 345, unit: 'per person', tint: 't5', maxPeople: 4, kid: false,
      times: ['7:00 am', '9:30 am', '3:30 pm'] },
    { id: 'camp', name: 'Holiday camp', level: 'Kids', length: '5 mornings', price: 320, unit: 'per child', tint: 't6', maxPeople: 4, kid: true, camp: true,
      times: ['9:00 am'] }
  ];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const STEP_NAMES = ['Lesson', 'Day and time', 'Your details', 'Confirm'];
  const HINTS = ['', 'Pick a lesson to continue.', 'Pick a day and a time to continue.', 'Add your name and email to continue.', ''];

  const fresh = () => ({ step: 1, lesson: '', day: -1, time: -1, people: 1, name: '', email: '', phone: '' });
  let b = fresh();

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$' + n;
  const cur = () => L.find((l) => l.id === b.lesson) || null;

  function getDays() {
    const today = new Date();
    const c = cur();
    const days = [];
    for (let i = 1; i <= 10; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const wk = d.getDay() === 0 || d.getDay() === 6;
      const full = i === 3 || i === 8;
      const kidsOff = c && c.kid && !c.camp && !wk;
      const campOff = c && c.camp && d.getDay() !== 1;
      const off = full || kidsOff || campOff;
      days.push({
        i, off, dow: DOW[d.getDay()], dom: d.getDate(),
        label: DOWL[d.getDay()] + ' ' + d.getDate() + ' ' + MONL[d.getMonth()],
        note: full ? 'Full' : (kidsOff ? 'Weekends' : (campOff ? 'Mondays' : (c && c.camp ? 'Camp week' : 'Open')))
      });
    }
    return days;
  }

  function derived() {
    const c = cur();
    const days = getDays();
    const dayObj = days.find((d) => d.i === b.day) || null;
    const n = b.people;
    const max = c ? c.maxPeople : 6;
    const who = c && c.kid ? (n === 1 ? 'child' : 'children') : (n === 1 ? 'person' : 'people');
    const total = c ? (c.unit === 'per session' ? c.price : c.price * n) : 0;
    const emailOk = /.+@.+\..+/.test(b.email);
    const step = b.step;
    const canNext = step === 1 ? !!c
      : step === 2 ? (b.day > 0 && b.time >= 0 && !!dayObj && !dayObj.off)
      : step === 3 ? (b.name.trim().length > 1 && emailOk) : true;
    const when = (dayObj ? (c && c.camp ? 'Week from ' : '') + dayObj.label : '') + (c && b.time >= 0 ? ', ' + c.times[b.time] : '');
    return { c, days, dayObj, n, max, who, total, canNext, when };
  }

  /* Booking drawing --------------------------------------------------------- */

  const bk = app.querySelector('[data-view="book"]');
  const elSteps = bk.querySelector('[data-bk-steps]');
  const elBar = bk.querySelector('[data-bk-bar]');
  const elPane = bk.querySelector('[data-bk-pane]');
  const elNav = bk.querySelector('[data-bk-nav]');
  const elSide = bk.querySelector('[data-bk-side]');

  const ICON_BACK = '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  const ICON_NEXT = '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const ICON_MINUS = '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const ICON_PLUS = '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  function paneHtml(x) {
    const step = b.step;
    if (step === 1) {
      return '<div class="pane"><h2 class="hd" style="font-size:32px;margin-bottom:20px">Which lesson?</h2>' +
        '<div class="opts" role="group" aria-label="Lessons">' +
        L.map((l) => {
          const on = b.lesson === l.id;
          return '<button type="button" class="opt ' + l.tint + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-pick-lesson="' + l.id + '">' +
            '<b>' + esc(l.name) + '</b><span>' + esc(l.length + ', ' + l.level.toLowerCase()) + '</span>' +
            '<span style="font-weight:700;opacity:1">' + money(l.price) + ' ' + esc(l.unit) + '</span></button>';
        }).join('') + '</div></div>';
    }
    if (step === 2) {
      const c = x.c;
      return '<div class="pane" style="display:flex;flex-direction:column;gap:26px"><div>' +
        '<h2 class="hd" style="font-size:32px;margin-bottom:6px">Pick a day</h2>' +
        '<p class="hint" style="margin-bottom:16px">' + esc(c ? c.name : '') + ', the next ten days.</p>' +
        '<div class="days" role="group" aria-label="Days">' +
        x.days.map((d) => {
          const on = b.day === d.i;
          return '<button type="button" class="day' + (on ? ' on' : '') + (d.off ? ' off' : '') + '" aria-pressed="' + on + '"' + (d.off ? ' disabled' : '') +
            ' aria-label="' + esc(d.label + ', ' + d.note) + '" data-pick-day="' + d.i + '"><small>' + d.dow + '</small><b>' + d.dom + '</b><small>' + d.note + '</small></button>';
        }).join('') + '</div></div><div>' +
        '<h2 class="hd" style="font-size:26px;margin-bottom:14px">Pick a time</h2>' +
        '<div class="slots" role="group" aria-label="Times">' +
        (c ? c.times : []).map((t, k) => {
          const on = b.time === k;
          return '<button type="button" class="slot' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-pick-time="' + k + '"><b>' + t + '</b><small>' + (k === 1 ? '2 spots left' : 'Spaces free') + '</small></button>';
        }).join('') + '</div></div></div>';
    }
    if (step === 3) {
      return '<div class="pane" style="display:flex;flex-direction:column;gap:20px"><h2 class="hd" style="font-size:32px">Who\'s coming?</h2>' +
        '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">' +
        '<div class="stepper"><button type="button" aria-label="One fewer" data-people="-1"' + (x.n <= 1 ? ' disabled' : '') + '>' + ICON_MINUS + '</button>' +
        '<output aria-live="polite">' + x.n + '</output>' +
        '<button type="button" aria-label="One more" data-people="1"' + (x.n >= x.max ? ' disabled' : '') + '>' + ICON_PLUS + '</button></div>' +
        '<p class="hint">' + x.who + ', up to ' + x.max + ' on one booking</p></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px">' +
        '<div class="field"><label for="bk-name">Your name</label><input id="bk-name" type="text" autocomplete="name" data-field="name" value="' + esc(b.name) + '"></div>' +
        '<div class="field"><label for="bk-email">Email</label><input id="bk-email" type="email" autocomplete="email" data-field="email" value="' + esc(b.email) + '"></div>' +
        '<div class="field"><label for="bk-phone">Mobile, for the 6:30 am text</label><input id="bk-phone" type="tel" autocomplete="tel" data-field="phone" value="' + esc(b.phone) + '"></div>' +
        '</div></div>';
    }
    return '<div class="pane" style="display:flex;flex-direction:column;gap:18px"><h2 class="hd" style="font-size:32px">Check and confirm</h2><dl class="sum">' +
      '<div><dt>Lesson</dt><dd>' + esc(x.c ? x.c.name : '') + '</dd></div>' +
      '<div><dt>When</dt><dd>' + esc(x.when) + '</dd></div>' +
      '<div><dt>Who</dt><dd>' + x.n + ' ' + x.who + '</dd></div>' +
      '<div><dt>Name</dt><dd>' + esc(b.name) + '</dd></div>' +
      '<div><dt>Email</dt><dd>' + esc(b.email) + '</dd></div>' +
      '<div><dt>Total</dt><dd style="font-size:22px">' + money(x.total) + '</dd></div></dl>' +
      '<p class="hint">Pay on the day by card or phone. This is a demo, so no booking or payment is made.</p></div>';
  }

  function navHtml(x) {
    const step = b.step;
    return (step > 1 ? '<button type="button" class="btn btn-s" data-bk="back">' + ICON_BACK + 'Back</button>' : '') +
      '<span class="hint" aria-live="polite" data-bk-hint>' + (x.canNext ? '' : HINTS[step]) + '</span>' +
      (step < 4 ? '<button type="button" class="btn btn-p" data-bk="next"' + (x.canNext ? '' : ' disabled') + '>Continue' + ICON_NEXT + '</button>' : '') +
      (step === 4 ? '<button type="button" class="btn btn-p" data-bk="confirm">Confirm booking</button>' : '');
  }

  function sideHtml(x) {
    if (!x.c) return '<p class="hint">Nothing picked yet. Start with a lesson.</p>';
    return '<dl class="sum">' +
      '<div><dt>Lesson</dt><dd>' + esc(x.c.name) + '</dd></div>' +
      '<div><dt>Price</dt><dd>' + money(x.c.price) + ' ' + esc(x.c.unit) + '</dd></div>' +
      '<div><dt>Who</dt><dd>' + x.n + ' ' + x.who + '</dd></div>' +
      '<div><dt>Total so far</dt><dd>' + money(x.total) + '</dd></div></dl>';
  }

  // Redraws the booking. Keeps keyboard focus on the same control when it can.
  function renderBooking(opts) {
    opts = opts || {};
    const x = derived();
    const active = document.activeElement;
    const focusKey = active && bk.contains(active) ? focusKeyOf(active) : null;

    elSteps.innerHTML = STEP_NAMES.map((s, k) => {
      const n = k + 1;
      const cls = 'stp' + (n === b.step ? ' on' : '') + (n < b.step ? ' done' : '');
      return '<li class="' + cls + '"' + (n === b.step ? ' aria-current="step"' : '') + '><b>' + n + '</b><span>' + s + '</span></li>';
    }).join('');
    elBar.style.width = (b.step * 25) + '%';
    if (!opts.keepPane) elPane.innerHTML = paneHtml(x);
    elNav.innerHTML = navHtml(x);
    elSide.innerHTML = sideHtml(x);

    if (opts.focusHeading) {
      const h = elPane.querySelector('h2');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    } else if (focusKey) {
      const again = bk.querySelector(focusKey);
      if (again && !again.disabled) again.focus({ preventScroll: true });
    }
  }

  function focusKeyOf(el) {
    for (const a of ['data-pick-lesson', 'data-pick-day', 'data-pick-time', 'data-people', 'data-bk']) {
      if (el.hasAttribute(a)) return '[' + a + '="' + el.getAttribute(a) + '"]';
    }
    return null;
  }

  function changeStep(step) {
    const run = () => {
      b.step = step;
      renderBooking({ focusHeading: true });
      const top = bk.querySelector('.bk');
      if (top) top.scrollIntoView({ block: 'start', behavior: 'auto' });
    };
    if (motion && document.startViewTransition) {
      try { document.startViewTransition(run); return; } catch (e) { /* fall through */ }
    }
    run();
  }

  bk.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    const x = derived();
    if (t.dataset.pickLesson) {
      const l = L.find((q) => q.id === t.dataset.pickLesson);
      b.lesson = l.id; b.day = -1; b.time = -1; b.people = Math.min(b.people, l.maxPeople);
      renderBooking();
    } else if (t.dataset.pickDay) {
      b.day = Number(t.dataset.pickDay); b.time = -1;
      renderBooking();
    } else if (t.dataset.pickTime) {
      b.time = Number(t.dataset.pickTime);
      renderBooking();
    } else if (t.dataset.people) {
      b.people = Math.max(1, Math.min(x.max, b.people + Number(t.dataset.people)));
      renderBooking();
    } else if (t.dataset.bk === 'next') {
      if (x.canNext) changeStep(Math.min(4, b.step + 1));
    } else if (t.dataset.bk === 'back') {
      changeStep(Math.max(1, b.step - 1));
    } else if (t.dataset.bk === 'confirm') {
      const ref = 'SW-' + (4100 + ((b.name.length * 37 + x.total) % 900));
      const when = (x.dayObj ? (x.c && x.c.camp ? 'the week from ' : '') + x.dayObj.label : '') + (x.c && b.time >= 0 ? ' at ' + x.c.times[b.time] : '');
      doneInfo = { ref, lesson: x.c ? x.c.name : '', when, who: x.n + ' ' + x.who, total: money(x.total) };
      b = fresh();
      go('done');
    }
  });

  // Typing updates the details and the Continue button without redrawing the inputs.
  bk.addEventListener('input', (e) => {
    const f = e.target.dataset && e.target.dataset.field;
    if (!f) return;
    b[f] = e.target.value;
    renderBooking({ keepPane: true });
  });

  function fillDone() {
    const d = app.querySelector('[data-view="done"]');
    Object.keys(doneInfo).forEach((k) => {
      const el = d.querySelector('[data-done="' + k + '"]');
      if (el) el.textContent = doneInfo[k];
    });
    const h = d.querySelector('[data-done-h]');
    if (h) h.focus({ preventScroll: true });
  }

  /* Buttons that change page ----------------------------------------------- */

  app.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go],[data-book],[data-scroll]');
    if (!t) return;
    if (t.hasAttribute('data-go')) {
      go(t.dataset.go);
    } else if (t.hasAttribute('data-book')) {
      const id = t.dataset.book;
      b = fresh();
      if (id) { b.lesson = id; b.step = 2; }
      go('book');
    } else if (t.hasAttribute('data-scroll')) {
      const id = t.dataset.scroll;
      const jump = () => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' });
      };
      if (view !== 'home') { go('home', { instant: true }); setTimeout(jump, 60); } else { setMenu(false); jump(); }
    }
  });

  // Open the page named in the address, so links like #lessons work.
  showView(location.hash.slice(1) || 'home', { instant: true, keepScroll: true });
})();
