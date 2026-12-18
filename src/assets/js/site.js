/* hhkproduction — site */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Marka adını satıra tam oturt */
  var mark = document.querySelector('[data-fit]');
  function fit() {
    if (!mark) return;
    var h = mark.parentElement;
    var avail = h.parentElement.clientWidth - parseFloat(getComputedStyle(h.parentElement).paddingLeft) - parseFloat(getComputedStyle(h.parentElement).paddingRight);
    h.style.fontSize = '100px';
    var w = mark.getBoundingClientRect().width;
    if (w > 0) h.style.fontSize = (100 * avail / w * 0.998) + 'px';
  }
  if (mark) {
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
  }

  /* Kot göstergesi: sayfa açılırken ±0.00'dan +120.00'ye çıkar, aşağı kaydırdıkça zemine iner */
  var kot = document.querySelector('[data-kot]');
  var top = 120;
  function fmt(v) { return (v <= 0.004 ? '±' : '+') + Math.max(0, v).toFixed(2); }
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    kot.textContent = fmt(top * (1 - p));
  }
  var built = false;
  if (kot) {
    var figure = document.querySelector('.hero__figure');
    if (figure && !reduce && document.querySelector('.axo')) {
      kot.textContent = fmt(0);
      var start = null;
      requestAnimationFrame(function () { figure.classList.add('is-built'); });
      var step = function (t) {
        if (!start) start = t;
        var k = Math.min(1, (t - start) / 1900);
        var eased = 1 - Math.pow(1 - k, 3);
        if (window.scrollY > 4) { built = true; onScroll(); return; }
        kot.textContent = fmt(top * eased);
        if (k < 1) requestAnimationFrame(step); else built = true;
      };
      setTimeout(function () { requestAnimationFrame(step); }, 150);
    } else {
      if (figure) figure.classList.add('is-built');
      built = true;
      onScroll();
    }
    window.addEventListener('scroll', function () { if (built) onScroll(); }, { passive: true });
  }

  /* Mobil pafta menüsü */
  var rail = document.getElementById('rail');
  var toggle = rail && rail.querySelector('.rail__toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = rail.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && rail.classList.contains('is-open')) { toggle.click(); toggle.focus(); }
    });
  }

  /* Proje listesi: tür süzgeci, görünüm, imleçle önizleme */
  var reg = document.querySelector('[data-register]');
  if (reg) {
    var list = reg.querySelector('.register__list');
    var rows = reg.querySelectorAll('.row');
    reg.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        reg.querySelectorAll('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var f = b.getAttribute('data-filter');
        rows.forEach(function (r) { r.hidden = f !== '' && r.getAttribute('data-cat') !== f; });
      });
    });
    var savedView = null;
    try { savedView = localStorage.getItem('hhk-view'); } catch (e) {}
    function setView(v) {
      list.setAttribute('data-view-mode', v);
      reg.querySelectorAll('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-view') === v ? 'true' : 'false'); });
      try { localStorage.setItem('hhk-view', v); } catch (e) {}
    }
    reg.querySelectorAll('[data-view]').forEach(function (b) { b.addEventListener('click', function () { setView(b.getAttribute('data-view')); }); });
    if (savedView === 'grid') setView('grid');

    var peek = reg.querySelector('[data-peek]');
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (peek && fine) {
      var x = 0, y = 0, raf = null;
      var move = function () { raf = null; peek.style.transform = 'translate(' + (x + 28) + 'px,' + (y - peek.offsetHeight / 2) + 'px)'; };
      rows.forEach(function (r) {
        var link = r.querySelector('.row__link');
        link.addEventListener('mouseenter', function () {
          if (list.getAttribute('data-view-mode') !== 'list') return;
          peek.innerHTML = '';
          var media = r.querySelector('.row__media').firstElementChild;
          if (media) peek.appendChild(media.cloneNode(true));
          var img = peek.querySelector('img');
          if (img) img.loading = 'eager';
          peek.classList.add('is-on');
        });
        link.addEventListener('mouseleave', function () { peek.classList.remove('is-on'); });
      });
      list.addEventListener('mousemove', function (e) {
        x = Math.min(e.clientX, window.innerWidth - peek.offsetWidth - 60);
        y = Math.max(peek.offsetHeight / 2 + 10, Math.min(e.clientY, window.innerHeight - peek.offsetHeight / 2 - 10));
        if (!raf) raf = requestAnimationFrame(move);
      });
    }
  }

  /* İletişim formu: mesajı ziyaretçinin e-posta uygulamasında hazır açar */
  var mf = document.querySelector('form[data-mailto]');
  if (mf) {
    mf.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = mf.elements.name.value.trim(), subj = mf.elements.subject.value.trim(), body = mf.elements.body.value.trim();
      var err = mf.querySelector('[data-err]');
      if (!name || body.length < 10) { err.hidden = false; err.textContent = 'Adınızı ve en az 10 karakterlik bir mesaj yazın.'; return; }
      err.hidden = true;
      window.location.href = 'mailto:' + mf.getAttribute('data-mailto') +
        '?subject=' + encodeURIComponent(subj || ('Merhaba, ben ' + name)) +
        '&body=' + encodeURIComponent(body + '\n\n' + name);
    });
  }

  /* Proje çizimleri: türe göre süz + tam ekran görüntüleyici */
  var gal = document.querySelector('[data-gallery]');
  var lb = document.querySelector('[data-lightbox]');
  if (gal) {
    var plates = Array.prototype.slice.call(gal.querySelectorAll('.plate'));
    gal.querySelectorAll('[data-kind]').forEach(function (b) {
      if (!b.classList.contains('chip')) return;
      b.addEventListener('click', function () {
        gal.querySelectorAll('.chip[data-kind]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var k = b.getAttribute('data-kind');
        plates.forEach(function (p) { p.hidden = k !== '' && p.getAttribute('data-kind') !== k; });
      });
    });
    if (lb && typeof lb.showModal === 'function') {
      var img = lb.querySelector('img'), cap = lb.querySelector('figcaption'), cur = 0, opener = null;
      var visible = function () { return plates.filter(function (p) { return !p.hidden; }); };
      var show = function (i) {
        var v = visible(); if (!v.length) return;
        cur = (i + v.length) % v.length;
        var btn = v[cur].querySelector('.plate__btn');
        img.src = btn.getAttribute('data-full');
        img.alt = btn.querySelector('img').alt;
        cap.textContent = (cur + 1) + ' / ' + v.length + '  ' + btn.getAttribute('data-caption');
      };
      gal.addEventListener('click', function (e) {
        var btn = e.target.closest('.plate__btn'); if (!btn) return;
        opener = btn;
        show(visible().indexOf(btn.closest('.plate')));
        lb.showModal();
      });
      lb.addEventListener('click', function (e) {
        var a = e.target.closest('[data-lb]');
        if (!a) return;
        if (a.dataset.lb === 'close') lb.close();
        if (a.dataset.lb === 'prev') show(cur - 1);
        if (a.dataset.lb === 'next') show(cur + 1);
      });
      lb.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') show(cur - 1);
        if (e.key === 'ArrowRight') show(cur + 1);
      });
      lb.addEventListener('close', function () { img.removeAttribute('src'); if (opener) opener.focus(); });
    }
  }
})();

