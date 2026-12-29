(function () {
  'use strict';

  const CLINIC_PHONE = '918087575321';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const header = document.getElementById('site-header');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
  function updateScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 20);
    const pos = window.scrollY + 130;
    let activeId = '';
    for (const sec of sections) if (sec.offsetTop <= pos) activeId = sec.id;
    for (const link of navLinks) link.classList.toggle('is-active', link.getAttribute('href').slice(1) === activeId);
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuToggle?.addEventListener('click', () => setMenu(!mobileNav.classList.contains('is-open')));
  mobileNav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mobileNav?.classList.contains('is-open')) setMenu(false); });

  /* Live IST Hours (Mon–Sat 10:00-19:00, Sun Closed) */
  const statusBadge = document.getElementById('live-status');
  const statusText = document.getElementById('live-status-text');
  function updateStatus() {
    if (!statusBadge || !statusText) return;
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const day = parts.find((p) => p.type === 'weekday')?.value || '';
      const mins = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10) * 60 + parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
      let open = false, label = 'Mon–Sat · 10 AM–7 PM';
      if (day === 'Sun') { label = 'Closed today · Opens Mon 10 AM'; }
      else if (mins >= 600 && mins < 1140) { open = true; label = 'Open now · Closes 7:00 PM'; }
      else if (mins < 600) { label = 'Opens today at 10:00 AM'; }
      else { label = day === 'Sat' ? 'Opens Monday at 10:00 AM' : 'Opens tomorrow at 10:00 AM'; }
      statusBadge.classList.toggle('is-closed', !open);
      statusText.textContent = label;
    } catch {}
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* Accessible Care Tabs */
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
  function activateTab(tab, focus = false) {
    const target = tab.getAttribute('aria-controls');
    tabs.forEach((t) => { const s = t === tab; t.setAttribute('aria-selected', String(s)); t.setAttribute('tabindex', s ? '0' : '-1'); });
    panels.forEach((p) => p.classList.toggle('is-active', p.id === target));
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activateTab(t));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); activateTab(tabs[(i + 1) % tabs.length], true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); activateTab(tabs[(i - 1 + tabs.length) % tabs.length], true); }
    });
  });
  const sel = document.getElementById('patient-treatment');
  document.querySelectorAll('[data-treatment]').forEach((b) => b.addEventListener('click', () => { if (sel) sel.value = b.getAttribute('data-treatment'); }));

  /* Reviews Carousel */
  const carousel = document.getElementById('reviews-carousel');
  const slides = Array.from(document.querySelectorAll('.carousel-slide'));
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const toggleBtn = document.getElementById('carousel-toggle');
  const toggleIcon = document.getElementById('carousel-toggle-icon');
  const statusEl = document.getElementById('carousel-status');
  if (carousel && slides.length) {
    let idx = 0, paused = prefersReducedMotion, timer = null;
    const show = (n) => {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      if (statusEl) statusEl.textContent = `Review ${idx + 1} of ${slides.length}`;
    };
    const sync = () => {
      toggleBtn?.setAttribute('aria-pressed', String(paused));
      toggleBtn?.setAttribute('aria-label', paused ? 'Resume auto-rotation' : 'Pause auto-rotation');
      if (toggleIcon) toggleIcon.innerHTML = paused ? '<polygon points="5 3 19 12 5 21 5 3"></polygon>' : '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const start = () => { stop(); if (!paused && !prefersReducedMotion) timer = setInterval(() => show(idx + 1), 6500); };
    prevBtn?.addEventListener('click', () => { show(idx - 1); start(); });
    nextBtn?.addEventListener('click', () => { show(idx + 1); start(); });
    toggleBtn?.addEventListener('click', () => { paused = !paused; sync(); paused ? stop() : start(); });
    carousel.addEventListener('mouseenter', stop);
    carousel.addEventListener('mouseleave', start);
    sync(); show(0); start();
  }

  /* Booking Form -> WhatsApp */
  const form = document.getElementById('booking-form');
  const dateInput = document.getElementById('patient-day');
  const feedback = document.getElementById('form-feedback');
  if (dateInput) { const t = new Date().toISOString().split('T')[0]; dateInput.min = t; if (!dateInput.value) dateInput.value = t; }
  function setErr(id, eid, msg) {
    const e = document.getElementById(eid); if (e) e.textContent = msg;
    document.getElementById(id)?.closest('.form-field')?.classList.toggle('has-error', Boolean(msg));
    return Boolean(msg);
  }
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('patient-name').value.trim();
    const phone = document.getElementById('patient-phone').value.trim();
    const treatment = document.getElementById('patient-treatment').value;
    const date = document.getElementById('patient-day').value;
    const slot = document.getElementById('patient-slot').value;
    const notes = document.getElementById('patient-notes').value.trim();
    let bad = false;
    bad = setErr('patient-name', 'error-name', name.length < 2 ? 'Please enter your name.' : '') || bad;
    bad = setErr('patient-phone', 'error-phone', phone.replace(/\D/g, '').length < 10 ? 'Please enter a valid 10-digit phone number.' : '') || bad;
    bad = setErr('patient-treatment', 'error-treatment', !treatment ? 'Please select a concern.' : '') || bad;
    bad = setErr('patient-day', 'error-date', !date ? 'Please select a date.' : '') || bad;
    if (bad) { form.querySelector('.has-error input, .has-error select')?.focus(); return; }
    const lines = ["Hello Dr. Tanmay's Chiropractic Care,", 'I would like to book an appointment:', `• Name: ${name}`, `• Phone: ${phone}`, `• Concern: ${treatment}`, `• Date: ${date}`, `• Window: ${slot}`];
    if (notes) lines.push(`• Notes: ${notes}`);
    const url = `https://wa.me/${CLINIC_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
    if (feedback) {
      feedback.className = 'form-feedback is-success';
      feedback.innerHTML = `Thank you, <strong>${name.replace(/[<>]/g, '')}</strong>. <a href="${url}" target="_blank" rel="noopener noreferrer" style="font-weight:700;text-decoration:underline;color:inherit;">Open WhatsApp to send now</a> or call <strong>+91 80875 75321</strong>.`;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  });
})();
