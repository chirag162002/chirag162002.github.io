const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Projects: "See the screens" opens the project with its links.
document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) $(`#d-${b.dataset.open}`).showModal(); });
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

// 2. Stacked sections: each one holds while the next slides over it.
const secs = $$('main > section');
const stack = () => secs.forEach(s => s.style.setProperty('--top', `${Math.min(0, innerHeight - s.offsetHeight)}px`));
new ResizeObserver(stack).observe($('main')); stack();
const natural = s => secs.slice(0, secs.indexOf(s)).reduce((y, x) => y + x.offsetHeight, 0);
const go = (s, smooth) => scrollTo({ top: natural(s), behavior: smooth && !still ? 'smooth' : 'auto' });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), s = a && $(a.getAttribute('href'));
  if (!s) return; e.preventDefault(); a.closest('dialog')?.close(); history.replaceState(null, '', a.hash); go(s, true); s.focus({ preventScroll: true });
});
if (location.hash && $(location.hash)) { const s = $(location.hash), land = () => go(s); requestAnimationFrame(land); document.fonts.ready.then(() => requestAnimationFrame(land)); } // again once the font has set the final heights
let keys = false;
addEventListener('keydown', e => { keys = e.key === 'Tab'; }); addEventListener('pointerdown', () => { keys = false; });
document.addEventListener('focusin', e => { // a held section can sit under the next one: bring the focused control out
  const s = e.target.closest('main > section'); if (!keys || !s || e.target === s) return;
  const inside = e.target.getBoundingClientRect().top - s.getBoundingClientRect().top;
  scrollTo({ top: natural(s) + Math.max(0, Math.min(s.offsetHeight - innerHeight, inside - innerHeight / 2)) });
});

// 3. ERP: a small bill of materials calculator. The recipes are samples, not client data.
// Per bag. Fabric is the cut sheet (sq m) times its weight (gsm); cartons are bags per carton.
const RECIPE = {
  dcut: { Fabric: [.288 * .070, 'kg'], Ink: [.0006, 'kg'], Solvent: [.0003, 'kg'], Cartons: [1 / 500, ''] },
  wcut: { Fabric: [.273 * .040, 'kg'], Ink: [.0004, 'kg'], Solvent: [.0002, 'kg'], Cartons: [1 / 1000, ''] },
  box: { Fabric: [.390 * .080, 'kg'], Film: [.390 * .018, 'kg'], Adhesive: [.0012, 'kg'], Handles: [2, ''], Ink: [.0008, 'kg'], Cartons: [1 / 200, ''] },
};
const need = (v, u) => !u ? num(Math.ceil(v - 1e-6)) : v < 10 ? v.toFixed(1) : num(v);
const bom = $('.bom'), qty = $('[name="qty"]', bom), pile = $('.pile'), num = n => Math.round(n).toLocaleString('en-IN');
const make = () => {
  const kind = $('[name="bag"]:checked', bom).value, n = +qty.value;
  $('[data-qty]').textContent = num(n);
  $('.bom__list').innerHTML = Object.entries(RECIPE[kind]).map(([k, [v, u]]) => `<div><dt>${k}</dt><dd>${need(v * n, u)} <small>${u}</small></dd></div>`).join('');
  const want = Math.round(n / (innerWidth > 620 ? 200 : 500));
  while (pile.children.length > want) pile.lastChild.remove();
  while (pile.children.length < want) pile.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 40 44"><use/></svg>');
  $$('use', pile).forEach(u => u.setAttribute('href', `#bag-${kind}`));
};
bom.addEventListener('input', make); make();

// 4. Booking: a tap-through chat that fills a live clinic day, in two languages. A taken slot is refused.
const T = {
  en: { hey: 'Hi, I need an appointment', hi: 'Hello, this is Care Clinic. Which doctor would you like to see?', time: d => `${d} is in tomorrow. Pick a time.`, taken: t => `Sorry, ${t} was just booked. Please pick another time.`, ok: (d, t) => `Booked: ${d}, tomorrow at ${t}.`, again: 'Book another', docs: ['Dr Meera Iyer', 'Dr Arjun Nair'], you: 'You' },
  hi: { hey: 'नमस्ते, मुझे अपॉइंटमेंट चाहिए', hi: 'नमस्ते, यह Care Clinic है। आप किस डॉक्टर से मिलना चाहेंगे?', time: d => `${d} कल उपलब्ध हैं। समय चुनें।`, taken: t => `माफ़ कीजिए, ${t} अभी बुक हो गया। कृपया दूसरा समय चुनें।`, ok: (d, t) => `बुकिंग हो गई: ${d}, कल ${t}.`, again: 'एक और बुक करें', docs: ['डॉ. मीरा अय्यर', 'डॉ. अर्जुन नायर'], you: 'आप' },
};
const TIMES = ['9:00', '9:30', '10:00', '10:30', '11:00', '11:30'], day = [{ '9:30': 'Farida S.', '11:00': 'Vikram S.' }, { '9:00': 'Lakshmi M.', '10:30': 'Suresh G.' }];
const log = $('.chat__log'), opts = $('.chat__opts'); let lang = 'en', doc = 0;
const say = (t, me) => { const p = document.createElement('p'); p.className = me ? 'me' : ''; p.textContent = t; log.append(p); while (log.children.length > 7) log.firstChild.remove(); log.scrollTop = log.scrollHeight; };
const ask = list => opts.replaceChildren(...list.map(([t, f]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { say(t, true); f(); if (keys) $('button', opts)?.focus(); }; return b; }));
const board = fresh => { $('.day').innerHTML = TIMES.map(t => `<tr><th scope="row">${t}</th>${day.map((d, i) => `<td class="${d[t] ? (d[t] === '*' ? 'mine' : 'busy') : ''}${fresh === i + t ? ' fresh' : ''}">${d[t] ? (d[t] === '*' ? 'You' : d[t]) : 'Free'}</td>`).join('')}</tr>`).join(''); };
const times = () => ask(TIMES.map(t => [t, () => {
  if (day[doc][t]) { say(T[lang].taken(t)); return times(); }
  day[doc][t] = '*'; board(doc + t); say(T[lang].ok(T[lang].docs[doc], t)); ask([[T[lang].again, start]]);
}]));
const start = () => { say(T[lang].hey, true); say(T[lang].hi); ask(T[lang].docs.map((d, i) => [d, () => { doc = i; say(T[lang].time(d)); times(); }])); };
$$('.lang button').forEach(b => b.addEventListener('click', () => { lang = b.value; $$('.lang button').forEach(x => x.setAttribute('aria-pressed', x === b)); log.lang = opts.lang = lang; log.replaceChildren(); start(); }));
board(); start();

// 5. Phone menu: away on the way down, back on the way up.
const nav = $('.nav'); let last = scrollY;
nav.addEventListener('click', () => { if (!keys) document.activeElement.blur(); });
addEventListener('scroll', () => { const d = scrollY - last; if (Math.abs(d) < 6) return; nav.classList.toggle('is-away', d > 0 && scrollY > 80); last = scrollY; }, { passive: true });
