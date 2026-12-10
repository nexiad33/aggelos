/* =====================================================================
   Version 3 — site logic. Content lives in js/content.js; you normally
   don't need to edit this file.

   Pages (chosen by the part of the link after #):
     (nothing)     home: intro, then the projects along the axis
     #projects     home, scrolled to the projects
     #about        about
     #contact      contact
     #<slug>       one project

   Interactions:
     - the intro glides down to the projects after a moment
     - images grow as they reach the middle of the screen
     - on a project page, a click enlarges a photo in place; moving the
       mouse off it (or Esc) puts it back. Phones open a photo viewer.
     - the project text is a miniature that opens to full size
     - pages fade out and in
   ===================================================================== */
(() => {
  'use strict';

  const C = window.SITE_CONTENT;
  if (!C) {
    console.error('js/content.js did not load.');
    return;
  }

  const LANGS = ['el', 'en'];
  const PAGES = ['about', 'contact'];
  const HOME_WEIGHTS = [1, 0.58, 0.84, 0.5, 0.94, 0.66, 0.78];
  const SHOT_WEIGHTS = [1, 0.72, 0.56, 0.9, 0.64, 0.82];
  const DESC_SCALE = 0.27;     // must match --s in css/style.css
  const EXPAND_MS = 900;       // must match .shot.is-anim in css/style.css
  const FADE_MS = 420;         // must match .view transition in css/style.css
  const AXIS_MOBILE = 20;      // --axis-x on small screens (1.25rem)

  const root = document.documentElement;
  const view = document.getElementById('main');
  const menu = document.getElementById('menu');
  const lb = document.getElementById('lb');
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqWide = matchMedia('(min-width: 800px)');
  const mqFine = matchMedia('(hover: hover) and (pointer: fine)');

  const projects = asList(C.projects);
  let lang = pickInitialLang();
  let route = null;       // the page on screen
  let wanted = null;      // the page being opened (differs from route during the fade)
  let navToken = 0;
  let userActed = false;
  let lastSwipe = -1e9;

  /* ---------- Helpers ---------- */

  function asList(v) {
    return Array.isArray(v) ? v : v ? [v] : [];
  }

  function pickInitialLang() {
    const fromUrl = new URLSearchParams(location.search).get('lang');
    if (LANGS.includes(fromUrl)) return fromUrl;
    try {
      const saved = localStorage.getItem('lang');
      if (LANGS.includes(saved)) return saved;
    } catch (_) { /* storage blocked */ }
    return LANGS.includes(C.defaultLang) ? C.defaultLang : 'el';
  }

  const isLocalized = (v) =>
    v !== null && typeof v === 'object' && !Array.isArray(v) && LANGS.some((l) => l in v);

  /** Pick the current-language value of a {el, en} pair (or return plain values as-is). */
  const tr = (v) => (isLocalized(v) ? (v[lang] ?? v[C.defaultLang] ?? '') : v);

  /** Read a dotted path from the content object, e.g. "ui.nav.about". */
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), C);

  /** UI string with {placeholders}. */
  const ui = (key, vars) => {
    let s = String(tr(get('ui.' + key)) ?? '');
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(v);
    return s;
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const motion = (ms) => (mqReduce.matches ? 0 : ms);
  const fullName = () => `${tr(C.person.firstName)} ${tr(C.person.lastName)}`;
  const imgRatio = (img) => (img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 4 / 3);
  const telHref = (phone) => 'tel:' + String(phone).replace(/[^\d+]/g, '');
  const gutterPx = (vw) => clamp(vw * 0.03, 16, 40);

  /** Tiny element builder. Text is always set with textContent (safe). */
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c);
    return el;
  }

  const ICONS = {
    back: 'M19 12H5M11 6l-6 6 6 6',
    down: 'M6 9l6 6 6-6',
    plus: 'M12 5v14M5 12h14',
    prev: 'M15 18l-6-6 6-6',
    next: 'M9 6l6 6-6 6',
    expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  };

  function icon(name) {
    const t = document.createElement('template');
    t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="${ICONS[name]}"/></svg>`;
    return t.content.firstElementChild;
  }

  /* ---------- Smooth scrolling that the visitor can interrupt ---------- */

  let scrollAnim = null;

  function cancelScroll() {
    if (!scrollAnim) return;
    cancelAnimationFrame(scrollAnim.raf);
    scrollAnim.resolve();
    scrollAnim = null;
  }

  /** Scroll to y over ms. With lock, wheel and touch are held until it ends. */
  function animateScroll(y, ms, { lock = false } = {}) {
    cancelScroll();
    const from = window.scrollY;
    if (ms <= 0 || Math.abs(y - from) < 1) {
      window.scrollTo(0, y);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const start = performance.now();
      const anim = { lock, raf: 0, resolve };
      const tick = (now) => {
        const t = Math.min(1, (now - start) / ms);
        window.scrollTo(0, from + (y - from) * easeInOut(t));
        if (t < 1) {
          anim.raf = requestAnimationFrame(tick);
        } else {
          scrollAnim = null;
          resolve();
        }
      };
      anim.raf = requestAnimationFrame(tick);
      scrollAnim = anim;
    });
  }

  function onUserInput(e) {
    userActed = true;
    if (!scrollAnim) return;
    if (scrollAnim.lock) {
      if (e.cancelable && (e.type === 'wheel' || e.type === 'touchmove')) e.preventDefault();
      return;
    }
    cancelScroll();
  }

  /* ---------- Images that grow towards the middle of the screen ---------- */

  const scale = { items: [], index: [], frozen: false, raf: 0 };

  function collectScale() {
    scale.items = $$('.piece', view).map((el) => ({
      el,
      img: $('img', el),
      weight: Number(el.dataset.weight) || 1,
      w: -1,
    }));
    scale.index = $$('.index li', view);
    scale.items.forEach((it) => {
      if (it.img && !it.img.complete) it.img.addEventListener('load', queueScale, { once: true });
    });
  }

  /** Let the scroll sizing run again after a photo was enlarged. */
  function unfreezeScale() {
    scale.frozen = false;
    scale.items.forEach((it) => { it.w = -1; });
    queueScale();
  }

  function queueScale() {
    if (scale.raf) return;
    scale.raf = requestAnimationFrame(() => {
      scale.raf = 0;
      updateScale();
    });
  }

  function updateScale() {
    const vw = root.clientWidth;
    const vh = window.innerHeight;
    const wide = mqWide.matches;
    const mid = vh / 2;

    if (!scale.frozen && scale.items.length) {
      const avail = wide ? vw / 2 - gutterPx(vw) : vw - AXIS_MOBILE - gutterPx(vw);
      const base = wide ? Math.min(avail * 0.74, 600) : avail;
      const maxH = vh * (wide ? 0.64 : 0.56);
      const reach = vh * 0.42;
      // Read every position first, then write every width (one layout pass).
      const rects = scale.items.map((it) => it.el.getBoundingClientRect());
      scale.items.forEach((it, k) => {
        if (it.el.classList.contains('is-expanded')) return;
        const peak = Math.min(base * lerp(0.8, 1, it.weight), maxH * imgRatio(it.img));
        const rest = peak * (wide ? 0.44 : 0.76);
        let f = 0.6;
        if (!mqReduce.matches) {
          const r = rects[k];
          f = smooth(1 - Math.abs(r.top + r.height / 2 - mid) / reach);
        }
        const w = Math.round(rest + (peak - rest) * f);
        if (w !== it.w) {
          it.w = w;
          it.el.style.setProperty('--w', w + 'px');
        }
      });
    }

    // Titles in the index are brightest in the middle of the screen.
    if (scale.index.length) {
      const rects = scale.index.map((li) => li.getBoundingClientRect());
      scale.index.forEach((li, k) => {
        const r = rects[k];
        const f = smooth(1 - Math.abs(r.top + r.height / 2 - mid) / (vh * 0.38));
        li.style.opacity = (0.22 + 0.78 * f).toFixed(3);
      });
    }
  }

  /* ---------- Carousel on the project cards ---------- */

  const cardIdx = new Map(); // slug -> photo shown (kept when the page is redrawn)

  function stepCard(card, dir) {
    const p = projects.find((x) => x.slug === card.dataset.slug);
    const imgs = p ? asList(p.images) : [];
    const n = imgs.length;
    const img = $('.card__link img', card);
    if (n < 2 || !img) return;

    const i = ((cardIdx.get(p.slug) || 0) + dir + n) % n;
    cardIdx.set(p.slug, i);
    const count = $('.card__count', card);
    if (count) count.textContent = `${i + 1} / ${n}`;

    // Fade out, load the next photo, swap, fade in. Fast clicks just keep the latest.
    img.classList.add('is-swap');
    const pre = new Image();
    pre.src = imgs[i];
    const ready = new Promise((r) => { pre.onload = pre.onerror = r; });
    Promise.all([ready, wait(motion(200))]).then(() => {
      const src = imgs[cardIdx.get(p.slug) || 0];
      const done = () => {
        img.classList.remove('is-swap');
        queueScale();
      };
      if (img.getAttribute('src') === src) { done(); return; }
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      img.src = src;
    });
    new Image().src = imgs[(i + dir + n) % n];
  }

  /* ---------- Earth background ---------- */

  function buildEarth() {
    const map = $('#earth-map');
    if (!map) return;
    let seed = 20240611;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    // Rings of a hill drawn like contour lines: one blobby outline, repeated smaller.
    const hill = (cx, cy, rings, step) => {
      const waves = [2, 3, 5].map((k) => ({ k, a: 0.05 + rnd() * 0.07, p: rnd() * 6.283 }));
      let out = '';
      for (let r = 1; r <= rings; r++) {
        const base = 30 + r * step;
        const pts = [];
        for (let a = 0; a < 40; a++) {
          const th = (a / 40) * 6.283;
          let k = 1;
          waves.forEach((w) => { k += w.a * Math.sin(w.k * th + w.p + r * 0.11); });
          pts.push([cx + Math.cos(th) * base * k, cy + Math.sin(th) * base * k * 0.8]);
        }
        const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const m0 = mid(pts[pts.length - 1], pts[0]);
        let d = `M${m0[0].toFixed(1)} ${m0[1].toFixed(1)}`;
        pts.forEach((p, i) => {
          const m = mid(p, pts[(i + 1) % pts.length]);
          d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
        });
        out += `<path d="${d}Z" vector-effect="non-scaling-stroke"/>`;
      }
      return out;
    };

    map.innerHTML =
      '<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" focusable="false">' +
      hill(330, 400, 11, 26) + hill(700, 640, 9, 30) + hill(560, 150, 5, 22) +
      '</svg>';
  }

  /* ---------- Photo enlarged in place (desktop) ---------- */

  const EXP = { piece: null, prevScroll: 0, prevW: 0, target: 0, busy: false, armed: false };
  const canExpand = () => mqWide.matches && mqFine.matches;

  function shotLabel(piece, expanded) {
    const n = $$('.shot', view).length;
    const i = Number(piece.dataset.index) + 1;
    piece.setAttribute('aria-label', ui(expanded ? 'project.shrink' : 'project.enlarge', { i, n }));
  }

  function onShot(piece) {
    if (EXP.busy) return;
    if (EXP.piece) {
      collapse({ restore: true });
      return;
    }
    if (!canExpand()) {
      const p = projects[route.index];
      openLightbox(asList(p.images), Number(piece.dataset.index), tr(p.title));
      return;
    }
    expand(piece);
  }

  function expand(piece) {
    const ratio = imgRatio($('img', piece));
    const vw = root.clientWidth;
    const vh = window.innerHeight;
    const marginX = 20;
    const marginY = 56; // clears the corner buttons and the ticker
    const W = Math.floor(Math.min(vw - 2 * marginX, (vh - 2 * marginY) * ratio));
    const H = W / ratio;
    const r = piece.getBoundingClientRect();
    const fromLeft = piece.closest('.row').classList.contains('row--l');
    const top = r.top + window.scrollY;
    const maxScroll = Math.max(0, root.scrollHeight + (H - r.height) - vh);
    const target = clamp(top - marginY - (vh - 2 * marginY - H) / 2, 0, maxScroll);
    const ms = motion(EXPAND_MS);

    Object.assign(EXP, { piece, prevScroll: window.scrollY, prevW: r.width, target, busy: true, armed: false });
    scale.frozen = true;

    piece.classList.add('is-anim', 'is-expanded');
    piece.style.setProperty('--w', W + 'px');
    // Slide it so its centre sits on the axis (the middle of the screen).
    piece.style.setProperty('--tx', (fromLeft ? W / 2 : -W / 2) + 'px');
    shotLabel(piece, true);
    animateScroll(target, ms, { lock: true });

    setTimeout(() => {
      piece.classList.remove('is-anim');
      EXP.busy = false;
    }, ms + 40);
  }

  function collapse({ restore = true, instant = false } = {}) {
    const piece = EXP.piece;
    if (!piece) return;

    if (instant) {
      piece.classList.remove('is-anim', 'is-expanded');
      piece.style.setProperty('--w', EXP.prevW + 'px');
      piece.style.setProperty('--tx', '0px');
      shotLabel(piece, false);
      Object.assign(EXP, { piece: null, busy: false, armed: false });
      unfreezeScale();
      return;
    }

    if (EXP.busy) return;
    EXP.busy = true;
    const ms = motion(EXPAND_MS);
    const visitorScrolled = Math.abs(window.scrollY - EXP.target) > 40;

    piece.classList.add('is-anim');
    piece.classList.remove('is-expanded');
    piece.style.setProperty('--w', EXP.prevW + 'px');
    piece.style.setProperty('--tx', '0px');
    shotLabel(piece, false);
    if (restore && !visitorScrolled) animateScroll(EXP.prevScroll, ms, { lock: true });

    setTimeout(() => {
      piece.classList.remove('is-anim');
      Object.assign(EXP, { piece: null, busy: false, armed: false });
      unfreezeScale();
    }, ms + 40);
  }

  function resetExpand() {
    if (EXP.piece && view.contains(EXP.piece)) collapse({ instant: true });
    Object.assign(EXP, { piece: null, busy: false, armed: false });
    scale.frozen = false;
  }

  /* ---------- Project text: a miniature that opens to full size ---------- */

  function descParts() {
    const d = $('.desc', view);
    if (!d) return null;
    return { d, text: $('.desc__text', d), frame: $('.desc__frame', d), btn: $('.desc-toggle', view) };
  }

  function isDescOpen() {
    const d = $('.desc', view);
    return Boolean(d && d.classList.contains('is-open'));
  }

  function syncDesc() {
    const p = descParts();
    if (!p) return;
    const mini = mqWide.matches;
    p.d.classList.toggle('is-mini', mini);
    if (!mini) {
      p.d.classList.remove('is-open');
      p.frame.style.height = '';
      return;
    }
    const open = p.d.classList.contains('is-open');
    p.frame.style.height = `${Math.ceil(p.text.offsetHeight * (open ? 1 : DESC_SCALE))}px`;
    if (p.btn) {
      p.btn.setAttribute('aria-expanded', String(open));
      p.btn.setAttribute('aria-label', ui(open ? 'project.textLess' : 'project.textMore'));
    }
  }

  function setDesc(open) {
    const p = descParts();
    if (!p || !mqWide.matches) return;
    p.d.classList.toggle('is-open', open);
    syncDesc();
  }

  /* ---------- Page pieces ---------- */

  function footer() {
    return h('footer', { class: 'row foot' },
      h('p', { class: 'row__l cell--text', text: `© ${new Date().getFullYear()} ${fullName()}` }),
      h('p', { class: 'row__r cell--text foot__links' },
        h('button', { class: 'to-top', type: 'button', text: ui('footer.top') })));
  }

  function pageHead(titleNodes, rightNodes, before) {
    return h('header', { class: 'row head' },
      h('div', { class: 'row__l cell--text head__l' }, before, h('div', { class: 'vtitle' }, titleNodes)),
      h('div', { class: 'row__r cell--text head__r' }, rightNodes));
  }

  /* ---------- Pages ---------- */

  function renderHome() {
    const p = C.person;

    const intro = h('section', { class: 'intro', 'aria-labelledby': 'intro-name' },
      h('h1', { class: 'row intro__name', id: 'intro-name', tabindex: '-1' },
        h('span', { class: 'row__l cell--text' }, h('span', { class: 'intro__w', text: tr(p.firstName) + ' ' })),
        h('span', { class: 'row__r cell--text' }, h('span', { class: 'intro__w', text: tr(p.lastName) }))),
      h('p', { class: 'row intro__role' },
        h('span', { class: 'row__l cell--text', text: tr(p.role) + ' ' }),
        h('span', { class: 'row__r cell--text', text: tr(p.city) })),
      C.intro && C.intro.tagline
        ? h('p', { class: 'row intro__tagline' }, h('span', { class: 'row__r cell--text', text: tr(C.intro.tagline) }))
        : null,
      h('button', { class: 'intro__go', type: 'button', 'aria-label': ui('intro.go') }, icon('down')));

    const rows = projects.map((pr, i) => {
      const side = i % 2 ? 'r' : 'l';
      const imgs = asList(pr.images);
      const at = Math.min(cardIdx.get(pr.slug) || 0, Math.max(0, imgs.length - 1));
      const arrows = imgs.length > 1
        ? [
          h('button', { class: 'card__nav card__nav--prev', type: 'button', 'data-dir': -1, 'aria-label': ui('lightbox.prev') }, icon('prev')),
          h('button', { class: 'card__nav card__nav--next', type: 'button', 'data-dir': 1, 'aria-label': ui('lightbox.next') }, icon('next')),
          h('span', { class: 'card__count', 'aria-hidden': 'true', text: `${at + 1} / ${imgs.length}` }),
        ]
        : [];
      // The photo and the caption are two links to the same project; the arrows sit beside them.
      const card = h('div', { class: 'piece card', 'data-slug': pr.slug, 'data-weight': HOME_WEIGHTS[i % HOME_WEIGHTS.length] },
        h('div', { class: 'card__img' },
          h('a', { class: 'card__link', href: '#' + pr.slug, 'aria-label': tr(pr.title) },
            imgs[at] ? h('img', { src: imgs[at], alt: '', loading: i < 2 ? 'eager' : 'lazy', decoding: 'async' }) : null),
          arrows),
        h('a', { class: 'card__cap', href: '#' + pr.slug, tabindex: '-1', 'aria-hidden': 'true' },
          h('span', { class: 'card__title', text: tr(pr.title) }),
          h('span', { class: 'card__meta', text: [tr(pr.location), pr.year].filter(Boolean).join(' / ') })));
      const year = h('span', { class: 'row__year', 'aria-hidden': 'true', text: pr.year || '' });
      return h('li', { class: `row row--${side} tick`, 'data-slug': pr.slug },
        h('div', { class: 'row__l' }, side === 'l' ? card : year),
        h('div', { class: 'row__r' }, side === 'r' ? card : year));
    });

    const work = h('section', { class: 'work', 'aria-labelledby': 'work-title' },
      h('h2', { class: 'sr-only', id: 'work-title', text: ui('nav.projects') }),
      h('ul', { class: 'rows' }, rows));

    return [intro, work, footer()];
  }

  function renderProject(i) {
    const p = projects[i];
    const images = asList(p.images);
    const n = images.length;

    const meta = [['year', p.year], ['type', tr(p.type)], ['area', p.area]].filter(([, v]) => v);
    const head = pageHead(
      [
        h('h1', { class: 'vtitle__main', tabindex: '-1', text: tr(p.title) }),
        p.location ? h('p', { class: 'vtitle__sub', text: tr(p.location) }) : null,
      ],
      h('dl', { class: 'meta' }, meta.map(([k, v]) => h('div', {}, h('dt', { text: ui('meta.' + k) }), h('dd', { text: String(v) })))),
      h('a', { class: 'back', href: '#projects' }, icon('back'), h('span', { text: ui('project.back') })));

    const shot = (src, k) => {
      const side = k % 2 ? 'l' : 'r';
      const btn = h('button', {
        class: 'piece shot',
        type: 'button',
        'data-index': k,
        'data-weight': SHOT_WEIGHTS[k % SHOT_WEIGHTS.length],
        'aria-label': ui('project.enlarge', { i: k + 1, n }),
      }, h('img', { src, alt: '', loading: k === 0 ? 'eager' : 'lazy', decoding: 'async' }));
      return h('div', { class: `row row--shot row--${side} tick` },
        h('div', { class: 'row__l' }, side === 'l' ? btn : null),
        h('div', { class: 'row__r' }, side === 'r' ? btn : null));
    };
    const shots = images.map(shot);

    const paras = asList(tr(p.description));
    const desc = paras.length
      ? h('div', { class: 'row row--desc' },
        h('div', { class: 'row__l cell--text' },
          h('div', { class: 'desc' + (mqWide.matches ? ' is-mini' : ''), id: 'desc' },
            h('div', { class: 'desc__frame' },
              h('div', { class: 'desc__text' }, paras.map((t) => h('p', { text: t })))))),
        h('div', { class: 'row__r cell--text' },
          h('button', {
            class: 'desc-toggle',
            type: 'button',
            'aria-controls': 'desc',
            'aria-expanded': 'false',
            'aria-label': ui('project.textMore'),
          }, icon('plus'))))
      : null;

    const next = projects.length > 1 ? projects[(i + 1) % projects.length] : null;
    const nextLink = next
      ? h('a', { class: 'row next tick tick--mid', href: '#' + next.slug },
        h('span', { class: 'row__l cell--text next__label', text: ui('project.next') }),
        h('span', { class: 'row__r cell--text next__title', text: tr(next.title) }))
      : null;

    return [head, shots[0], desc, shots.slice(1), nextLink, footer()];
  }

  function renderAbout() {
    const a = C.about;

    const head = pageHead(
      h('h1', { class: 'vtitle__main', tabindex: '-1', text: ui('nav.about') }),
      h('p', { class: 'lead', text: tr(a.lead) }));

    const intro = h('div', { class: 'row row--about' },
      h('div', { class: 'row__l' },
        a.portrait
          ? h('figure', { class: 'piece portrait', 'data-weight': '1' },
            h('img', { src: a.portrait, alt: tr(a.portraitAlt) || '', decoding: 'async' }))
          : null),
      h('div', { class: 'row__r cell--text prose' }, asList(tr(a.text)).map((t) => h('p', { text: t }))));

    const edu = asList(a.education);
    const education = edu.length
      ? h('section', { class: 'block', 'aria-labelledby': 'edu-h' },
        h('div', { class: 'row' }, h('h2', { class: 'row__l cell--text label', id: 'edu-h', text: ui('about.education') })),
        h('ol', { class: 'tl' }, edu.map((e) => h('li', { class: 'row tl__row tick tick--mid' },
          h('div', { class: 'row__l cell--text tl__years', text: e.years || '' }),
          h('div', { class: 'row__r cell--text' },
            h('span', { class: 'tl__title', text: tr(e.title) }),
            e.school ? h('span', { class: 'tl__sub', text: tr(e.school) }) : null)))))
      : null;

    const svc = asList(tr(a.services));
    const services = svc.length
      ? h('section', { class: 'block row row--svc', 'aria-labelledby': 'svc-h' },
        h('h2', { class: 'row__l cell--text label', id: 'svc-h', text: ui('about.services') }),
        h('ul', { class: 'row__r cell--text svc' }, svc.map((s) => h('li', { text: s }))))
      : null;

    return [head, intro, education, services, footer()];
  }

  function renderContact() {
    const c = C.contact;

    const head = pageHead(
      h('h1', { class: 'vtitle__main', tabindex: '-1', text: ui('nav.contact') }),
      h('p', { class: 'lead', text: tr(c.intro) }));

    const items = [];
    if (c.email) items.push(['email', h('a', { class: 'c-email', href: 'mailto:' + c.email, text: c.email })]);
    if (c.phone) items.push(['phone', h('a', { href: telHref(c.phone), text: c.phone })]);
    if (c.address) {
      items.push(['address', c.mapUrl
        ? h('a', { href: c.mapUrl, rel: 'noopener', text: tr(c.address) })
        : h('span', { text: tr(c.address) })]);
    }
    const socials = asList(c.socials).filter((s) => s && s.url);
    if (socials.length) {
      items.push(['social', h('ul', { class: 'c-social' },
        socials.map((s) => h('li', {}, h('a', { href: s.url, rel: 'noopener', text: s.label }))))]);
    }

    const list = h('dl', { class: 'contact' }, items.map(([k, v]) => h('div', { class: 'row c-row tick tick--mid' },
      h('dt', { class: 'row__l cell--text', text: ui('contact.' + k) }),
      h('dd', { class: 'row__r cell--text' }, v))));

    const logo = h('div', { class: 'row c-logo' },
      h('span', { class: 'row__r cell--text' },
        h('img', { src: 'assets/img/logo.jpeg', alt: tr(C.person.firstName) + ' ' + tr(C.person.lastName), width: 480, height: 480, loading: 'lazy', decoding: 'async' })));

    return [head, list, logo, footer()];
  }

  /* ---------- Static parts: corner buttons, menu, ticker ---------- */

  const NAV = [['projects', '#projects'], ['about', '#about'], ['contact', '#contact']];

  function buildMenu() {
    const items = NAV.map(([key, href]) => ({ key, href, label: ui('nav.' + key) }));
    const mid = Math.floor(items.length / 2);
    const fade = (i) => String(Math.max(0.45, 1 - 0.3 * Math.abs(i - mid)));
    const link = (it, i, extra = {}) =>
      h('a', { href: it.href, 'data-key': it.key, style: `--o:${fade(i)}`, text: it.label, ...extra });
    const sep = () => h('span', { class: 'menu__sep', 'aria-hidden': 'true' });

    // Desktop: one line, with the middle word cut in two by the axis.
    const left = [];
    const right = [];
    items.forEach((it, i) => {
      if (i < mid) {
        left.push(link(it, i), sep());
      } else if (i > mid) {
        right.push(sep(), link(it, i));
      } else {
        const cut = Math.ceil(it.label.length / 2);
        left.push(link(it, i, { class: 'split split--l', 'aria-label': it.label, text: it.label.slice(0, cut) }));
        right.push(link(it, i, { class: 'split split--r', 'aria-hidden': 'true', tabindex: '-1', text: it.label.slice(cut) }));
      }
    });

    const c = C.contact;
    const email = () => (c.email ? h('a', { href: 'mailto:' + c.email, text: c.email }) : null);
    const phone = () => (c.phone ? h('a', { href: telHref(c.phone), text: c.phone }) : null);

    $('#menu-nav').replaceChildren(
      h('div', { class: 'menu__line' },
        h('div', { class: 'menu__half menu__half--l' }, left),
        h('div', { class: 'menu__half menu__half--r' }, right)),
      h('div', { class: 'menu__meta' }, h('div', {}, email()), h('div', {}, phone())),
      h('div', { class: 'menu__m' },
        h('ul', { class: 'menu__list' }, items.map((it, i) => h('li', {}, link(it, i)))),
        h('p', { class: 'menu__m-meta' }, email(), phone())));
    markCurrent();
  }

  function markCurrent() {
    const key = !route ? '' : (route.name === 'home' || route.name === 'project') ? 'projects' : route.name;
    $$('#menu-nav a[data-key]').forEach((a) => {
      if (a.dataset.key === key) a.setAttribute('aria-current', route.name === 'project' ? 'true' : 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function buildTicker() {
    const track = $('#ticker-track');
    const win = track.parentElement;
    const placeOf = (p) => String(tr(p.place) || String(tr(p.location) || '').split(',')[0]).trim();
    const items = projects.filter((p) => placeOf(p));
    const group = (clone) => items.map((p) =>
      h('li', clone ? { 'aria-hidden': 'true' } : {},
        h('a', { href: '#' + p.slug, tabindex: clone ? '-1' : null, text: placeOf(p) })));

    track.replaceChildren(...group(false));
    const gw = track.offsetWidth;
    const ww = win.clientWidth;
    if (!gw || !ww || mqReduce.matches) return;

    // Repeat the list until it is wider than the strip, then twice that,
    // and slide by exactly one repeat so the loop has no seam.
    const reps = Math.max(1, Math.ceil(ww / gw));
    for (let k = 1; k < reps * 2; k++) track.append(...group(true));
    track.style.setProperty('--t-shift', `${-reps * gw}px`);
    track.style.setProperty('--t-dur', `${((reps * gw) / 38).toFixed(1)}s`);
    track.style.animation = 'none';
    void track.offsetWidth; // restart the animation with the new values
    track.style.animation = '';
  }

  const fsBtn = $('#fs');

  function syncFullscreen() {
    if (!document.fullscreenEnabled) {
      fsBtn.hidden = true;
      return;
    }
    const on = Boolean(document.fullscreenElement);
    fsBtn.replaceChildren(icon(on ? 'shrink' : 'expand'));
    fsBtn.setAttribute('aria-label', ui(on ? 'fullscreen.exit' : 'fullscreen.enter'));
  }

  function renderStatic() {
    root.lang = lang;
    const desc = $('meta[name="description"]');
    if (desc) desc.content = tr(C.meta.description);

    $$('[data-t]').forEach((el) => {
      const v = tr(get(el.dataset.t));
      if (typeof v === 'string') el.textContent = v;
    });
    $$('[data-t-aria]').forEach((el) => {
      const v = tr(get(el.dataset.tAria));
      if (typeof v === 'string') el.setAttribute('aria-label', v);
    });

    const langBtn = $('#lang');
    langBtn.textContent = ui('lang.short');
    langBtn.setAttribute('aria-label', ui('lang.switch'));
    langBtn.lang = lang === 'el' ? 'en' : 'el';

    syncFullscreen();
    buildMenu();
    buildTicker();
  }

  /* ---------- Photo viewer (phones and tablets) ---------- */

  const lbImg = $('#lb-img');
  const lbState = { images: [], i: 0, title: '' };

  function openLightbox(images, i, title) {
    if (!images.length) return;
    Object.assign(lbState, { images, i, title });
    updateLightbox();
    if (!lb.open) {
      lb.showModal();
      root.classList.add('lb-open');
    }
  }

  function updateLightbox() {
    const { images, i, title } = lbState;
    const n = images.length;
    const label = ui('project.photo', { i: i + 1, n });
    $('#lb-title').textContent = title;
    $('#lb-count').textContent = n > 1 ? `${i + 1} / ${n}` : '';
    $('#lb-status').textContent = n > 1 ? label : '';

    const src = images[i];
    if (lbImg.getAttribute('src') !== src) {
      lbImg.classList.add('is-loading');
      lbImg.onload = lbImg.onerror = () => lbImg.classList.remove('is-loading');
      lbImg.src = src;
    }
    lbImg.alt = `${title}, ${label}`;
    $$('.lb__nav', lb).forEach((b) => { b.hidden = n < 2; });
    if (n > 1) new Image().src = images[(i + 1) % n];
  }

  function stepLightbox(delta) {
    const n = lbState.images.length;
    if (n < 2) return;
    lbState.i = (lbState.i + delta + n) % n;
    updateLightbox();
  }

  function setupLightbox() {
    $('#lb-close').addEventListener('click', () => lb.close());
    $('#lb-prev').addEventListener('click', () => stepLightbox(-1));
    $('#lb-next').addEventListener('click', () => stepLightbox(1));
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    });
    lb.addEventListener('close', () => root.classList.remove('lb-open'));

    // Swipe left / right.
    const stage = $('#lb-stage');
    let startX = null;
    let startY = null;
    stage.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      startX = t.clientX;
      startY = t.clientY;
    }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      startX = startY = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) stepLightbox(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---------- Menu ---------- */

  function openMenu() {
    resetExpand();
    cancelScroll();
    clearTimeout(introTimer);
    markCurrent();
    menu.showModal();
    root.classList.add('menu-open');
  }

  function setupMenu() {
    $('#menu-open').addEventListener('click', openMenu);
    $('#ticker-index').addEventListener('click', openMenu);
    $('#menu-close').addEventListener('click', () => menu.close());
    menu.addEventListener('close', () => root.classList.remove('menu-open'));
  }

  /* ---------- Pages and transitions ---------- */

  function parseHash(hash) {
    const s = decodeURIComponent(String(hash || '').replace(/^#/, ''));
    if (s === '') return { name: 'home' };
    if (s === 'projects') return { name: 'home', toWork: true };
    if (PAGES.includes(s)) return { name: s };
    const index = projects.findIndex((p) => p.slug === s);
    return index >= 0 ? { name: 'project', index } : null;
  }

  const sameView = (a, b) => Boolean(a && b && a.name === b.name && a.index === b.index);

  function renderRoute() {
    resetExpand();
    let nodes;
    let title = tr(C.meta.title);
    if (route.name === 'project') {
      nodes = renderProject(route.index);
      title = `${tr(projects[route.index].title)} — ${fullName()}`;
    } else if (route.name === 'about') {
      nodes = renderAbout();
      title = `${ui('nav.about')} — ${fullName()}`;
    } else if (route.name === 'contact') {
      nodes = renderContact();
      title = `${ui('nav.contact')} — ${fullName()}`;
    } else {
      nodes = renderHome();
    }
    view.replaceChildren(...[nodes].flat(Infinity).filter(Boolean));
    view.dataset.page = route.name;
    document.title = title;
    collectScale();
    updateScale();
    syncDesc();
    markCurrent();
  }

  /** After a page is drawn: start at the top, or at the project you came from. */
  function placeScroll(prev, next) {
    window.scrollTo(0, 0);
    updateScale();
    if (next.name !== 'home') return;

    let target = null;
    if (prev && prev.name === 'project') {
      target = $(`.rows > [data-slug="${CSS.escape(projects[prev.index].slug)}"]`, view);
    }
    if (!target && next.toWork) target = $('.rows > .row', view);
    if (!target) return;

    // Sizes depend on position, so settle in a few steps.
    for (let k = 0; k < 3; k++) {
      const r = target.getBoundingClientRect();
      window.scrollTo(0, Math.max(0, window.scrollY + r.top + r.height / 2 - window.innerHeight / 2));
      updateScale();
    }
  }

  async function navigate(next, { initial = false } = {}) {
    wanted = next;
    if (!initial && sameView(route, next)) {
      route = next;
      if (next.name === 'home' && next.toWork) glideToWork(1400);
      else animateScroll(0, motion(1000));
      return;
    }

    const token = ++navToken;
    const prev = route;
    clearTimeout(introTimer);
    cancelScroll();
    resetExpand();
    if (lb.open) lb.close();

    if (!initial && view.childElementCount && !mqReduce.matches) {
      view.classList.add('is-out');
      await wait(FADE_MS);
      if (token !== navToken) return;
    }

    route = next;
    renderRoute();
    placeScroll(prev, next);
    view.classList.remove('is-out');

    if (!initial) {
      const heading = $('h1', view);
      if (heading) heading.focus({ preventScroll: true });
    } else if (next.name === 'home' && !next.toWork) {
      scheduleIntroGlide();
    }
  }

  /* ---------- Intro glide ---------- */

  let introTimer = 0;

  function glideToWork(ms) {
    const first = $('.rows > .row', view);
    if (!first) return;
    const r = first.getBoundingClientRect();
    animateScroll(Math.max(0, window.scrollY + r.top - window.innerHeight * 0.24), motion(ms));
  }

  /** Like a slow camera move: after a moment, glide down to the first project. */
  function scheduleIntroGlide() {
    clearTimeout(introTimer);
    if (mqReduce.matches) return;
    introTimer = setTimeout(() => {
      if (userActed || !route || route.name !== 'home' || window.scrollY > 4 || menu.open || lb.open) return;
      glideToWork(2600);
    }, 2400);
  }

  /* ---------- Language ---------- */

  function setLang(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    try { localStorage.setItem('lang', lang); } catch (_) { /* ignore */ }

    const url = new URL(location.href);
    if (lang === C.defaultLang) url.searchParams.delete('lang');
    else url.searchParams.set('lang', lang);
    history.replaceState(history.state, '', url);

    renderStatic();
    if (route) {
      const y = window.scrollY;
      renderRoute();
      window.scrollTo(0, y);
      updateScale();
    }
  }

  /* ---------- Events ---------- */

  function onClick(e) {
    if (e.defaultPrevented || e.button !== 0) return;
    const t = e.target;
    if (!(t instanceof Element)) return;

    const nav = t.closest('.card__nav');
    if (nav && view.contains(nav)) {
      stepCard(nav.closest('.card'), Number(nav.dataset.dir));
      return;
    }

    const shot = t.closest('.shot');
    if (shot && view.contains(shot)) {
      onShot(shot);
      return;
    }
    if (t.closest('.desc-toggle')) {
      setDesc(!isDescOpen());
      return;
    }
    if (t.closest('.desc.is-mini .desc__text')) {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setDesc(!isDescOpen());
      return;
    }
    if (t.closest('.intro__go')) {
      glideToWork(1600);
      return;
    }
    if (t.closest('.to-top')) {
      animateScroll(0, motion(1100));
      return;
    }

    const a = t.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    if (a.classList.contains('skip-link')) {
      e.preventDefault();
      const target = $('h1', view) || view;
      target.focus();
      return;
    }

    const hash = a.getAttribute('href');
    const next = parseHash(hash);
    if (!next) return;
    e.preventDefault();
    if (menu.open) menu.close();
    if (hash !== (location.hash || '#')) {
      history.pushState(null, '', hash === '#' ? location.pathname + location.search : hash);
    }
    navigate(next);
  }

  function bindEvents() {
    document.addEventListener('click', onClick);

    // Back / forward buttons and links typed into the address bar.
    // Browsers fire popstate, hashchange or both, so ignore the repeat.
    const onHistory = () => {
      const next = parseHash(location.hash) || { name: 'home' };
      if (sameView(wanted, next) && Boolean(wanted.toWork) === Boolean(next.toWork)) return;
      navigate(next);
    };
    window.addEventListener('popstate', onHistory);
    window.addEventListener('hashchange', onHistory);

    // Any wheel, touch or key from the visitor stops an automatic glide.
    window.addEventListener('wheel', onUserInput, { passive: false });
    window.addEventListener('touchmove', onUserInput, { passive: false });
    window.addEventListener('touchstart', onUserInput, { passive: true });
    window.addEventListener('keydown', onUserInput);
    window.addEventListener('pointerdown', onUserInput);

    // Swipe a project photo on the home page to change it.
    let sx = null;
    let sy = null;
    view.addEventListener('click', (e) => {
      if (performance.now() - lastSwipe < 500 && e.target instanceof Element && e.target.closest('.card')) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    view.addEventListener('touchstart', (e) => {
      sx = e.target instanceof Element && e.target.closest('.card__img') ? e.changedTouches[0].clientX : null;
      sy = e.changedTouches[0].clientY;
    }, { passive: true });
    view.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      const card = e.target instanceof Element ? e.target.closest('.card') : null;
      sx = null;
      if (card && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        stepCard(card, dx < 0 ? 1 : -1);
        lastSwipe = performance.now(); // a swipe must not count as a tap on the link
      }
    }, { passive: true });

    const earth = $('#earth-map');
    window.addEventListener('scroll', () => {
      if (earth && !mqReduce.matches) earth.style.setProperty('--sy', `${(-window.scrollY * 0.06).toFixed(1)}px`);
      queueScale();
      // An enlarged photo that has been scrolled away goes back to its size.
      if (EXP.piece && !EXP.busy) {
        const r = EXP.piece.getBoundingClientRect();
        const c = r.top + r.height / 2;
        if (c < 0 || c > window.innerHeight) collapse({ restore: false });
      }
    }, { passive: true });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      if (EXP.piece) collapse({ instant: true });
      queueScale();
      syncDesc();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildTicker, 200);
    });

    mqWide.addEventListener('change', () => {
      syncDesc();
      buildTicker();
    });

    // Enlarged photo: leaving it with the mouse puts it back.
    view.addEventListener('pointermove', (e) => {
      if (EXP.piece && !EXP.busy && EXP.piece.contains(e.target)) EXP.armed = true;
    });
    view.addEventListener('pointerout', (e) => {
      const rel = e.relatedTarget;
      if (EXP.piece && !EXP.busy && EXP.armed && EXP.piece.contains(e.target) && !(rel && EXP.piece.contains(rel))) {
        collapse({ restore: true });
      }
      // The project text closes when the mouse leaves its row.
      const row = e.target instanceof Element ? e.target.closest('.row--desc') : null;
      if (row && isDescOpen() && !(rel && row.contains(rel))) setDesc(false);
    });
    view.addEventListener('focusout', (e) => {
      if (EXP.piece && !EXP.busy && e.target === EXP.piece && !(e.relatedTarget && EXP.piece.contains(e.relatedTarget))) {
        collapse({ restore: true });
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (EXP.piece) collapse({ restore: true });
      else if (isDescOpen()) setDesc(false);
    });

    $('#lang').addEventListener('click', () => setLang(lang === 'el' ? 'en' : 'el'));

    fsBtn.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else root.requestFullscreen().catch(() => { /* not allowed here */ });
    });
    document.addEventListener('fullscreenchange', syncFullscreen);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        buildTicker();
        syncDesc();
        queueScale();
      });
    }
  }

  /* ---------- Init ---------- */

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  root.classList.add('is-first');
  buildEarth();
  renderStatic();
  setupMenu();
  setupLightbox();
  bindEvents();
  navigate(parseHash(location.hash) || { name: 'home' }, { initial: true });
  setTimeout(() => root.classList.remove('is-first'), 3400);
})();
