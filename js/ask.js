// "Ask my resume": small, real retrieval. Every passage below is quoted from the resume or a public repo README.
// Questions and passages become TF-IDF vectors, ranked by cosine similarity. No model, no network request.
const DOCS = [
  ['MGL Carry Packs ERP', 'I built and delivered a custom full-stack ERP for MGL Carry Packs, a non-woven bag manufacturer, as a freelance developer from October to December 2026.', 'freelance client clients shipped delivered latest recent work job'],
  ['ERP modules', 'The ERP covers orders, CRM, HR, inventory, production, dispatch and reports, with a bill of materials calculator and a Kanban production board.', 'features manufacturing'],
  ['ERP access control', 'The ERP is secured with JWT authentication and access control for 12 user roles.', 'security login permissions auth'],
  ['ERP deployment', 'I deployed the ERP on a Linux VPS with Docker Compose. It runs on Next.js, TypeScript, FastAPI and PostgreSQL.', 'devops server hosting deploy production stack'],
  ['SmartDoc', 'SmartDoc is an AI document assistant. It summarizes PDF, Word, Excel and text files and answers questions about them, citing the source page.', 'rag rag retrieval llm generative genai chatbot ai project'],
  ['SmartDoc models', 'SmartDoc works with Google Gemini, Groq or a local Ollama model. Its backend is FastAPI and its frontend is Next.js.', 'llm rag ai provider generative genai'],
  ['WhatsApp booking', 'Patients book, move or cancel clinic appointments in a WhatsApp chat in English or Hindi, and staff run the day from a live dashboard.', 'appointment project clinic'],
  ['No double booking', 'A PostgreSQL exclusion constraint rejects overlapping bookings, even if two requests arrive together.', 'database concurrency reliability whatsapp appointment'],
  ['Booking system tests', 'The booking system is covered by 195 unit and database tests plus Playwright browser tests.', 'testing quality qa whatsapp'],
  ['Devsamagri', 'I founded Devsamagri in June 2025, a D2C brand for pooja samagri and spiritual essentials. I built its online store with Next.js and the MERN stack.', 'founder startup business company ecommerce own shop'],
  ['Devsamagri chatbot', 'My WhatsApp chatbot answers Devsamagri customers from its own product data and sorts each one into hot, warm, cold or inquiry.', 'ai llm assistant sales leads project gemini claude'],
  ['Singleinterface', 'I was a Technology Intern at Singleinterface from September 2024 to April 2025, building Java and JavaScript automation scripts and collecting data with Selenium.', 'internship experience job work scraping'],
  ['Enterprise projects', 'At Singleinterface I supported HDFC Bank and Hindustan Petroleum projects, from requirements to day-to-day delivery.', 'internship experience corporate'],
  ['AI skills', 'I work with generative AI, LLMs, RAG, embeddings, Hugging Face, Scikit-learn, Pandas and NumPy.', 'machine learning ml skills know tools genai'],
  ['Programming languages', 'I write Python, Java, JavaScript, TypeScript, SQL and C/C++.', 'skills code coding know'],
  ['Backend and web', 'I build with Node.js, Express.js, FastAPI, REST APIs, React.js, Next.js and Streamlit.', 'skills frontend backend full-stack framework know'],
  ['Databases', 'I have used PostgreSQL, Supabase, MongoDB, MySQL and ChromaDB.', 'skills database vector storage know'],
  ['Education', 'I have a Bachelor of Computer Applications from Jagan Institute of Management Studies, affiliated to GGSIPU, completed in 2024 with 77.28%.', 'degree college university study studied graduate bca qualification school'],
  ['AI certification', 'I completed the AI Engineer Core Track on Udemy in December 2026: LLM engineering, RAG, QLoRA and agents, 33.5 hours.', 'certificate course training learning fine-tuning'],
  ['Contact', 'Email is the best way to reach me: maheshwari2002rathi@gmail.com. I am open to AI/ML and software engineering roles.', 'open work job hire hiring available availability contact reach role recruit phone'],
];
const STOP = new Set('a an and are as at be been by can could did do does for from had has have he her his how i in is it its me my of on or our she so tell that the their them they this to us was we were what when where which who why will with would you your chirag about any build built use used make made know tell show'.split(' '));
const stem = w => w.length > 4 ? w.replace(/(ings?|ers?|ed|es|s)$/, '') : w.replace(/s$/, '');
const words = s => (s.toLowerCase().match(/[a-z0-9+]+/g) || []).filter(w => !STOP.has(w)).map(stem).filter(w => !STOP.has(w));
const count = ws => ws.reduce((m, w) => m.set(w, (m.get(w) || 0) + 1), new Map());

const bags = DOCS.map(([t, body, extra]) => count([...words(t), ...words(t), ...words(body), ...words(extra)]));
const df = new Map();
for (const b of bags) for (const w of b.keys()) df.set(w, (df.get(w) || 0) + 1);
const vec = b => {
  const v = new Map(); let n = 0;
  for (const [w, c] of b) { if (!df.has(w)) continue; const x = (1 + Math.log(c)) * Math.log(1 + DOCS.length / df.get(w)); v.set(w, x); n += x * x; }
  return { v, n: Math.sqrt(n) || 1 };
};
const index = bags.map(vec);
export const search = q => {
  const { v, n } = vec(count(words(q)));
  return index.map((d, i) => { let s = 0; for (const [w, x] of v) s += x * (d.v.get(w) || 0); return { i, score: s / (n * d.n) }; })
    .sort((a, b) => b.score - a.score).slice(0, 4);
};

const root = document.querySelector('.ask'), sheet = document.querySelector('.sheet');
const input = root.querySelector('input'), src = document.querySelector('[data-src]');
const paras = DOCS.map(([t, body]) => { const p = document.createElement('p'), m = document.createElement('mark'); m.textContent = body; p.append(m); p.dataset.t = t; return p; });
sheet.replaceChildren(...paras);
const run = q => {
  paras.forEach(p => p.classList.remove('hit', 'near'));
  const top = words(q).length ? search(q) : [];
  if (!top.length) { src.textContent = 'Type a question about my work, skills or studies.'; return; }
  if (top[0].score < .08) { src.textContent = 'Nothing in my resume matches that, so there is no answer to show.'; return; }
  const p = paras[top[0].i];
  p.classList.add('hit'); top.slice(1).filter(h => h.score > .08).forEach(h => paras[h.i].classList.add('near'));
  src.textContent = `Found under "${DOCS[top[0].i][0]}", match ${top[0].score.toFixed(2)}: ${DOCS[top[0].i][1]}`;
  sheet.scrollTo({ top: p.offsetTop - sheet.clientHeight / 2 + p.offsetHeight / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};
root.addEventListener('submit', e => { e.preventDefault(); run(input.value); });
root.querySelectorAll('.chips button').forEach(b => b.addEventListener('click', () => { input.value = b.textContent; run(b.textContent); }));
run(input.value);
