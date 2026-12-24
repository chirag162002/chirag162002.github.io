// First screen: layered hills of slow waves, with the logos of the tools I use floating on them. The mouse pushes both up.
// Its own file, so a fault anywhere else on the page can never stop it.
const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = $('.hero'), c = $('.waves').getContext('2d'), pause = $('.pause'), words = $('.hero__txt'), ROWS = 44;
let W = 0, H = 0, D = 1, low = 0, wide = true, clock = 0, last = 0, raf = 0, seen = true, held = false, mx = -1, at = 0, pull = 0;
let step, tall, zoom, top;
// [logo, across, depth 0-1, size] on a wide screen, then the same on a phone
const SPOTS = {
  wide: [['react', .60, .10, 62], ['huggingface', .74, .16, 70], ['postgres', .89, .12, 64], ['typescript', .53, .40, 72], ['python', .67, .42, 104], ['docker', .82, .40, 92], ['nextjs', .945, .46, 80], ['supabase', .40, .78, 78], ['fastapi', .585, .74, 98], ['mongodb', .735, .78, 90], ['nodejs', .88, .76, 108]],
  slim: [['react', .17, .10, 46], ['huggingface', .50, .14, 52], ['postgres', .89, .06, 46], ['python', .28, .44, 70], ['docker', .66, .50, 64], ['fastapi', .52, .80, 70], ['nextjs', .87, .74, 62]],
};
const FILE = { huggingface: 'hugging-face' }, tiles = {};
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const BACK = [18, 47, 104], FRONT = [37, 80, 150];                       // hill colours, far to near
const line = a => `rgba(196,214,245,${a})`;
const shade = a => {                                                     // softer lines behind the words
  if (!wide) return line(a);
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, line(a * .3)); g.addColorStop(.4, line(a * .4)); g.addColorStop(.6, line(a)); g.addColorStop(1, line(a)); return g;
};
const base = k => top + (H + tall * .6 - top) * k ** 1.2;
const high = (r, x) => {
  const k = r / (ROWS - 1), u = x * zoom;
  const n = Math.sin(u * .0048 + r * .19 + clock * .3) * .5 + Math.sin(u * .0097 - r * .13 - clock * .22) * .32 + Math.sin(u * .0171 + r * .33 + clock * .38) * .18;
  const lift = .5 + .5 * Math.sin(x / W * 5.2 + clock * .11 - .6);        // a slow swell that travels across the screen
  const m = pull < .01 ? 0 : pull * Math.exp(-(((x - at) / 190) ** 2)) * 62 * (1 - Math.abs(k - .45));
  return base(k) - (n + .6) * tall * (.45 + .75 * lift) * (1 - k * .45) - m;
};
const top_of = (r, x) => { let y = high(r, x); for (let i = r + 1; i < ROWS; i++) y = Math.min(y, high(i, x)); return y; }; // the surface you can see there
const tile = (name, tries = 0) => {                                                   // a white tile with the logo, drawn once and reused
  const img = new Image(); img.src = `assets/icons/${FILE[name] || name}.svg`;
  img.decode().then(() => {
    const t = document.createElement('canvas'), g = t.getContext('2d'); t.width = t.height = 240;
    g.fillStyle = '#f4f7fd'; g.beginPath(); g.roundRect(4, 4, 232, 232, 62); g.fill();
    const f = 132 / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * f, h = img.naturalHeight * f;
    g.drawImage(img, 120 - w / 2, 120 - h / 2, w, h); tiles[name] = t; if (!raf) draw();
  }, () => { if (tries < 4) setTimeout(tile, 600 * (tries + 1), name, tries + 1); });
};
const draw = () => {
  c.clearRect(0, 0, W, H);
  const spots = (wide ? SPOTS.wide : SPOTS.slim).map(([name, x, k, s]) => ({ name, x: x * W, r: Math.round(k * (ROWS - 1)), s: wide ? s * Math.min(1.15, Math.max(.72, W / 1440)) : s * Math.min(1.5, Math.max(.85, W / 390)) }));
  for (let r = 0; r < ROWS; r++) {
    for (const p of spots) if (p.r === r && tiles[p.name]) {
      const y = top_of(r, p.x), tilt = Math.atan2(top_of(r, p.x + 40) - top_of(r, p.x - 40), 80) * .55;
      c.save(); c.translate(p.x, y + p.s * .1); c.rotate(tilt); c.drawImage(tiles[p.name], -p.s / 2, -p.s, p.s, p.s); c.restore();
    }
    const k = r / (ROWS - 1); c.beginPath(); c.moveTo(-4, H + 4);
    for (let x = -4; x <= W + step; x += step) c.lineTo(x, high(r, x));
    c.lineTo(W + 4, H + 4); c.closePath(); c.fillStyle = `rgb(${mix(BACK, FRONT, k)})`; c.fill();
    c.strokeStyle = shade(.16 + .4 * k); c.lineWidth = 1.1 + .5 * k; c.stroke();
  }
};
const fit = () => {
  W = hero.clientWidth; H = hero.clientHeight; low = words.offsetTop + words.offsetHeight; wide = W > 900; D = Math.min(devicePixelRatio || 1, 2);
  step = wide ? 12 : 7; tall = Math.min(H * .2, W * .3); zoom = wide ? 1440 / W : 820 / W; top = wide ? H * .4 : low + tall * 1.15 + 54;
  c.canvas.width = W * D; c.canvas.height = H * D; c.setTransform(D, 0, 0, D, 0, 0); draw();
};
const tick = t => {
  raf = 0; const dt = Math.min(50, t - (last || t)) / 1000; last = t; clock += dt;
  pull += ((mx < 0 ? 0 : 1) - pull) * Math.min(1, dt * 3); if (mx >= 0) at += (mx - at) * Math.min(1, dt * 4);
  draw(); run();
};
const run = () => { if (!raf && seen && !held && !still && !document.hidden) raf = requestAnimationFrame(tick); };
const halt = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };
const size = new ResizeObserver(fit); size.observe(hero); size.observe(words); fit(); run();
new Set([...SPOTS.wide, ...SPOTS.slim].map(s => s[0])).forEach(n => tile(n));
addEventListener('scroll', () => { const v = scrollY < H; if (v !== seen) { seen = v; v ? run() : halt(); } }, { passive: true });
document.addEventListener('visibilitychange', () => document.hidden ? halt() : run());
hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { if (mx < 0 && pull < .05) at = e.clientX; mx = e.clientX; } });
hero.addEventListener('pointerleave', () => { mx = -1; });
pause.hidden = still;
pause.addEventListener('click', () => { held = !held; pause.setAttribute('aria-pressed', held); pause.textContent = held ? 'Play waves' : 'Pause waves'; held ? halt() : run(); });
