(function () {
  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('mobile-menu');
  function closeMenu() { btn.setAttribute('aria-expanded', 'false'); menu.hidden = true; }
  btn.addEventListener('click', function () {
    var open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    menu.hidden = open;
  });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeMenu(); });

  // Featured works carousel
  var track = document.getElementById('track');
  document.querySelectorAll('.arrow').forEach(function (a) {
    a.addEventListener('click', function () {
      var card = track.querySelector('.work');
      var step = card.getBoundingClientRect().width + 24;
      track.scrollBy({ left: step * Number(a.dataset.dir), behavior: 'smooth' });
    });
  });

  var prev = document.querySelector('.arrow[data-dir="-1"]');
  var next = document.querySelector('.arrow[data-dir="1"]');
  function syncArrows() {
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  }
  track.addEventListener('scroll', syncArrows, { passive: true });
  window.addEventListener('resize', syncArrows);
  syncArrows();

  // Contact form
  var form = document.getElementById('contact-form');
  var status = document.getElementById('status');
  var send = document.getElementById('send');

  function setErr(name, msg) {
    var el = form.querySelector('.err[data-for="' + name + '"]');
    if (!el) return;
    el.textContent = msg || '';
    el.closest('.field').classList.toggle('invalid', !!msg);
  }

  function validate(d) {
    var e = {};
    if (!d.name.trim()) e.name = 'Enter your full name.';
    if (!/^[+()\d\s-]{6,}$/.test(d.phone.trim())) e.phone = 'Enter a valid phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = 'Enter a valid email address.';
    return e;
  }

  form.addEventListener('submit', async function (ev) {
    ev.preventDefault();
    status.className = 'status'; status.textContent = '';
    var data = Object.fromEntries(new FormData(form).entries());
    var errs = validate(data);
    ['name', 'phone', 'email'].forEach(function (k) { setErr(k, errs[k]); });
    if (Object.keys(errs).length) { form.querySelector('.invalid input').focus(); return; }

    send.disabled = true; send.textContent = 'Sending…';
    try {
      var res = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      var json = await res.json();
      if (res.ok && json.ok) {
        form.reset();
        status.className = 'status ok';
        status.textContent = 'Message sent. We’ll reply within one working day.';
      } else {
        if (json.errors) Object.keys(json.errors).forEach(function (k) { setErr(k, json.errors[k]); });
        status.className = 'status bad';
        status.textContent = json.error || 'Check the highlighted fields and try again.';
      }
    } catch (e) {
      status.className = 'status bad';
      status.textContent = 'Could not reach the server. Check your connection and try again.';
    } finally {
      send.disabled = false; send.textContent = 'Send Message';
    }
  });

  form.addEventListener('input', function (e) { if (e.target.name) setErr(e.target.name, ''); });
})();
