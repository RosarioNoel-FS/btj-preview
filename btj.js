/* Break the Jargon homepage motion. case.js (loaded after this) handles reveals, color changes, count-ups, hover photos and the sideways gallery. */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  /* 1. Opening: the jargon sentence breaks into the logo's shards, then the real headline arrives */
  var hero = document.querySelector('#bw-root .hero-break');
  if (hero && !reduced) {
    var jar = hero.querySelector('.jargon p');
    jar.setAttribute('aria-hidden', 'true');
    var words = jar.textContent.trim().split(/\s+/);
    jar.textContent = '';
    var heckles = { 'synergies': 'huh?', 'operationalize': 'meaning what?', 'paradigms.': 'says who?' }, nBuzz = 0;
    words.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'jw'; s.textContent = w; s.style.setProperty('--i', i);
      if (heckles[w.toLowerCase()]) {   /* buzzwords get a coral underline and a handwritten heckle */
        s.className = 'jw buzz'; s.style.setProperty('--n', nBuzz++);
        var note = document.createElement('i'); note.className = 'note'; note.textContent = heckles[w.toLowerCase()];
        s.appendChild(note);
      }
      jar.appendChild(s);
      if (i < words.length - 1) jar.appendChild(document.createTextNode(' '));
    });
    hero.classList.add('js');
    Array.prototype.forEach.call(hero.querySelectorAll('.shard'), function (sh, i) { sh.style.setProperty('--i', i); });
    /* the button does the scrolling for people who don't */
    hero.querySelector('.hero-cue').addEventListener('click', function () {
      window.scrollTo({ top: hero.offsetTop + (hero.offsetHeight - window.innerHeight) * 0.78, behavior: 'smooth' });
    });
    var aimWords = function () {
      var box = jar.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height / 2;
      Array.prototype.forEach.call(jar.children, function (s, i) {
        var r = s.getBoundingClientRect();
        var vx = r.left + r.width / 2 - cx, vy = r.top + r.height / 2 - cy;
        /* each word flies away from the middle, with a fixed per-word wobble so it looks the same every visit */
        var wob = Math.sin(i * 12.9898) * 43758.5453; wob = wob - Math.floor(wob);
        s.style.setProperty('--dx', (vx * 1.6 + (wob - 0.5) * 240) + 'px');
        s.style.setProperty('--dy', (vy * 2.2 + (wob - 0.5) * 160 - 60) + 'px');
        s.style.setProperty('--rot', ((wob - 0.5) * 70) + 'deg');
      });
    };
    var tick = false;
    var update = function () {
      tick = false;
      var total = hero.offsetHeight - window.innerHeight;
      var p = total > 0 ? clamp(-hero.getBoundingClientRect().top / total) : 1;
      var a = ease(clamp((p - 0.04) / 0.42));
      hero.style.setProperty('--a', a.toFixed(4));
      hero.classList.toggle('broken', a > 0.15);
      hero.style.setProperty('--b', ease(clamp((p - 0.24) / 0.4)).toFixed(4));
    };
    hero.style.setProperty('--a', 0); hero.style.setProperty('--b', 0);
    aimWords(); update();
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', function () { hero.style.setProperty('--a', 0); aimWords(); update(); });
  }

  /* 1c. Version C: show the headline once the paper has torn clear (or straight away if the video can't play) */
  var paper = document.querySelector('#bw-root .hero-paper');
  if (paper) {
    var vid = paper.querySelector('video'), show = function () { paper.classList.add('in'); };
    if (reduced) show();
    else {
      vid.defaultPlaybackRate = vid.playbackRate = 1.6;
      vid.addEventListener('timeupdate', function () { if (vid.currentTime > 3.1) show(); });
      vid.addEventListener('ended', show); vid.addEventListener('error', show, true);
      vid.play().catch(show);
      setTimeout(show, 7000);
    }
  }

  /* 2. Team line: words fill in as you scroll (same behavior as the BTWN WRLDS mission line) */
  var scrub = document.querySelector('#bw-root [data-scrub-fill]');
  if (scrub && !reduced) {
    var chunks = Array.prototype.slice.call(scrub.childNodes);
    scrub.textContent = '';
    var addWord = function (parent, text) { var s = document.createElement('span'); s.className = 'w'; s.textContent = text; parent.appendChild(s); };
    chunks.forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) scrub.appendChild(document.createTextNode(' ')); else addWord(scrub, part);
        });
      } else if (node.nodeType === 1) {
        var wrap = document.createElement(node.tagName.toLowerCase());
        addWord(wrap, node.textContent); scrub.appendChild(wrap);
      }
    });
    var wordEls = scrub.querySelectorAll('.w'), t2 = false;
    var fill = function () {
      t2 = false;
      var rect = scrub.getBoundingClientRect(), vh = window.innerHeight, start = vh * 0.85, end = vh * 0.35;
      var lit = Math.round(clamp((start - rect.top) / (rect.height + (start - end))) * wordEls.length);
      for (var i = 0; i < wordEls.length; i++) wordEls[i].classList.toggle('lit', i < lit);
    };
    window.addEventListener('scroll', function () { if (!t2) { t2 = true; requestAnimationFrame(fill); } }, { passive: true });
    fill();
  }

  /* 3. Team strip: one row drifts sideways; scrolling gives it a push */
  var row = document.querySelector('#bw-root .made-row');
  if (row && !reduced) {
    Array.prototype.slice.call(row.children).forEach(function (f) {   /* second copy so the loop has no gap */
      var c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true');
      var im = c.querySelector('img'); if (im) im.alt = '';
      row.appendChild(c);
    });
    var pos = 0, boost = 0, lastY = window.scrollY, last = null, onScreen = false;
    var frame = function (t) {
      if (!onScreen) { last = null; return; }
      var dt = last === null ? 16 : Math.min(t - last, 50); last = t;
      boost *= 0.92;
      var half = row.scrollWidth / 2;
      pos -= 0.035 * dt + boost;
      if (pos <= -half) pos += half;
      row.style.transform = 'translateX(' + pos + 'px)';
      requestAnimationFrame(frame);
    };
    window.addEventListener('scroll', function () { var y = window.scrollY; boost = Math.min(boost + Math.abs(y - lastY) * 0.06, 14); lastY = y; }, { passive: true });
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) requestAnimationFrame(frame); }, { threshold: 0 }).observe(row.parentNode);
  }

  /* 3b. Method graphics replay every time they scroll back in (case.js only plays reveals once) */
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var mio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('in', e.isIntersecting); });
    }, { threshold: 0.15 });
    document.querySelectorAll('#bw-root .mviz').forEach(function (m) { mio.observe(m); });
  }

  /* 4. Contact form: not connected yet in the mock-up */
  var form = document.querySelector('#bw-root .contact form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelector('.form-msg').textContent = 'Mock-up only: the form is not connected yet.';
  });
})();
