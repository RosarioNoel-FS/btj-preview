/* BTWN WRLDS case study pages: motion wiring. Shared by bobica.html and brce.html. */
(function () {
  var root = document.getElementById('bw-root');
  if (!root) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $$ = function (sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); };

  /* 1. Split big titles into letters that rise one after another */
  $$('.split').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = '';
    var n = 0;
    words.forEach(function (w, wi) {
      var word = document.createElement('span');
      word.className = 'word'; word.setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(w, function (c) {
        var ch = document.createElement('span');
        ch.className = 'ch'; ch.textContent = c;
        ch.style.transitionDelay = (n++ * 0.045) + 's';
        word.appendChild(ch);
      });
      el.appendChild(word);
      if (wi < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });

  /* 2. Reveal things as they scroll into view */
  var toReveal = $$('.reveal, .split');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
    toReveal.forEach(function (el) { io.observe(el); });
  } else {
    toReveal.forEach(function (el) { el.classList.add('in'); });
  }

  /* 3. Page color changes to match whichever section is in the middle of the screen */
  var colorSections = $$('[data-bg]');
  function setColors(s) {
    root.style.setProperty('--page-bg', s.getAttribute('data-bg'));
    root.style.setProperty('--page-fg', s.getAttribute('data-fg') || '#212121');
    if (s.getAttribute('data-accent')) root.style.setProperty('--accent', s.getAttribute('data-accent'));
  }
  if (colorSections.length) {
    setColors(colorSections[0]);
    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) setColors(e.target); });
      }, { rootMargin: '-50% 0px -50% 0px' });
      colorSections.forEach(function (s) { cio.observe(s); });
    }
  }

  /* 4. Numbers count up when they come into view */
  var counters = $$('[data-count]');
  function fmt(el, v) {
    var dec = +(el.getAttribute('data-decimals') || 0);
    return (el.getAttribute('data-prefix') || '') + v.toFixed(dec) + (el.getAttribute('data-suffix') || '');
  }
  counters.forEach(function (el) { el.textContent = fmt(el, reduced ? +el.getAttribute('data-count') : 0); });
  if (!reduced && 'IntersectionObserver' in window) {
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        nio.unobserve(e.target);
        var el = e.target, end = +el.getAttribute('data-count'), t0 = null, dur = 1600;
        (function tick(t) {
          if (t0 === null) t0 = t;
          var p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 4);
          el.textContent = fmt(el, end * eased);
          if (p < 1) requestAnimationFrame(tick);
        })(performance.now());
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { nio.observe(el); });
  } else {
    counters.forEach(function (el) { el.textContent = fmt(el, +el.getAttribute('data-count')); });
  }

  /* 5. "Our part" list: a photo follows the mouse while hovering a row (computers only) */
  var roles = $$('.role[data-peek]');
  if (roles.length && fine) {
    var peek = document.createElement('div');
    peek.className = 'role-peek'; peek.setAttribute('aria-hidden', 'true');
    var peekImg = document.createElement('img'); peekImg.alt = '';
    peek.appendChild(peekImg); root.appendChild(peek);
    var px = 0, py = 0, cx = 0, cy = 0, raf = null;
    function follow() {
      cx += (px - cx) * 0.18; cy += (py - cy) * 0.18;
      peek.style.left = cx + 'px'; peek.style.top = cy + 'px';
      raf = Math.abs(px - cx) + Math.abs(py - cy) > 0.5 ? requestAnimationFrame(follow) : null;
    }
    roles.forEach(function (r) {
      var src = r.getAttribute('data-peek');
      new Image().src = src; /* load ahead so it shows instantly */
      r.addEventListener('mouseenter', function (e) {
        peekImg.src = src; peek.classList.add('on');
        if (!cx) { cx = e.clientX; cy = e.clientY; }
      });
      r.addEventListener('mouseleave', function () { peek.classList.remove('on'); });
      r.addEventListener('mousemove', function (e) {
        px = e.clientX + 40; py = e.clientY;
        if (!raf) raf = requestAnimationFrame(follow);
      });
    });
  }

  /* 6. Sideways gallery: scrolling down moves the photos sideways (computers and tablets) */
  var hs = $$('.hscroll');
  function sizeHscroll() {
    hs.forEach(function (sec) {
      var track = sec.querySelector('.hscroll-track');
      if (window.innerWidth <= 760 || reduced) { sec.style.height = ''; track.style.transform = ''; return; }
      var extra = track.scrollWidth - window.innerWidth;
      sec.style.height = (window.innerHeight + Math.max(extra, 0) * 1.7) + 'px'; /* more scrolling per sideways pixel = a slower, calmer move */
    });
  }

  /* 7. Parallax: photos drift at different speeds */
  var par = $$('[data-speed]');

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = window.innerHeight;
      if (window.innerWidth > 760 && !reduced) {
        hs.forEach(function (sec) {
          var track = sec.querySelector('.hscroll-track');
          var bar = sec.querySelector('.hscroll-bar i');
          var r = sec.getBoundingClientRect();
          var total = sec.offsetHeight - vh;
          var p = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
          var extra = track.scrollWidth - window.innerWidth;
          track.style.transform = 'translateX(' + (-extra * p) + 'px)';
          if (bar) bar.style.transform = 'scaleX(' + p + ')';
        });
      }
      if (!reduced) {
        par.forEach(function (el) {
          var r = el.getBoundingClientRect();
          var mid = r.top + r.height / 2 - vh / 2;
          el.style.transform = 'translateY(' + (mid * -parseFloat(el.getAttribute('data-speed'))) + 'px)';
        });
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { sizeHscroll(); onScroll(); });
  window.addEventListener('load', function () { sizeHscroll(); onScroll(); });
  sizeHscroll(); onScroll();

  /* 8. Videos: only play while on screen (saves battery and data) */
  var vids = $$('video[data-autoplay]');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !reduced) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.15 });
    vids.forEach(function (v) { v.muted = true; vio.observe(v); });
  }

  /* 9. Sound on/off buttons */
  $$('[data-sound-for]').forEach(function (btn) {
    var v = document.getElementById(btn.getAttribute('data-sound-for'));
    if (!v) return;
    btn.addEventListener('click', function () {
      v.muted = !v.muted;
      if (!v.muted) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      btn.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
      btn.querySelector('.label').textContent = v.muted ? 'Sound on' : 'Sound off';
    });
  });

  /* 10. Phone menu */
  var header = root.querySelector('.site-header');
  var toggle = header && header.querySelector('.menu-toggle');
  if (toggle) {
    var setOpen = function (open) {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', function () { setOpen(!header.classList.contains('menu-open')); });
    header.querySelectorAll('.site-nav a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('menu-open')) { setOpen(false); toggle.focus(); } });
    document.addEventListener('click', function (e) { if (header.classList.contains('menu-open') && !header.contains(e.target)) setOpen(false); });
  }
})();
