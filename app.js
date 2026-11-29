/* TSD project page: synced players, before/after comparison slider, animations. No dependencies. */
(() => {
  'use strict';
  const D = window.TSD_DATA;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (q, r = document) => r.querySelector(q);
  const el = (tag, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;
      else n.setAttribute(k, v);
    }
    for (const c of [].concat(kids)) if (c) n.append(c);
    return n;
  };
  const stripTags = (h) => h.replace(/<[^>]+>/g, '');
  const FILE = { 'DMD': 'vanilla', 'AVD': 'avd', 'TSD-B': 'b', 'TSD-D': 'd' };
  const src = (scene, method, iter) => `assets/videos/${scene}/${FILE[method]}_${iter}.mp4`;
  const poster = (scene, method, iter) => `assets/posters/${scene}/${FILE[method]}_${iter}.jpg`;

  // Fires once the node's top passes a line part-way up the viewport, however tall the node is.
  const onceVisible = (node, fn, depth = 0.35) => {
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect(); fn(); } },
      { threshold: 0, rootMargin: `0px 0px -${Math.round(depth * 50)}% 0px` });
    io.observe(node);
  };
  const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  /* ---------- masthead: signal lines that start flat (collapsed) and come alive ----------
     Each line is a temporal mean (a straight blue line) plus a deviation (an orange wave).
     On load the deviations grow from zero; the pointer adds a local swell. */
  (function waves() {
    const cv = $('#waves');
    if (!cv) return;
    const ctx = cv.getContext('2d'), host = cv.parentElement;
    const N = 16;
    const L = Array.from({ length: N }, (_, i) => ({ y: (i + 0.5) / N, k: 1.1 + ((i * 37) % 7) / 5, w: 0.35 + ((i * 53) % 11) / 18, ph: i * 1.7, a: 0.55 + ((i * 29) % 9) / 16 }));
    const C0 = [42, 120, 184], C1 = [232, 131, 12];
    let W = 0, H = 0, raf = 0, on = true, t0 = performance.now(), mx = -1e4, my = -1e4, sx = -1e4, sy = -1e4;
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = host.clientWidth; H = host.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const frame = (now) => {
      const t = reduceMotion ? 6 : (now - t0) / 1000;
      const grow = ease((t - 0.5) / 2.2);
      sx += (mx - sx) * 0.08; sy += (my - sy) * 0.08;
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1.25;
      for (const l of L) {
        const y0 = H * (0.06 + 0.88 * l.y);
        const c = C0.map((v, j) => Math.round(v + (C1[j] - v) * grow));
        ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.2 + 0.08 * grow})`;
        ctx.beginPath();
        for (let x = 0; x <= W + 8; x += 8) {
          const u = x / W;
          const env = 0.25 + 0.75 * Math.min(1, Math.abs(u - 0.5) * 2.4);
          const d2 = (x - sx) ** 2 + (y0 - sy) ** 2;
          const swell = 1 + 1.6 * Math.exp(-d2 / (2 * 110 * 110));
          const wave = 0.72 * Math.sin(u * 6.283 * l.k + t * l.w * 2 + l.ph) + 0.28 * Math.sin(u * 6.283 * l.k * 2.3 - t * l.w * 1.4 + l.ph * 0.5);
          const y = y0 + grow * l.a * 13 * env * swell * wave;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      if (!reduceMotion && on && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
    size();
    addEventListener('resize', () => { size(); if (reduceMotion) start(); });
    host.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    host.addEventListener('pointerleave', () => { mx = my = -1e4; });
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) start(); }).observe(host);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && on) start(); });
    start();
  })();

  /* ---------- nav: reading progress, current section and the sliding pill ---------- */
  (function nav() {
    const bar = $('#progress'), wrap = $('.nav-wrap'), pill = $('.nav-pill');
    const links = [...document.querySelectorAll('.nav-links a')];
    const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
    let active = null, hover = null, lock = 0, pending = false;
    const place = () => {
      const a = hover || active;
      pill.style.opacity = a ? 1 : 0;
      if (!a) return;
      const r = a.getBoundingClientRect(), w = wrap.getBoundingClientRect();
      pill.style.width = `${r.width}px`;
      pill.style.transform = `translateX(${r.left - w.left}px)`;
    };
    const setActive = (a) => {
      if (a === active) return;
      active = a;
      for (const l of links) {
        l.classList.toggle('active', l === a);
        if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      }
      place();
    };
    const upd = () => {
      pending = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      if (performance.now() < lock) return; // a click already chose the section; ignore the ones scrolled past
      let cur = null;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= innerHeight * 0.18) cur = links[i]; });
      if (max > 0 && scrollY >= max - 2) cur = links[links.length - 1];
      setActive(cur);
    };
    const queue = () => { if (!pending) { pending = true; requestAnimationFrame(upd); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('scrollend', () => { lock = 0; queue(); });
    addEventListener('resize', queue);
    for (const a of links) {
      if (matchMedia('(hover: hover)').matches) {
        a.addEventListener('pointerenter', () => { hover = a; place(); });
        a.addEventListener('pointerleave', () => { hover = null; place(); });
      }
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { hover = a; place(); } });
      a.addEventListener('blur', () => { hover = null; place(); });
      a.addEventListener('click', () => { lock = performance.now() + 1500; setActive(a); setTimeout(queue, 1550); });
    }
    // label widths change when the web font arrives and, on phones, when a label opens
    const ro = new ResizeObserver(place);
    for (const a of links) ro.observe(a);
    upd();
  })();

  /* ---------- synced video groups ----------
     The first <video> in the container leads. Followers are nudged with playbackRate for small drift
     and only hard-seeked for large drift, never while a seek is still pending. */
  const ICON_PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z"/></svg>';

  function makeGroup(container, transport, name) {
    const g = { playing: !reduceMotion, visible: false, raf: 0, gen: 0 };
    const btn = el('button', { type: 'button' });
    const range = el('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': `Scrub ${name}` });
    const time = el('span', { class: 't', text: '0.0 s', 'aria-hidden': 'true' });
    if (transport) transport.append(btn, range, time);
    const vids = () => [...container.querySelectorAll('video')];
    const lead = () => vids()[0];
    const setBtn = () => {
      btn.innerHTML = g.playing ? ICON_PAUSE : ICON_PLAY;
      btn.setAttribute('aria-label', `${g.playing ? 'Pause' : 'Play'} ${name}`);
    };
    const tick = () => {
      const L = lead();
      if (L && L.duration) {
        range.value = Math.round((L.currentTime / L.duration) * 1000);
        time.textContent = L.currentTime.toFixed(1) + ' s';
        if (g.playing) {
          const T = L.duration;
          for (const v of vids()) {
            if (v === L || v.seeking || v.readyState < 3) continue;
            let d = v.currentTime - L.currentTime;
            if (d > T / 2) d -= T;          // loop wrap-around
            if (d < -T / 2) d += T;
            if (Math.abs(d) > 0.3) { v.currentTime = L.currentTime; v.playbackRate = 1; }
            else v.playbackRate = Math.abs(d) > 0.04 ? (d > 0 ? 0.92 : 1.08) : 1;
          }
        }
      }
      if (g.playing && g.visible) g.raf = requestAnimationFrame(tick);
    };
    g.apply = () => {
      cancelAnimationFrame(g.raf);
      const gen = ++g.gen;
      const run = g.playing && g.visible;
      if (run) {
        for (const v of vids()) v.preload = 'auto';
        Promise.all(vids().map((v) => v.play())).catch((e) => {
          // a newer apply() owns the videos now, or play() was only interrupted (new src, removed, paused)
          if (gen !== g.gen || (e && e.name === 'AbortError')) return;
          // autoplay refused (data saver, low power): show a play button instead of a dead pause button
          g.playing = false;
          for (const v of vids()) v.pause();
          setBtn();
        });
        g.raf = requestAnimationFrame(tick);
      } else {
        for (const v of vids()) { v.pause(); v.playbackRate = 1; }
        tick();
      }
      setBtn();
    };
    g.restart = () => {
      for (const v of vids()) { v.currentTime = 0; v.playbackRate = 1; }
      range.value = 0;
      time.textContent = '0.0 s';
      g.apply();
    };
    btn.addEventListener('click', () => { g.playing = !g.playing; g.apply(); });
    range.addEventListener('input', () => {
      const L = lead();
      if (!L || !L.duration) return;
      g.playing = false;
      setBtn();
      const t = (range.value / 1000) * L.duration;
      for (const v of vids()) { v.pause(); v.currentTime = t; }
      time.textContent = t.toFixed(1) + ' s';
    });
    new IntersectionObserver(([e]) => { g.visible = e.isIntersecting; g.apply(); }, { threshold: 0.2 }).observe(container);
    setBtn();
    return g;
  }

  function player({ scene, method, iter, cap, fail, ours }) {
    const v = el('video', { muted: '', loop: '', playsinline: '', preload: 'metadata', poster: poster(scene, method, iter), src: src(scene, method, iter), 'aria-label': `${method} at ${iter.toUpperCase()} iterations${cap ? ': ' + cap : ''}` });
    v.muted = true;
    const lbl = el('div', { class: 'lbl' }, [el('span', { class: 'name', text: method + (ours ? ' (ours)' : '') }), el('span', { class: 'it', text: `${iter.toUpperCase()} iters` })]);
    if (fail) lbl.append(el('span', { class: 'tag fail', text: 'collapsed' }));
    const fig = el('figure', { class: 'player' + (ours ? ' ours' : '') + (fail ? ' fail' : '') }, [lbl, el('div', { class: 'media' }, v)]);
    if (cap) fig.append(el('figcaption', { class: 'note', text: cap }));
    return fig;
  }

  /* ---------- lightbox: a clip grows out of its tile (FLIP), arrows step through its set ---------- */
  const lightbox = (() => {
    const box = $('#lb'), fig = box.querySelector('.lb-fig'), v = box.querySelector('video'), tag = box.querySelector('.lb-tag'), pr = box.querySelector('.lb-prompt');
    let items = [], idx = 0, from = null, lastFocus = null;
    const show = (i) => {
      idx = (i + items.length) % items.length;
      const it = items[idx];
      v.poster = poster(it.scene, it.method, '3k');
      v.src = src(it.scene, it.method, '3k');
      v.muted = true;
      v.play().catch(() => {});
      tag.textContent = it.method;
      pr.textContent = it.prompt;
      from = it.tile || null;
      if (it.onShow) { it.onShow(); lastFocus = it.tile; } // closing returns to the clip on show
    };
    const flip = (a, b, out) => {
      if (reduceMotion || !a) return Promise.resolve();
      const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
      const t = `translate(${r1.left - r2.left}px, ${r1.top - r2.top}px) scale(${r1.width / r2.width}, ${r1.height / r2.height})`;
      return b.animate(out ? [{ transform: 'none' }, { transform: t }] : [{ transform: t }, { transform: 'none' }],
        { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.catch(() => {});
    };
    const open = (list, i, t0) => {
      items = list; lastFocus = document.activeElement;
      box.hidden = false;
      document.documentElement.classList.add('lb-open');
      show(i);
      if (t0) v.currentTime = t0;
      requestAnimationFrame(() => box.classList.add('on'));
      flip(from, v.parentElement, false);
      box.querySelector('.lb-close').focus({ preventScroll: true });
    };
    const close = async () => {
      if (box.hidden) return;
      box.classList.remove('on');
      await flip(from && from.isConnected ? from : null, v.parentElement, true);
      box.hidden = true;
      v.pause(); v.removeAttribute('src'); v.load();
      document.documentElement.classList.remove('lb-open');
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-bg').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
    box.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
    addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'Tab') { // keep focus inside the dialog
        const f = [...box.querySelectorAll('button')], i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    return { open };
  })();
  // any tile with a video can open the lightbox
  const openable = (fig, list, i) => {
    fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', `Enlarge: ${list[i].prompt}`);
    const go = () => { const tv = fig.querySelector('video'); lightbox.open(list, i, tv ? tv.currentTime : 0); };
    fig.addEventListener('click', go);
    fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  };

  // Column span on a 6-column grid: a 4x2 feature with two tiles beside it, then rows of three;
  // a short last row stretches, and three tiles or fewer simply share one row.
  const bentoSpan = (i, n) => {
    if (n <= 3) return 6 / n;
    if (i === 0) return 4;
    const last = (n - 3) % 3;
    return i >= 3 && last && i >= n - last ? 6 / last : 2;
  };

  /* ---------- teaser wall: independent loops, played only while on screen ---------- */
  (function teaser() {
    const host = $('#teaser');
    for (const t0 of D.teaser) {
      const t = t0, n = host.children.length;
      const v = el('video', { muted: '', loop: '', playsinline: '', preload: 'metadata', poster: poster(t.scene, t.method, '3k'), src: src(t.scene, t.method, '3k'), 'aria-label': `${t.method}: ${t.prompt}` });
      v.muted = true;
      host.append(el('figure', { class: n === 0 ? 'feature' : '', tabindex: '0', style: `--i:${n};--span:${bentoSpan(n, D.teaser.length)}` }, [v, el('span', { class: 'p' }, el('span', { class: 'txt', text: t.prompt }))]));
    }
    const vids = [...host.querySelectorAll('video')];
    new IntersectionObserver(([e]) => {
      for (const v of vids) {
        if (e.isIntersecting && !reduceMotion) { v.preload = 'auto'; v.play().catch(() => {}); }
        else v.pause();
      }
    }, { threshold: 0.1 }).observe(host);
    const tlist = D.teaser.map((t0, i) => ({ scene: t0.scene, method: t0.method, prompt: t0.prompt, tile: host.children[i] }));
    tlist.forEach((t, i) => openable(t.tile, tlist, i));
  })();

  /* ---------- gallery: one row of loops; the tile being pointed at or focused opens ---------- */
  (function gallery() {
    const host = $('#gallery-grid');
    if (!host || !D.gallery?.length) return;
    const list = D.gallery.map((g) => ({ ...g }));
    list.forEach((g, i) => {
      const v = el('video', { muted: '', loop: '', playsinline: '', preload: 'metadata', poster: poster(g.scene, g.method, '3k'), src: src(g.scene, g.method, '3k'), 'aria-hidden': 'true', tabindex: '-1' });
      v.muted = true;
      g.tile = el('figure', { class: 'g-tile', tabindex: '0' },
        [v, el('span', { class: 'p' }, el('span', { class: 'txt', text: g.prompt })), el('span', { class: 'zoom', 'aria-hidden': 'true' })]);
      host.append(g.tile);
      openable(g.tile, list, i);
    });
    const tiles = [...host.children];
    const open = (t) => { for (const x of tiles) x.classList.toggle('on', x === t); };
    // a touch on a closed tile only opens it; the next one enlarges it (phones show every tile whole)
    const strips = matchMedia('(min-width: 761px)');
    let opening = false;
    list.forEach((g) => {
      g.onShow = () => open(g.tile);
      g.tile.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(g.tile); });
      g.tile.addEventListener('pointerdown', (e) => { opening = e.pointerType !== 'mouse' && strips.matches && !g.tile.classList.contains('on'); });
      g.tile.addEventListener('focus', () => open(g.tile));
    });
    host.addEventListener('click', (e) => { if (opening) { opening = false; e.stopPropagation(); open(e.target.closest('.g-tile')); } }, true);
    open(tiles[0]);
    const vids = [...host.querySelectorAll('video')];
    new IntersectionObserver(([e]) => {
      for (const v of vids) {
        if (e.isIntersecting && !reduceMotion) { v.preload = 'auto'; v.play().catch(() => {}); }
        else v.pause();
      }
    }, { threshold: 0.05 }).observe(host);
  })();

  /* ---------- hero equation ---------- */
  (function hero() {
    const vid = $('#eq-video'), mean = $('#eq-mean'), dev = $('#eq-dev'), chips = $('#eq-chips');
    const row = $('#eq-row');
    const g = makeGroup(row, $('[data-transport="eq"]'), 'the decomposition');
    // The mean and the deviations start stacked on the video and slide out to their places.
    const cells = [...row.querySelectorAll('.eq-cell')];
    const place = () => {
      for (const c of cells.slice(1)) {
        c.style.setProperty('--dx', `${cells[0].offsetLeft - c.offsetLeft}px`);
        c.style.setProperty('--dy', `${cells[0].offsetTop - c.offsetTop}px`);
      }
    };
    if (!reduceMotion) {
      row.classList.add('pre');
      place();
      addEventListener('resize', () => { if (row.classList.contains('pre')) place(); });
      onceVisible(cells[0], () => setTimeout(() => row.classList.remove('pre'), 350), 0.6);
    }
    let first = true;
    const load = (h) => {
      if (!first && !reduceMotion) {
        row.classList.add('swap');
        setTimeout(() => { apply(h); row.classList.remove('swap'); }, 220);
      } else apply(h);
      first = false;
    };
    const apply = (h) => {
      document.dispatchEvent(new CustomEvent('tsd:clip', { detail: h.key }));
      vid.src = h.video;
      dev.src = `assets/decomp/${h.key}_dev.mp4`;
      mean.src = `assets/decomp/${h.key}_mean.jpg`;
      vid.poster = h.poster;
      vid.setAttribute('aria-label', `TSD clip: ${h.prompt}`);
      $('#eq-src').textContent = `${h.method} iterations: “${h.prompt}”`;
      $('#eq-src').title = h.prompt;
      for (const c of chips.children) c.setAttribute('aria-pressed', c.dataset.key === h.key);
      g.restart();
    };
    D.hero.forEach((h, i) => {
      const c = el('button', { type: 'button', class: 'chip', 'data-key': h.key, 'aria-pressed': i === 0, title: h.prompt, text: h.label });
      c.addEventListener('click', () => load(h));
      chips.append(c);
    });
    if (D.hero.length < 2) chips.hidden = true;
    load(D.hero[0]);
  })();

  /* ---------- DMD 1K vs 3K ---------- */
  (function dmdPair() {
    const pair = $('#dmd-pair'), chips = $('#dmd-chips');
    const g = makeGroup(pair, $('[data-transport="dmd-pair"]'), 'DMD 1K and 3K clips');
    const load = (p) => {
      pair.replaceChildren(
        player({ scene: p.scene, method: 'DMD', iter: '1k', cap: p.cap1k }),
        el('div', { class: 'train-arrow', 'aria-hidden': 'true', html: '<span class="chev"><i></i><i></i><i></i></span><span class="txt">2K more<br>iterations</span>' }),
        player({ scene: p.scene, method: 'DMD', iter: '3k', cap: p.cap3k, fail: true }),
      );
      $('#dmd-prompt').textContent = `Prompt: “${p.prompt}”`;
      for (const c of chips.children) c.setAttribute('aria-pressed', c.dataset.scene === p.scene);
      g.restart();
    };
    D.dmdPairs.forEach((p, i) => {
      const c = el('button', { type: 'button', class: 'chip', 'data-scene': p.scene, 'aria-pressed': i === 0, text: p.label });
      c.addEventListener('click', () => load(p));
      chips.append(c);
    });
    load(D.dmdPairs[0]);
  })();

  /* ---------- collapse types ---------- */
  (function types() {
    const host = $('#types');
    D.types.forEach((t, i) => {
      const name = stripTags(t.title);
      const duo = el('div', { class: 'duo' }, [
        player({ scene: t.scene, method: t.badMethod, iter: '3k', cap: t.badCap, fail: true }),
        player({ scene: t.scene, method: t.goodMethod, iter: '3k', cap: t.goodCap, ours: true }),
      ]);
      const tr = el('div', { class: 'transport' });
      host.append(el('article', { class: 'type' }, [
        el('div', { class: 'type-head' }, [el('span', { class: 'idx', text: `(${'abc'[i]})` }), el('h4', { text: name })]),
        el('p', { class: 'desc', text: t.desc }),
        duo, tr,
        el('p', { class: 'prompt', text: `Prompt: “${t.prompt}”` }),
      ]));
      makeGroup(duo, tr, `${name} example`);
    });
  })();

  /* ---------- comparisons: before/after video slider ----------
     Left = a baseline, right = a TSD variant, same prompt, played in sync.
     Drag anywhere on the frame (or use the arrow keys on the handle) to move the divider. */
  (function explorer() {
    const list = $('#scene-list'), ba = $('#ba'), before = $('#ba-before'), after = $('#ba-after');
    const handle = $('#ba-handle'), iterSeg = $('#iter-seg'), leftSeg = $('#left-seg'), rightSeg = $('#right-seg');
    const g = makeGroup(ba, $('[data-transport="ba"]'), 'comparison clips');
    let cur = D.scenes[0], want = '3k', left = 'DMD', right = 'TSD-D', pos = 50, touched = false;

    const setPos = (p) => {
      pos = Math.max(0, Math.min(100, p));
      ba.style.setProperty('--pos', pos + '%');
      handle.setAttribute('aria-valuenow', Math.round(pos));
      handle.setAttribute('aria-valuetext', `${Math.round(pos)}% ${left}, ${Math.round(100 - pos)}% ${right}`);
    };
    const vid = (m, iter) => {
      const v = el('video', { muted: '', loop: '', playsinline: '', preload: 'metadata', poster: poster(cur.id, m, iter), src: src(cur.id, m, iter), 'aria-label': `${m} at ${iter.toUpperCase()} iterations` });
      v.muted = true;
      return v;
    };
    const press = (seg, key, val) => { for (const b of seg.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset[key] === val); };

    // scenes may restrict the methods on each side (e.g. DMD vs TSD only); the seg buttons follow
    const fill = (seg, opts, val) => {
      if (seg.dataset.opts !== opts.join()) {
        seg.dataset.opts = opts.join();
        seg.replaceChildren(...opts.map((m) => el('button', { type: 'button', 'data-m': m, text: m })));
      }
      return opts.includes(val) ? val : opts[0];
    };
    let wantL = 'DMD', wantR = 'TSD-D';
    const render = () => {
      left = fill(leftSeg, cur.left || ['DMD', 'AVD'], wantL);
      right = fill(rightSeg, cur.right || ['TSD-D', 'TSD-B'], wantR);
      const has1k = cur.iters.includes('1k');
      const iter = has1k ? want : '3k';
      for (const b of iterSeg.querySelectorAll('button')) {
        b.disabled = b.dataset.iter === '1k' && !has1k;
        b.title = b.disabled ? 'Only 3K clips for this scene' : '';
      }
      press(iterSeg, 'iter', iter); press(leftSeg, 'm', left); press(rightSeg, 'm', right);
      $('#stage-prompt').textContent = `“${cur.prompt}”`;
      const it = iter.toUpperCase();
      // the right (ours) clip comes first in the DOM, so it leads the sync group
      after.replaceChildren(vid(right, iter), el('span', { class: 'ba-lbl r', html: `<b>${right}</b> ${it} <span class="o">ours</span>` }));
      before.replaceChildren(vid(left, iter), el('span', { class: 'ba-lbl l', html: `<b>${left}</b> ${it}` }));
      const caps = cur.clips[iter] || {};
      $('#cap-l').innerHTML = `<b>${left}</b> ${caps[left] || ''}`;
      $('#cap-r').innerHTML = `<b>${right}</b> ${caps[right] || ''}`;
      $('#stage-headline').textContent = cur.headline || '';
      for (const b of list.querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.id === cur.id);
      if (!reduceMotion) { ba.classList.remove('enter'); void ba.offsetWidth; ba.classList.add('enter'); }
      g.restart();
    };

    for (const sc of D.scenes) {
      const b = el('button', { type: 'button', 'data-id': sc.id }, [
        el('img', { src: poster(sc.id, (sc.right || ['TSD-D'])[0], '3k'), alt: '', loading: 'lazy' }),
        el('span', { class: 'nm', text: sc.title }),
      ]);
      b.addEventListener('click', () => { cur = sc; render(); });
      list.append(el('li', {}, b));
    }
    const segClick = (seg, fn) => seg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b && !b.disabled) { fn(b); render(); }
    });
    segClick(iterSeg, (b) => { want = b.dataset.iter; });
    segClick(leftSeg, (b) => { wantL = b.dataset.m; });
    segClick(rightSeg, (b) => { wantR = b.dataset.m; });

    // dragging
    let dragging = false;
    const fromEvent = (e) => { const r = ba.getBoundingClientRect(); setPos(((e.clientX - r.left) / r.width) * 100); };
    ba.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = touched = true;
      ba.setPointerCapture(e.pointerId);
      ba.classList.add('drag');
      fromEvent(e);
    });
    ba.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
    const stop = () => { dragging = false; ba.classList.remove('drag'); };
    ba.addEventListener('pointerup', stop);
    ba.addEventListener('pointercancel', stop);
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 2;
      const k = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step }[e.key];
      if (k !== undefined) { touched = true; setPos(pos + k); e.preventDefault(); }
      else if (e.key === 'Home') { touched = true; setPos(0); e.preventDefault(); }
      else if (e.key === 'End') { touched = true; setPos(100); e.preventDefault(); }
    });

    // one-time hint that the divider moves: sweep right, left, back to the middle
    if (!reduceMotion) onceVisible(ba, () => setTimeout(() => {
      if (touched) return;
      const keys = [[0, 50], [0.3, 72], [0.7, 28], [1, 50]], T = 1800, t0 = performance.now();
      const step = (now) => {
        if (touched) return;
        const u = Math.min(1, (now - t0) / T);
        let k = 0; while (k < keys.length - 2 && u > keys[k + 1][0]) k++;
        const [ua, pa] = keys[k], [ub, pb] = keys[k + 1];
        setPos(pa + (pb - pa) * ease((u - ua) / (ub - ua)));
        if (u < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, 500), 0.5);

    setPos(50);
    render();
  })();

  /* ---------- title: one ripple runs through the letters on load (and again on hover) ---------- */
  (function title() {
    const t = $('#title');
    if (!t || reduceMotion) return;
    const orig = t.innerHTML;
    let n = 0, busy = false;
    const split = (node) => {
      for (const c of [...node.childNodes]) {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(' '); return; }
            const ws = el('span', { class: 'w', 'aria-hidden': 'true' });
            for (const ch of w) ws.append(el('span', { class: 'ch', style: `--i:${n++}`, text: ch }));
            frag.append(ws);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') split(c);
      }
    };
    // letters are split into spans only while a ripple runs; afterwards the plain text comes back
    // (find-in-page, selection and kerning work on the plain heading)
    const play = (cls) => { busy = true; n = 0; split(t); t.classList.add(cls); };
    t.addEventListener('animationend', (e) => {
      if (e.target.classList.contains('ch') && +e.target.style.getPropertyValue('--i') === n - 1) {
        t.classList.remove('ripple', 'again');
        t.innerHTML = orig;
        busy = false;
      }
    });
    t.addEventListener('pointerenter', () => { if (!busy) play('again'); });
    play('ripple');
  })();

  /* ---------- teaser: tiles tilt toward the pointer, with a soft glare ---------- */
  (function tilt() {
    if (reduceMotion || !matchMedia('(hover: hover)').matches) return;
    for (const f of document.querySelectorAll('#teaser figure')) {
      f.addEventListener('pointermove', (e) => {
        // layout box, not the tilted bounding box, so the same pointer position always gives the same angle
        const p = f.offsetParent, pr = p.getBoundingClientRect();
        const r = { left: pr.left + p.clientLeft + f.offsetLeft, top: pr.top + p.clientTop + f.offsetTop, width: f.offsetWidth, height: f.offsetHeight };
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        f.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
        f.style.setProperty('--ry', `${(x - 0.5) * 12}deg`);
        f.style.setProperty('--gx', `${x * 100}%`);
        f.style.setProperty('--gy', `${y * 100}%`);
        f.classList.add('tilt');
      });
      f.addEventListener('pointerleave', () => { f.classList.remove('tilt'); f.style.setProperty('--rx', '0deg'); f.style.setProperty('--ry', '0deg'); });
    }
  })();

  /* ---------- method: a video as a 3D stack of frames that merges into its temporal mean ----------
     Card k is drawn with opacity 1/(k+1) once merged, so the composite is exactly the average of the shown frames. */
  (function stack() {
    const scene = $('#stack'), box = $('#stack-cards'), sticky = scene && scene.querySelector('.stack-sticky');
    if (!scene) return;
    const N = 9, caps = [...scene.querySelectorAll('.stack-cap p')];
    const cards = Array.from({ length: N }, (_, i) => {
      // the front card (last in the DOM) is the first frame, so time runs into the depth of the stack
      const f = N - 1 - i;
      const c = el('div', { class: 'card' }, [el('img', { alt: '', loading: 'lazy', decoding: 'async' }), el('span', { class: 't', text: `t = ${((f * 10) / 16).toFixed(1)} s` })]);
      box.append(c);
      return c;
    });
    const load = (key) => cards.forEach((c, i) => { c.firstChild.src = `assets/stack/${key}_${N - 1 - i}.jpg`; });
    load(D.hero[0].key);
    document.addEventListener('tsd:clip', (e) => load(e.detail));
    const sm = (lo, hi, x) => { const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
    let last = -1;
    const draw = (p, force) => {
      if (!force && Math.abs(p - last) < 0.0005) return;
      last = p;
      // the yaw and the closing of the fan happen together, so there is no front-facing yet spread-out stage
      const turn = sm(0.2, 0.72, p), open = 1 - turn, mix = sm(0.62, 0.92, p);
      const k = Math.min(1, box.clientWidth / 520); // smaller fan on narrow screens
      // push the whole fan back by the front card's depth so it never grows past the stage
      box.style.transform = `translateZ(${-288 * open * k}px) rotateX(${(1 - turn) * 8}deg) rotateY(${(1 - turn) * -40}deg)`;
      cards.forEach((c, i) => {
        const d = i - (N - 1) / 2;
        c.style.transform = `translate3d(${d * 30 * open * (1 - turn) * k}px, ${-d * 4 * open * k}px, ${d * 72 * open * k}px)`;
        c.style.opacity = (1 + (1 / (i + 1) - 1) * mix).toFixed(4);
        c.style.boxShadow = `0 18px 40px -18px rgba(0,0,0,${(0.55 * open).toFixed(3)})`;
      });
      box.classList.toggle('merged', mix > 0.5);
      const step = p < 0.36 ? 0 : mix < 0.5 ? 1 : 2;
      caps.forEach((c, n) => c.classList.toggle('on', n === step));
    };
    if (reduceMotion) { scene.classList.add('static'); draw(0.15, true); return; }
    const pinned = matchMedia('(min-width: 900px)');
    const replay = scene.querySelector('.stack-replay');
    let raf = 0, playing = false, inView = false, played = false;
    const fromScroll = () => {
      raf = 0;
      if (!pinned.matches) return;
      const r = scene.getBoundingClientRect(), top = parseFloat(getComputedStyle(sticky).top) || 0, span = r.height - sticky.offsetHeight;
      draw(span > 0 ? Math.min(1, Math.max(0, (top - r.top) / span)) : 1);
    };
    const onScroll = () => { if (pinned.matches && !raf) raf = requestAnimationFrame(fromScroll); };
    const play = () => {
      if (playing) return;
      playing = true;
      // rewind smoothly from wherever the stack is, then play forward
      const from = Math.max(0, last), back = from > 0.01 ? 700 * from : 0, t0 = performance.now();
      const step = (now) => {
        if (pinned.matches) { playing = false; return; } // wide layout: scroll drives the stack
        const dt = now - t0;
        if (dt < back) draw(from * (1 - ease(dt / back)));
        else draw(Math.min(1, (dt - back) / 4200));
        if (dt < back + 4200) requestAnimationFrame(step); else playing = false;
      };
      requestAnimationFrame(step);
    };
    const tryPlay = () => { if (inView && !pinned.matches && !played) { played = true; play(); } };
    const mode = () => {
      scene.classList.toggle('pinned', pinned.matches);
      last = -1;
      if (pinned.matches) fromScroll(); else { draw(0); tryPlay(); }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    pinned.addEventListener('change', mode);
    mode();
    // narrow screens: no pinning; play through once on view, replay on demand
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; tryPlay(); }, { rootMargin: '0px 0px -25% 0px' }).observe(scene);
    scene.addEventListener('click', (e) => { if (!pinned.matches && !e.target.closest('.stack-replay')) play(); });
    replay.addEventListener('click', () => { if (!pinned.matches) play(); });
  })();

  /* ---------- diagram <-> loss cards: point at one, the other lights up ---------- */
  (function link() {
    const fig = $('#diagram'), termsBox = document.querySelector('.terms');
    if (!fig || !termsBox) return;
    const terms = [...termsBox.querySelectorAll('[data-term]')], gs = [...fig.querySelectorAll('.tg')];
    const hi = (k) => {
      fig.classList.toggle('linking', !!k); termsBox.classList.toggle('linking', !!k);
      for (const g of gs) g.classList.toggle('hot', g.dataset.term === k);
      for (const t of terms) t.classList.toggle('hot', t.dataset.term === k);
    };
    for (const n of [...terms, ...gs]) {
      n.addEventListener('pointerenter', () => hi(n.dataset.term));
      n.addEventListener('pointerleave', () => hi(null));
    }
    for (const t of terms) {
      t.tabIndex = 0;
      t.addEventListener('focus', () => hi(t.dataset.term));
      t.addEventListener('blur', () => hi(null));
    }
  })();

  /* ---------- method diagram: sweep in, then let the signals flow ---------- */
  (function diagram() {
    const fig = $('#diagram'), svg = fig && fig.querySelector('svg');
    if (!svg) return;
    const fr = fig.querySelector('.diagram-frame');
    const atEnd = () => fr.classList.toggle('end', fr.scrollLeft + fr.clientWidth >= fr.scrollWidth - 4);
    fr.addEventListener('scroll', atEnd, { passive: true });
    addEventListener('resize', atEnd);
    atEnd();
    if (reduceMotion) { svg.pauseAnimations(); fig.classList.add('in', 'still'); return; }
    svg.pauseAnimations();
    fig.classList.add('arm');
    addEventListener('beforeprint', () => fig.classList.add('in'));
    onceVisible(fig, () => fig.classList.add('in'), 0.3);
    new IntersectionObserver(([e]) => { e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations(); }).observe(fig);
  })();

  /* ---------- bibtex ---------- */
  $('#copy-bib').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText($('#bib').textContent); e.target.textContent = 'Copied'; }
    catch { e.target.textContent = 'Select and copy'; }
    setTimeout(() => { e.target.textContent = 'Copy'; }, 1600);
  });
})();