/* Açılış animasyonu: oturum başına bir kez; sonunda kısa bir kararma, ardından site yumuşakça belirir */
(function () {
  var box = document.querySelector('[data-intro]');
  if (!box) return;
  var seen = false;
  try { seen = sessionStorage.getItem('hhk-intro') === '1'; } catch (e) {}
  if (seen) { box.classList.add('is-skipped'); return; }
  var v = box.querySelector('video');
  var root = document.documentElement;
  root.classList.add('intro-lock');
  var DIM = 0.7; /* saniye: videonun karardığı süre */
  var finishing = false;
  function reveal() {
    try { sessionStorage.setItem('hhk-intro', '1'); } catch (e) {}
    box.classList.add('is-done');
    root.classList.remove('intro-lock');
    setTimeout(function () { box.classList.add('is-skipped'); }, 1100);
  }
  function finish() {
    if (finishing) return;
    finishing = true;
    box.classList.add('is-dim');           /* 1) siyaha karar */
    setTimeout(reveal, DIM * 1000 + 150);  /* 2) kısa siyah bekleme, sonra site belirir */
  }
  v.muted = true;
  v.addEventListener('timeupdate', function () {
    if (v.duration && v.duration - v.currentTime <= DIM) finish();
  });
  v.addEventListener('ended', finish);
  v.addEventListener('error', function () { finishing = true; reveal(); }, true);
  var p = v.play();
  if (p && p.catch) p.catch(function () { finishing = true; reveal(); });
  setTimeout(finish, 13000); /* takılırsa sayfayı açık tut */
})();
