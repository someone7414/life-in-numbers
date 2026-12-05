/* So far: poster sheet. The sheet follows the finger, carries its release
   velocity into a spring, and dismisses when the projected landing point
   passes a third of its height. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  const THEMES = {
    night: { bg: '#0b1020', ink: '#f2f4f8', muted: 'rgba(242,244,248,.62)', line: 'rgba(242,244,248,.14)', accent: '#3fc4b8', skyIn: '#0d1838', skyOut: '#18275a' },
    paper: { bg: '#f1ede4', ink: '#141a2c', muted: '#5b6274', line: 'rgba(20,26,44,.14)', accent: '#0f8f86', skyIn: '#0d1838', skyOut: '#1a2a5e', rim: 'rgba(20,26,44,.25)', compass: '#5b6274' },
  };
  const TXT = {
    en: { title: 'Your poster', name: 'Name on the poster (optional)', night: 'Night', paper: 'Paper', save: 'Save image', share: 'Share', close: 'Close', life: 'A life so far', brand: 'So far' },
    zh: { title: '你的海報', name: '海報上的名字（選填）', night: '夜空', paper: '紙張', save: '儲存圖片', share: '分享', close: '關閉', life: '我的人生，至今', brand: '至今' },
  };

  function spring(from, to, v0, opt, update, done) {
    const response = opt.response || 0.35, damping = opt.damping == null ? 1 : opt.damping;
    const k = Math.pow((2 * Math.PI) / response, 2), c = (4 * Math.PI * damping) / response;
    let x = from, v = v0, last = performance.now(), id;
    const step = (now) => {
      let dt = Math.min(0.064, (now - last) / 1000);
      last = now;
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240);
        v += (-k * (x - to) - c * v) * h;
        x += v * h;
        dt -= h;
      }
      update(x);
      if (Math.abs(x - to) < 0.3 && Math.abs(v) < 8) { update(to); done && done(); return; }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }
  const project = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);

  let root, sheet, scrim, cv, data, theme = 'night', y = 0, stopAnim = null, lastFocus = null;

  function render() {
    const T = THEMES[theme], L = TXT[data.lang], W = 1080, H = 1350;
    const ctx = cv.getContext('2d');
    cv.width = W;
    cv.height = H;
    ctx.fillStyle = T.bg;
    ctx.fillRect(0, 0, W, H);
    const text = (s, x, yy, size, weight, color, align = 'left', track = 0) => {
      ctx.font = `${weight} ${size}px ${FONT}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'alphabetic';
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${track}px`;
      ctx.fillText(s, x, yy);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    };
    const P = 84;
    text(L.brand, P, P + 10, 28, 600, T.accent);
    text(data.born, W - P, P + 10, 28, 500, T.muted, 'right');
    const name = (root.querySelector('#p-name').value || '').trim();
    text(name || L.life, P, 230, name.length > 14 ? 60 : 76, 600, T.ink, 'left', -1.5);
    text(data.age, P, 290, 34, 500, T.muted);

    const cx = W / 2, cy = 630, r = 290;
    Sky.draw(ctx, {
      cx, cy, r, ms: data.ms, lat: data.lat, lon: data.lon, data: data.sky, lang: data.lang, labels: data.labels,
      compass: data.compass, starNames: false, fontScale: 1.5, font: FONT,
      theme: { skyIn: T.skyIn, skyOut: T.skyOut, rim: T.rim, compass: T.compass },
    });
    text(data.skyLine, cx, cy + r + 70, 26, 500, T.ink, 'center');
    text(data.moon, cx, cy + r + 106, 24, 400, T.muted, 'center');

    ctx.strokeStyle = T.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(P, 1070);
    ctx.lineTo(W - P, 1070);
    ctx.stroke();
    const colW = (W - 2 * P) / 3;
    data.stats.forEach(([n, lab], i) => {
      const x = P + (i % 3) * colW, yy = 1132 + Math.floor(i / 3) * 92;
      text(n, x, yy, 44, 600, T.ink, 'left', -0.5);
      text(lab, x, yy + 32, 21, 500, T.muted);
    });
    text('someone7414.github.io/life-in-numbers', W - P, H - 36, 19, 500, T.muted, 'right');
  }

  function build() {
    root = document.createElement('div');
    root.className = 'sheet-root';
    root.innerHTML = `
<div class="scrim"></div>
<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="p-title" tabindex="-1">
  <div class="sheet-grab"><span class="grabber" aria-hidden="true"></span>
    <div class="sheet-head"><h2 id="p-title"></h2><button class="icon-btn" type="button" data-close aria-label="Close">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
  </div>
  <div class="sheet-body">
    <div class="poster-frame"><canvas id="poster" width="1080" height="1350"></canvas></div>
    <div class="poster-controls">
      <div class="seg seg-wide" role="group" id="p-theme"><button type="button" data-theme="night"></button><button type="button" data-theme="paper"></button></div>
      <label class="field"><span id="p-name-l"></span><input id="p-name" maxlength="28"></label>
      <div class="row2"><button class="btn primary" type="button" id="p-save"></button><button class="btn" type="button" id="p-share"></button></div>
    </div>
  </div>
</div>`;
    document.body.appendChild(root);
    sheet = root.querySelector('.sheet');
    scrim = root.querySelector('.scrim');
    cv = root.querySelector('#poster');
    root.querySelector('[data-close]').addEventListener('click', close);
    scrim.addEventListener('click', close);
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    root.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => { theme = b.dataset.theme; labels(); render(); }));
    let nt;
    root.querySelector('#p-name').addEventListener('input', () => { clearTimeout(nt); nt = setTimeout(render, 60); });
    root.querySelector('#p-save').addEventListener('click', save);
    root.querySelector('#p-share').addEventListener('click', share);
    const grab = root.querySelector('.sheet-grab');
    let drag = null;
    grab.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      stopAnim && stopAnim();
      grab.setPointerCapture(e.pointerId);
      drag = { y0: e.clientY, base: y, hist: [[e.clientY, e.timeStamp]] };
    });
    grab.addEventListener('pointermove', (e) => {
      if (!drag) return;
      let ny = drag.base + (e.clientY - drag.y0);
      if (ny < 0) ny = -((-ny * 60 * 0.55) / (60 + 0.55 * -ny)); // rubber band above the top
      setY(ny);
      drag.hist.push([e.clientY, e.timeStamp]);
      if (drag.hist.length > 6) drag.hist.shift();
    });
    const end = (e) => {
      if (!drag) return;
      const h = drag.hist, a = h[0], b = h[h.length - 1];
      let v = ((b[0] - a[0]) / Math.max(1, b[1] - a[1])) * 1000;
      if (e.timeStamp - b[1] > 80) v = 0;
      drag = null;
      const hgt = sheet.offsetHeight;
      if (y + project(v) > hgt / 3) dismiss(v); else animateTo(0, v, 0.3, 0.8);
    };
    grab.addEventListener('pointerup', end);
    grab.addEventListener('pointercancel', end);
  }

  function setY(v) {
    y = v;
    sheet.style.transform = `translate3d(0, ${Math.max(-40, v)}px, 0)`;
    const hgt = sheet.offsetHeight || 1;
    scrim.style.opacity = String(Math.max(0, Math.min(1, 1 - v / hgt)));
  }
  function animateTo(target, v, response, damping, done) {
    stopAnim && stopAnim();
    if (reduce) { setY(target); done && done(); return; }
    stopAnim = spring(y, target, v, { response, damping }, setY, done);
  }

  function labels() {
    const L = TXT[data.lang];
    root.querySelector('#p-title').textContent = L.title;
    root.querySelector('#p-name-l').textContent = L.name;
    root.querySelector('#p-save').textContent = L.save;
    root.querySelector('#p-share').textContent = L.share;
    root.querySelector('[data-close]').setAttribute('aria-label', L.close);
    root.querySelectorAll('[data-theme]').forEach((b) => {
      b.textContent = L[b.dataset.theme];
      b.setAttribute('aria-pressed', b.dataset.theme === theme);
    });
    root.querySelector('#p-share').hidden = !(navigator.canShare && navigator.share);
  }

  function open(d) {
    data = d;
    if (!root) build();
    lastFocus = document.activeElement;
    labels();
    render();
    root.classList.add('open');
    document.documentElement.classList.add('locked');
    setY(sheet.offsetHeight || window.innerHeight);
    if (reduce) root.classList.add('fade');
    animateTo(0, 0, 0.38, 1);
    sheet.focus({ preventScroll: true });
  }
  function dismiss(v = 0) {
    animateTo(sheet.offsetHeight + 40, v, 0.3, 1, () => {
      root.classList.remove('open');
      document.documentElement.classList.remove('locked');
      lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
    });
  }
  function close() { dismiss(0); }

  function blob() {
    return new Promise((res) => cv.toBlob(res, 'image/png'));
  }
  async function save() {
    const b = await blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `so-far-${data.seed}.png`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function share() {
    const b = await blob();
    const file = new File([b], `so-far-${data.seed}.png`, { type: 'image/png' });
    const payload = { files: [file], title: TXT[data.lang].life, url: location.origin + location.pathname };
    try {
      if (navigator.canShare(payload)) await navigator.share(payload);
      else await navigator.share({ title: payload.title, url: payload.url });
    } catch (e) { /* cancelled */ }
  }

  window.Poster = { open };
})();
