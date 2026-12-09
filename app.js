"use strict";
const D = window.DATA;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const enc = s => encodeURIComponent(s);
const rand = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const ymd = d => { const z = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };
const today = () => ymd(new Date());
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const COURSES = { en: { name: "English", flag: "🇬🇧", sub: "Vocabulaire & prononciation" }, ko: { name: "Coréen", flag: "🇰🇷", sub: "Débutant : lire, comprendre, parler" } };
const COURSE = (() => { try { const c = localStorage.getItem("fluent.course"); return COURSES[c] ? c : "en"; } catch (e) { return "en"; } })();
const LANG = COURSE === "ko" ? "ko" : "en";

/* ---------- icônes ---------- */
const I = {
  spk: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a4.5 4.5 0 010 7M18.5 6a8 8 0 010 12" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"/></svg>',
  mic: '<svg class="icon" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"/></svg>',
  stop: '<svg class="icon" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  ear: '<svg class="icon" viewBox="0 0 24 24"><path d="M7 9a5 5 0 0110 0c0 3-3 3.5-3 6.5a2.5 2.5 0 01-5 0" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"/><path d="M10 9.5a2 2 0 014 0" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"/></svg>',
  home: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" fill="currentColor"/></svg>',
  dumb: '<svg class="icon" viewBox="0 0 24 24"><path d="M3 12h18M6 8v8M3.5 10v4M18 8v8M20.5 10v4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  book: '<svg class="icon" viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 17a3 3 0 013-3h10" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  chart: '<svg class="icon" viewBox="0 0 24 24"><path d="M5 20V11M12 20V5M19 20v-6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  menu: '<svg class="icon" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  flame: '<svg class="icon" viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" fill="currentColor"/></svg>',
};
const spk = (t, slow) => `<button class="iconbtn" data-say="${enc(t)}"${slow ? ' data-slow="1"' : ""} aria-label="Écouter">${I.spk}</button>`;

/* ---------- données ---------- */
const MODS = D.modules;
const VOCAB = MODS.flatMap(m => m.items.map(it => ({ id: m.id + ":" + slug(it[0]), mod: m.id, w: it[0], fr: it[1], d: it[2], ex: it[3] })));
const modName = id => (MODS.find(m => m.id === id) || {}).name || "";
const core = w => w.replace(/^(to|a|an|the) /i, "").replace(/\s*\(.*\)$/, "");

/* ---------- état ---------- */
const KEY = COURSE === "ko" ? "fluent.ko.v1" : "fluent.v1";
function defaults() {
  return { srs: {}, days: {}, pron: {}, talks: 0, settings: { voice: "", rate: COURSE === "ko" ? 0.85 : 0.95, newPerDay: 6, rom: true, modules: MODS.map(m => m.id) } };
}
let S;
try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = defaults(); }
S.settings = Object.assign(defaults().settings, S.settings);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const day = () => (S.days[today()] = S.days[today()] || { xp: 0, n: 0 });
function addXP(x) { const d = day(); d.xp += x; d.n++; save(); }
function streak() {
  let n = 0, d = new Date();
  if (!(S.days[ymd(d)] && S.days[ymd(d)].xp)) d.setDate(d.getDate() - 1);
  while (S.days[ymd(d)] && S.days[ymd(d)].xp) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const GAPS = [0, 1, 2, 4, 8, 16, 32, 64];
function grade(id, ok) {
  const c = S.srs[id] || { b: 0 };
  c.b = ok ? Math.min(c.b + 1, 7) : 1;
  c.due = addDays(GAPS[c.b]);
  S.srs[id] = c; save();
}
function pronStat(k, ok) { const p = (S.pron[k] = S.pron[k] || { n: 0, ok: 0 }); p.n++; if (ok) p.ok++; save(); }

/* ---------- voix ---------- */
let VOICES = [];
function loadVoices() { if ("speechSynthesis" in window) VOICES = speechSynthesis.getVoices().filter(v => new RegExp("^" + LANG + "[-_]", "i").test(v.lang)); }
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function voice() {
  if (S.settings.voice) { const v = VOICES.find(x => x.voiceURI === S.settings.voice); if (v) return v; }
  const main = LANG === "ko" ? VOICES : VOICES.filter(v => /en[-_]US/i.test(v.lang));
  const fav = LANG === "ko" ? /yuna|sora|minsu|google/i : /samantha|ava|allison|google us|zoe|evan|nathan/i;
  const rank = v => (/premium|enhanced|natural/i.test(v.name) ? 0 : 1) + (fav.test(v.name) ? 0 : 1);
  return main.sort((a, b) => rank(a) - rank(b))[0] || VOICES[0] || null;
}
function say(text, slow) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = voice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = LANG === "ko" ? "ko-KR" : "en-US";
  u.rate = S.settings.rate * (slow ? 0.6 : 1);
  speechSynthesis.speak(u);
}

/* ---------- micro : enregistrement + reconnaissance ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let REC = null;
function speakBlock(target, opts = {}) {
  return `<div class="speak" data-target="${enc(target)}">
    <div class="row wrap">
      <button class="btn small" data-say="${enc(target)}">${I.spk} Modèle</button>
      <button class="btn small" data-say="${enc(target)}" data-slow="1">Lent</button>
      <button class="btn small" data-rec>${I.mic} M'enregistrer</button>
      ${opts.noTest ? "" : `<button class="btn small" data-test>${I.ear} Tester</button>`}
    </div>
    <div class="playback"></div><div class="result"></div>
  </div>`;
}
async function toggleRec(block, btn, onStop) {
  if (REC) { REC.mr.stop(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { $(".result", block).textContent = "L'enregistrement n'est pas disponible sur ce navigateur."; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream);
    const chunks = [];
    const label = btn.innerHTML;
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || "audio/mp4" }));
      $(".playback", block).innerHTML = `<audio controls src="${url}"></audio>`;
      btn.innerHTML = label; btn.classList.remove("rec");
      REC = null;
      onStop && onStop();
    };
    speechSynthesis && speechSynthesis.cancel();
    mr.start();
    REC = { mr };
    btn.innerHTML = I.stop + " Stop"; btn.classList.add("rec");
  } catch (e) {
    $(".result", block).textContent = "Micro refusé ou indisponible. Autorise le micro dans les réglages du navigateur.";
  }
}
const NUM = { 0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 12: "twelve", 20: "twenty" };
const toks = s => LANG === "ko" ? s.replace(/[^가-힣a-z0-9]/gi, "").split("") : s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean).map(w => NUM[w] || w.replace(/'/g, ""));
function matchWords(target, heard) {
  const a = toks(target), b = toks(heard);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const hit = new Array(a.length).fill(false);
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { hit[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return { words: a, hit, score: a.length ? hit.filter(Boolean).length / a.length : 0 };
}
function testSpeech(block, btn) {
  const out = $(".result", block);
  const target = decodeURIComponent(block.dataset.target);
  if (!SR) { out.innerHTML = '<span class="muted">La reconnaissance vocale n\'est pas dispo ici. Enregistre-toi et compare avec le modèle.</span>'; return; }
  const r = new SR();
  r.lang = LANG === "ko" ? "ko-KR" : "en-US"; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false;
  const label = btn.innerHTML;
  btn.innerHTML = I.ear + " Je t'écoute…"; btn.classList.add("rec");
  speechSynthesis && speechSynthesis.cancel();
  let got = false;
  r.onresult = e => {
    got = true;
    const alts = Array.from(e.results[0]).map(a => a.transcript);
    let best = null, heard = "";
    alts.forEach(t => { const m = matchWords(target, t); if (!best || m.score > best.score) { best = m; heard = t; } });
    const pct = Math.round(best.score * 100);
    const verdict = pct >= 90 ? "Excellent !" : pct >= 65 ? "Pas mal. Retravaille les mots en rouge." : "Encore une fois, plus lentement.";
    out.innerHTML = `<b>${pct}%</b> · ${verdict}<div style="margin-top:6px">${best.words.map((w, i) => `<span class="${best.hit[i] ? "w-ok" : "w-bad"}">${esc(w)}</span>`).join(LANG === "ko" ? "" : " ")}</div><div class="hint">Entendu : « ${esc(heard)} »</div>`;
    pronStat("speak", pct >= 65);
  };
  r.onerror = e => { out.innerHTML = `<span class="muted">${e.error === "not-allowed" ? "Micro refusé. Autorise-le dans les réglages." : e.error === "no-speech" ? "Je n'ai rien entendu, réessaie." : "Reconnaissance indisponible (" + esc(e.error) + "). Utilise l'enregistrement."}</span>`; };
  r.onend = () => { btn.innerHTML = label; btn.classList.remove("rec"); if (!got && !out.innerHTML) out.innerHTML = '<span class="muted">Je n\'ai rien entendu, réessaie.</span>'; };
  out.innerHTML = "";
  try { r.start(); } catch (e) { r.onend(); }
}

/* clics globaux */
document.addEventListener("click", e => {
  const s = e.target.closest("[data-say]");
  if (s) { say(decodeURIComponent(s.dataset.say), !!s.dataset.slow); return; }
  const rb = e.target.closest("[data-rec]");
  if (rb) { toggleRec(rb.closest(".speak"), rb); return; }
  const tb = e.target.closest("[data-test]");
  if (tb) { testSpeech(tb.closest(".speak"), tb); return; }
});

/* ---------- session ---------- */
let SES = null;
const sbody = $("#sbody"), sfoot = $("#sfoot");
function startSession(steps, title, daily) {
  if (!steps.length) { alert("Rien à travailler ici pour l'instant."); return; }
  SES = { steps, i: 0, title, daily, ok: 0, n: 0, xp: 0, retried: new Set() };
  $("#session").classList.add("on");
  document.body.style.overflow = "hidden";
  renderStep();
}
function closeSession() {
  if (REC) try { REC.mr.stop(); } catch (e) {}
  speechSynthesis && speechSynthesis.cancel();
  clearInterval(window._timer);
  SES = null;
  $("#session").classList.remove("on");
  document.body.style.overflow = "";
  render();
}
$("#sclose").onclick = closeSession;
function renderStep() {
  const st = SES.steps[SES.i];
  $("#sprog i").style.width = (SES.i / SES.steps.length * 100) + "%";
  $("#scount").textContent = (SES.i + 1) + "/" + SES.steps.length;
  sbody.scrollTop = 0;
  sfoot.innerHTML = "";
  R[st.t](st, sbody);
}
function next() {
  if (REC) try { REC.mr.stop(); } catch (e) {}
  clearInterval(window._timer);
  SES.i++;
  if (SES.i >= SES.steps.length) return finish();
  renderStep();
}
function score(ok, xp) { SES.n++; if (ok) SES.ok++; const g = xp != null ? xp : ok ? 10 : 3; SES.xp += g; addXP(g); }
function done(xp = 5) { SES.xp += xp; addXP(xp); }
function footer(btns) {
  sfoot.innerHTML = "";
  btns.forEach(b => {
    const el = document.createElement("button");
    el.className = "btn" + (b.primary ? " primary" : "");
    el.innerHTML = b.label; el.onclick = b.fn;
    sfoot.appendChild(el);
  });
}
const cont = (label = "Continuer") => footer([{ label, primary: true, fn: next }]);
function retry(st) {
  const key = st.v && st.v.id;
  if (key && !SES.retried.has(key)) { SES.retried.add(key); SES.steps.push({ t: "recall", v: st.v, again: true }); }
}
function finish() {
  $("#sprog i").style.width = "100%";
  if (SES.daily) { day().done = true; save(); }
  const pct = SES.n ? Math.round(SES.ok / SES.n * 100) : 100;
  sbody.innerHTML = `<div class="center" style="padding-top:40px">
    <div class="tag">${esc(SES.title)}</div>
    <div class="big">+${SES.xp} XP</div>
    <p class="muted">${SES.n ? `${SES.ok}/${SES.n} bonnes réponses (${pct}%)` : "Bien joué."}</p>
    <div class="pill" style="margin-top:6px;color:var(--accent)">${I.flame} ${streak()} jour${streak() > 1 ? "s" : ""} d'affilée</div>
    <p style="margin-top:28px">${pct >= 85 ? "Très solide. Demain, on remet ça." : pct >= 60 ? "Bonne séance. Les mots ratés reviendront vite." : "Les mots difficiles reviendront demain : c'est comme ça qu'on les fixe."}</p>
  </div>`;
  footer([{ label: "Terminer", primary: true, fn: closeSession }]);
}

/* choix multiples */
function choices(el, opts, correct, onDone, cls = "") {
  const box = document.createElement("div");
  box.className = "opts " + cls;
  opts.forEach((o, i) => {
    const b = document.createElement("button");
    b.className = "opt"; b.innerHTML = o;
    b.onclick = () => {
      if (box.dataset.done) return;
      box.dataset.done = 1;
      const ok = i === correct;
      b.classList.add(ok ? "ok" : "bad");
      box.children[correct].classList.add("ok");
      onDone(ok, i);
    };
    box.appendChild(b);
  });
  el.appendChild(box);
}
function fb(el, ok, html) {
  const d = document.createElement("div");
  d.className = "fb " + (ok ? "ok" : "bad");
  d.innerHTML = html;
  el.appendChild(d);
  d.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
const sameMod = (v, n, f = x => x.w) => pick(VOCAB.filter(x => x.mod === v.mod && x.id !== v.id && f(x) !== f(v)), n).map(f);
const exHtml = v => `<div class="ex"><span>“${esc(v.ex)}”</span>${spk(v.ex)}</div>`;

/* ---------- types d'exercices ---------- */
const R = {};
R.learn = (st, el) => {
  const v = st.v;
  el.innerHTML = `<div class="tag">Nouveau · ${esc(modName(v.mod))}</div>
    <div class="word">${esc(v.w)} ${spk(v.w)}</div>
    <div class="fr">${esc(v.fr)}</div>
    <div class="def">${esc(v.d)}</div>
    ${exHtml(v)}
    ${speakBlock(v.ex)}`;
  say(v.w);
  footer([{ label: "Je l'ai noté", primary: true, fn: () => { if (!S.srs[v.id]) grade(v.id, true); done(5); next(); } }]);
};
R.recall = (st, el) => {
  const v = st.v;
  el.innerHTML = `<div class="tag">${st.again ? "On y revient" : "Retrouve le mot"} · ${esc(modName(v.mod))}</div>
    <div class="q">${esc(v.fr)}</div><div class="def muted">${esc(v.d)}</div>
    <p class="hint">Dis-le à voix haute avant de révéler.</p><div id="rv"></div>`;
  footer([{ label: "Révéler", primary: true, fn: () => {
    $("#rv").innerHTML = `<div class="word" style="margin-top:14px">${esc(v.w)} ${spk(v.w)}</div>${exHtml(v)}`;
    say(v.w);
    footer([
      { label: "Raté", fn: () => { grade(v.id, false); score(false); retry(st); next(); } },
      { label: "Je l'avais", primary: true, fn: () => { if (!st.again) grade(v.id, true); score(true); next(); } },
    ]);
  } }]);
};
R.mcq = (st, el) => {
  const v = st.v;
  const opts = shuffle([v.w, ...sameMod(v, 3)]);
  el.innerHTML = `<div class="tag">${st.check ? "Vérification" : "Quel mot ?"} · ${esc(modName(v.mod))}</div><div class="q">${esc(v.d)}</div>`;
  choices(el, opts.map(esc), opts.indexOf(v.w), ok => {
    if (!st.check || !ok) grade(v.id, ok);
    score(ok);
    if (!ok) retry(st);
    say(v.w);
    fb(el, ok, `<b>${esc(v.w)}</b> · ${esc(v.fr)}`);
    el.insertAdjacentHTML("beforeend", exHtml(v));
    cont();
  });
};
R.gap = (st, el) => {
  const v = st.v, c = core(v.w);
  const re = new RegExp(c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const opts = shuffle([c, ...sameMod(v, 3, x => core(x.w))]);
  el.innerHTML = `<div class="tag">Complète · ${esc(modName(v.mod))}</div><div class="q">${esc(v.ex).replace(re, "_____")}</div>`;
  choices(el, opts.map(esc), opts.indexOf(c), ok => {
    grade(v.id, ok); score(ok); if (!ok) retry(st);
    say(v.ex);
    fb(el, ok, `<b>${esc(v.w)}</b> · ${esc(v.fr)}<br><span class="muted">${esc(v.d)}</span>`);
    cont();
  });
};
R.listen = (st, el) => {
  const v = st.v;
  const opts = shuffle([v.fr, ...sameMod(v, 3, x => x.fr)]);
  el.innerHTML = `<div class="tag">Écoute · ${esc(modName(v.mod))}</div><div class="q">Que veut dire ce mot ?</div>
    <div class="center" style="margin:10px 0 22px"><button class="iconbtn" style="width:84px;height:84px" data-say="${enc(v.w)}">${I.spk}</button></div>`;
  say(v.w);
  choices(el, opts.map(esc), opts.indexOf(v.fr), ok => {
    grade(v.id, ok); score(ok); if (!ok) retry(st);
    fb(el, ok, `<b>${esc(v.w)}</b> ${spk(v.w)}`);
    el.insertAdjacentHTML("beforeend", exHtml(v));
    cont();
  });
};
R.upgrade = (st, el) => {
  const u = st.u;
  const good = u[1][rand(u[1].length)];
  const others = pick(D.upgrades.filter(x => x !== u), 3).map(x => x[1][0]);
  const opts = shuffle([good, ...others]);
  el.innerHTML = `<div class="tag">Dire autrement</div><div class="q">Au lieu de <span style="color:var(--accent)">« ${esc(u[0])} »</span>, tu peux dire…</div>`;
  choices(el, opts.map(esc), opts.indexOf(good), ok => {
    score(ok); pronStat("upgrade", ok);
    fb(el, ok, `Toutes ces options marchent : <b>${u[1].map(esc).join(" · ")}</b>`);
    el.insertAdjacentHTML("beforeend", `<div class="ex"><span>“${esc(u[2])}”</span>${spk(u[2])}</div>`);
    say(u[2]);
    cont();
  });
};
R.pair = (st, el) => {
  const p = st.p, k = rand(2), w = p[k];
  el.innerHTML = `<div class="tag">Paires minimales · ${esc(p[2])}</div><div class="q">Quel mot entends-tu ?</div>
    <div class="center" style="margin:10px 0 22px"><button class="iconbtn" style="width:84px;height:84px" data-say="${enc(w)}">${I.spk}</button></div>`;
  say(w);
  choices(el, [esc(p[0]), esc(p[1])], k, ok => {
    score(ok); pronStat("pair", ok);
    fb(el, ok, `C'était <b>${esc(w)}</b>. Écoute la différence : ${spk(p[0])} <b>${esc(p[0])}</b> &nbsp; ${spk(p[1])} <b>${esc(p[1])}</b>`);
    el.insertAdjacentHTML("beforeend", `<p class="hint">Répète les deux à voix haute en exagérant la différence.</p>`);
    cont();
  }, "grid");
};
function stressPhrase(st) {
  const w = st.s[0].join(""), n = st.s[2] || "";
  if (/^nom/.test(n)) return (/^[aeiou]/.test(w) ? "an " : "a ") + w;
  if (/^verbe/.test(n)) return "to " + w;
  if (/^adjectif/.test(n)) return "I'm " + w;
  return w;
}
R.stress = (st, el) => {
  const [syl, idx, note] = st.s;
  const ph = stressPhrase(st);
  el.innerHTML = `<div class="tag">Accent tonique</div><div class="q">Quelle syllabe est accentuée ?${note ? `<div class="hint">${esc(note)}</div>` : ""}</div><div class="syls"></div>`;
  const box = $(".syls", el);
  syl.forEach((s, i) => {
    const b = document.createElement("button");
    b.className = "syl"; b.textContent = s;
    b.onclick = () => {
      if (box.dataset.done) return; box.dataset.done = 1;
      const ok = i === idx;
      if (!ok) b.classList.add("bad");
      box.children[idx].classList.add("ok");
      score(ok); pronStat("stress", ok);
      say(ph);
      fb(el, ok, `${syl.map((x, j) => j === idx ? `<b>${esc(x.toUpperCase())}</b>` : esc(x)).join("·")} ${spk(ph)} ${spk(ph, 1)}`);
      el.insertAdjacentHTML("beforeend", speakBlock(ph, { noTest: true }));
      cont();
    };
    box.appendChild(b);
  });
};
const ED = { t: ["/t/", "worked"], d: ["/d/", "played"], id: ["/ɪd/", "wanted"] };
R.ed = (st, el) => {
  const [w, s] = st.e;
  el.innerHTML = `<div class="tag">Terminaisons -ED</div><div class="word">${esc(w)} ${spk(w)}</div><div class="q" style="margin-top:14px">Le -ed se prononce…</div>`;
  const keys = ["t", "d", "id"];
  choices(el, keys.map(k => `<b>${ED[k][0]}</b> <span class="muted">comme ${ED[k][1]}</span>`), keys.indexOf(s), ok => {
    score(ok); pronStat("ed", ok);
    say(w);
    fb(el, ok, `<b>${esc(w)}</b> → ${ED[s][0]}<div class="hint">Règle : après t ou d → /ɪd/ (une syllabe en plus). Après un son sourd (p, k, f, s, sh, ch) → /t/. Sinon → /d/. Et jamais « é-de » !</div>`);
    cont();
  });
};
R.tricky = (st, el) => {
  const [w, how, tip] = st.k;
  el.innerHTML = `<div class="tag">Mot piégeux</div><div class="word">${esc(w)} ${spk(w)} ${spk(w, 1)}</div>
    <div class="fr">${esc(how)}</div><div class="def">${esc(tip)}</div>${speakBlock(w)}`;
  say(w);
  footer([{ label: "C'est bon", primary: true, fn: () => { done(5); pronStat("tricky", true); next(); } }]);
};
R.shadow = (st, el) => {
  const [t, focus] = st.s;
  el.innerHTML = `<div class="tag">Shadowing · ${esc(focus)}</div>
    <div class="q">${esc(t)}</div>
    <p class="hint">1. Écoute. 2. Répète en même temps que la voix, en copiant le rythme et la mélodie. 3. Enregistre-toi et compare.</p>
    ${speakBlock(t)}`;
  say(t);
  footer([{ label: "Phrase suivante", primary: true, fn: () => { done(5); next(); } }]);
};
R.talk = (st, el) => {
  const [prompt, words] = st.k;
  let left = 60;
  el.innerHTML = `<div class="tag">Parle 1 minute</div><div class="q">${esc(prompt)}</div>
    <p class="hint">Place ces expressions :</p>
    <div class="target">${words.map(w => `<label><input type="checkbox"> ${esc(w)}</label>`).join("")}</div>
    <div class="timer">1:00</div>
    <div class="speak" data-target="">
      <button class="btn primary" data-talk>${I.mic} Démarrer (60 s)</button>
      <div class="playback"></div><div class="result"></div>
    </div>
    <p class="hint">Astuce : pas de pause en français. Si un mot manque, contourne-le (« the thing you use to… »). Réécoute-toi et note un mot que tu as trop répété.</p>`;
  const btn = $("[data-talk]", el), block = $(".speak", el), tm = $(".timer", el);
  btn.removeAttribute("data-rec");
  btn.onclick = () => {
    const wasOn = !!REC;
    toggleRec(block, btn, () => { clearInterval(window._timer); tm.textContent = "Écoute-toi ↓"; });
    if (!wasOn) {
      left = 60;
      clearInterval(window._timer);
      window._timer = setInterval(() => {
        left--;
        tm.textContent = "0:" + String(Math.max(left, 0)).padStart(2, "0");
        if (left <= 0) { clearInterval(window._timer); if (REC) REC.mr.stop(); }
      }, 1000);
    }
  };
  footer([{ label: "Terminé", primary: true, fn: () => {
    const used = el.querySelectorAll(".target input:checked").length;
    S.talks = (S.talks || 0) + 1;
    done(10 + used * 5); next();
  } }]);
};

/* ---------- construction des séances ---------- */
function canGap(v) { const c = core(v.w); return c.length > 2 && v.ex.toLowerCase().includes(c.toLowerCase()); }
function reviewStep(v) {
  const types = ["recall", "mcq", "listen"];
  if (canGap(v)) types.push("gap", "gap");
  return { t: types[rand(types.length)], v };
}
function freshWords(pool, n) {
  const by = {};
  pool.filter(v => !S.srs[v.id]).forEach(v => (by[v.mod] = by[v.mod] || []).push(v));
  const groups = shuffle(Object.values(by));
  const out = [];
  let i = 0;
  while (out.length < n && groups.some(g => g.length)) { const g = groups[i++ % groups.length]; if (g.length) out.push(g.shift()); }
  return out;
}
function dueWords(pool, n) {
  const t = today();
  return pool.filter(v => S.srs[v.id] && S.srs[v.id].due <= t).sort((a, b) => S.srs[a.id].due.localeCompare(S.srs[b.id].due)).slice(0, n);
}
const dayIndex = () => Math.floor(Date.now() / 864e5);
function dailySteps() {
  const pool = VOCAB.filter(v => S.settings.modules.includes(v.mod));
  const due = dueWords(pool, 12);
  const fresh = freshWords(pool, S.settings.newPerDay);
  const steps = [];
  pick(D.pairs, 2).forEach(p => steps.push({ t: "pair", p }));
  fresh.forEach(v => steps.push({ t: "learn", v }));
  const mixed = [...due.map(reviewStep), ...pick(D.upgrades, 3).map(u => ({ t: "upgrade", u }))];
  steps.push(...shuffle(mixed));
  fresh.forEach(v => steps.push({ t: "mcq", v, check: true }));
  pick(D.stress, 2).forEach(s => steps.push({ t: "stress", s }));
  pick(D.ed, 2).forEach(e => steps.push({ t: "ed", e }));
  steps.push({ t: "tricky", k: pick(D.tricky, 1)[0] });
  steps.push({ t: "shadow", s: pick(D.sentences, 1)[0] });
  if (fresh[0]) steps.push({ t: "shadow", s: [fresh[0].ex, "phrase du jour"] });
  steps.push({ t: "talk", k: D.talks[dayIndex() % D.talks.length] });
  return steps;
}
const P = {
  learn: mod => {
    const pool = VOCAB.filter(v => v.mod === mod);
    const fresh = freshWords(pool, 5);
    if (!fresh.length) return P.quiz(mod);
    return [...fresh.map(v => ({ t: "learn", v })), ...shuffle(fresh).map(v => ({ t: "mcq", v, check: true }))];
  },
  quiz: mod => {
    const pool = VOCAB.filter(v => v.mod === mod);
    const seen = shuffle(pool.filter(v => S.srs[v.id])).sort((a, b) => S.srs[a.id].due.localeCompare(S.srs[b.id].due));
    const list = seen.length >= 10 ? seen.slice(0, 10) : [...seen, ...pick(pool.filter(v => !S.srs[v.id]), 10 - seen.length)];
    return shuffle(list).map(reviewStep);
  },
  upgrade: () => pick(D.upgrades, 10).map(u => ({ t: "upgrade", u })),
  pair: () => pick(D.pairs, 12).map(p => ({ t: "pair", p })),
  stress: () => pick(D.stress, 10).map(s => ({ t: "stress", s })),
  ed: () => pick(D.ed, 12).map(e => ({ t: "ed", e })),
  tricky: () => pick(D.tricky, 8).map(k => ({ t: "tricky", k })),
  shadow: () => pick(D.sentences, 6).map(s => ({ t: "shadow", s })),
  talk: () => pick(D.talks, 1).map(k => ({ t: "talk", k })),
};

/* ---------- écrans ---------- */
let TAB = "today";
const TABS = [["today", "Aujourd'hui", I.home], ["practice", "Exercices", I.dumb], ["lex", "Lexique", I.book], ["stats", "Progrès", I.chart]];
function renderTabs() {
  $("#tabs").innerHTML = TABS.map(([k, l, ic]) => `<button data-tab="${k}" class="${TAB === k ? "on" : ""}">${ic}${l}</button>`).join("");
  $("#tabs").querySelectorAll("button").forEach(b => b.onclick = () => { TAB = b.dataset.tab; window.scrollTo(0, 0); render(); });
}
function render() { renderTop(); renderTabs(); V[TAB]($("#app")); }
function renderTop() {
  const c = COURSES[COURSE];
  $("#top").innerHTML = `<button id="burger" class="iconbtn" aria-label="Menu">${I.menu}</button><button class="course" id="coursebtn">${c.flag} ${esc(c.name)} <span class="muted">▾</span></button>`;
  $("#burger").onclick = $("#coursebtn").onclick = openDrawer;
}
function openDrawer() {
  const d = $("#drawer");
  d.innerHTML = `<div class="scrim"></div><aside>
    <div class="dt">Fluent</div><div class="hint" style="margin:0 0 18px">Choisis ton cours</div>
    ${Object.entries(COURSES).map(([k, c]) => `<button class="course-opt ${k === COURSE ? "on" : ""}" data-c="${k}"><span class="flag">${c.flag}</span><span class="grow"><b>${esc(c.name)}</b><span class="hint" style="display:block;margin:2px 0 0">${esc(c.sub)}</span></span>${k === COURSE ? '<span style="color:var(--accent);font-weight:800">✓</span>' : ""}</button>`).join("")}
    <p class="hint" style="margin-top:18px">Chaque cours garde sa propre progression, sa série et ses réglages.</p></aside>`;
  requestAnimationFrame(() => d.classList.add("on"));
  const close = () => d.classList.remove("on");
  $(".scrim", d).onclick = close;
  d.querySelectorAll("[data-c]").forEach(b => b.onclick = () => {
    if (b.dataset.c === COURSE) return close();
    try { localStorage.setItem("fluent.course", b.dataset.c); } catch (e) {}
    speechSynthesis && speechSynthesis.cancel();
    location.reload();
  });
}
const V = {};
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const learned = () => Object.keys(S.srs).length;
const mastered = () => Object.values(S.srs).filter(c => c.b >= 4).length;

V.today = el => {
  const pool = VOCAB.filter(v => S.settings.modules.includes(v.mod));
  const due = dueWords(pool, 12).length;
  const fresh = Math.min(S.settings.newPerDay, pool.filter(v => !S.srs[v.id]).length);
  const d = S.days[today()] || {};
  const st = streak();
  const wotd = VOCAB[dayIndex() % VOCAB.length];
  const talk = D.talks[dayIndex() % D.talks.length];
  el.innerHTML = `
    <div class="row" style="justify-content:space-between"><div><div class="muted" style="font-size:14px">${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div><h1>${d.done ? "Séance faite ✓" : "Let's go."}</h1></div>
    <div class="pill" style="color:var(--accent)">${I.flame} ${st}</div></div>
    <div class="card hero" style="margin-top:14px">
      <div style="font-size:20px;font-weight:750">Séance du jour</div>
      <div class="muted" style="margin-top:4px">${d.done ? "Tu peux en refaire une pour aller plus loin." : "Environ 10 minutes : vocabulaire, prononciation, puis tu parles."}</div>
      <div class="stats">
        <div class="stat"><b>${due}</b><span>à revoir</span></div>
        <div class="stat"><b>${fresh}</b><span>nouveaux</span></div>
        <div class="stat"><b>${d.xp || 0}</b><span>XP aujourd'hui</span></div>
      </div>
      <button class="btn primary" id="go" style="margin-top:16px">${d.done ? "Refaire une séance" : "Commencer"}</button>
    </div>
    ${isStandalone() ? "" : `<div class="card"><b>Installer l'appli</b><div class="hint">iPhone : ouvre cette page dans Safari → bouton Partager → « Sur l'écran d'accueil ». Android : menu ⋮ de Chrome → « Installer l'application ».</div></div>`}
    <h2>Mot du jour</h2>
    <div class="card"><div class="row"><div class="grow"><div style="font-size:22px;font-weight:750">${esc(wotd.w)}</div><div class="fr" style="margin-top:2px;font-size:16px">${esc(wotd.fr)}</div></div>${spk(wotd.w)}</div>
      <div class="hint" style="font-style:italic">“${esc(wotd.ex)}”</div></div>
    <h2>Sujet du jour</h2>
    <div class="card"><div style="font-weight:650">${esc(talk[0])}</div><div class="hint">Avec : ${talk[1].map(esc).join(" · ")}</div>
      <button class="btn small" id="talk" style="margin-top:12px">${I.mic} Parler 1 minute</button></div>`;
  $("#go").onclick = () => startSession(dailySteps(), "Séance du jour", true);
  $("#talk").onclick = () => startSession([{ t: "talk", k: talk }], "Parler 1 minute");
};

V.practice = el => {
  const modRow = m => {
    const n = m.items.length, l = m.items.filter(it => S.srs[m.id + ":" + slug(it[0])]).length;
    return `<div class="item"><div class="grow"><div style="font-weight:650">${esc(m.name)}</div><div class="hint" style="margin-top:0">${esc(m.sub)} · ${l}/${n}</div><div class="bar"><i style="width:${l / n * 100}%"></i></div></div>
      <button class="btn small primary" data-p="learn" data-m="${m.id}">Apprendre</button><button class="btn small" data-p="quiz" data-m="${m.id}">Quiz</button></div>`;
  };
  const row = (k, t, s) => `<div class="item" data-p="${k}" style="cursor:pointer"><div class="grow"><div style="font-weight:650">${t}</div><div class="hint" style="margin-top:0">${s}</div></div><span class="muted">›</span></div>`;
  el.innerHTML = `<h1>Exercices</h1><p class="muted">Entraîne-toi librement, en plus de la séance du jour.</p>
    <h2>Vocabulaire</h2><div class="card list">${MODS.map(modRow).join("")}</div>
    <h2>Prononciation</h2><div class="card list">
      ${row("pair", "Paires minimales", "ship/sheep, think/sink, hat/at… entraîne ton oreille")}
      ${row("stress", "Accent tonique", "PHOtograph / phoTOgrapher")}
      ${row("ed", "Terminaisons -ED", "worked /t/, played /d/, wanted /ɪd/")}
      ${row("tricky", "Mots piégeux", "comfortable, athlete, Wednesday…")}
      ${row("shadow", "Shadowing & virelangues", "Répète, enregistre-toi, compare")}
    </div>
    <h2>Fluidité</h2><div class="card list">
      ${row("upgrade", "Dire autrement", "Arrête de dire very good, say, think…")}
      ${row("talk", "Parler 1 minute", "Un sujet, 3 expressions à placer, chrono")}
    </div>`;
  const titles = { learn: "Nouveaux mots", quiz: "Quiz", upgrade: "Dire autrement", pair: "Paires minimales", stress: "Accent tonique", ed: "Terminaisons -ED", tricky: "Mots piégeux", shadow: "Shadowing", talk: "Parler 1 minute" };
  el.querySelectorAll("[data-p]").forEach(b => b.onclick = e => {
    e.stopPropagation();
    const k = b.dataset.p;
    startSession(P[k](b.dataset.m), titles[k] + (b.dataset.m ? " · " + modName(b.dataset.m) : ""));
  });
};

let LEX = { q: "", f: "all" };
V.lex = el => {
  const chips = [["all", "Tout"], ...MODS.map(m => [m.id, m.name]), ["up", "Dire autrement"], ["tricky", "Mots piégeux"]];
  el.innerHTML = `<h1>Lexique</h1><input class="search" type="search" placeholder="Chercher (anglais ou français)" value="${esc(LEX.q)}">
    <div class="chips">${chips.map(([k, l]) => `<button class="chip ${LEX.f === k ? "on" : ""}" data-f="${k}">${esc(l)}</button>`).join("")}</div>
    <div id="lexlist" style="margin-top:8px"></div>`;
  const draw = () => {
    const q = LEX.q.trim().toLowerCase();
    const has = (...s) => !q || s.some(x => x.toLowerCase().includes(q));
    let html = "";
    if (LEX.f === "up") {
      html = D.upgrades.filter(u => has(u[0], ...u[1])).map(u => `<div class="lex"><div class="top"><div class="grow"><span class="muted">${esc(u[0])} →</span> <span class="w">${u[1].map(esc).join(", ")}</span></div>${spk(u[2])}</div><div class="hint" style="font-style:italic">“${esc(u[2])}”</div></div>`).join("");
    } else if (LEX.f === "tricky") {
      html = D.tricky.filter(k => has(k[0], k[2])).map(k => `<div class="lex"><div class="top"><div class="grow"><span class="w">${esc(k[0])}</span> <span class="fr" style="font-size:15px">${esc(k[1])}</span><div class="hint" style="margin-top:2px">${esc(k[2])}</div></div>${spk(k[0])}</div></div>`).join("");
    } else {
      html = VOCAB.filter(v => (LEX.f === "all" || v.mod === LEX.f) && has(v.w, v.fr, v.d)).map(v => {
        const c = S.srs[v.id];
        return `<div class="lex"><div class="top" data-open><span class="dot ${c ? (c.b >= 4 ? "m" : "l") : ""}"></span><div class="grow"><span class="w">${esc(v.w)}</span> <span class="muted">· ${esc(v.fr)}</span></div>${spk(v.w)}</div>
          <div class="more"><div>${esc(v.d)}</div>${exHtml(v)}</div></div>`;
      }).join("");
    }
    $("#lexlist").innerHTML = html || '<p class="muted">Aucun résultat.</p>';
    $("#lexlist").querySelectorAll("[data-open]").forEach(t => t.onclick = e => { if (!e.target.closest("[data-say]")) t.parentElement.classList.toggle("open"); });
  };
  $(".search", el).oninput = e => { LEX.q = e.target.value; draw(); };
  el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { LEX.f = b.dataset.f; V.lex(el); });
  draw();
};

let unitList = () => MODS.map(m => ({ name: m.name, ids: m.items.map(it => m.id + ":" + slug(it[0])) }));
let pronRows = () => [["pair", "Paires minimales"], ["stress", "Accent tonique"], ["ed", "Terminaisons -ED"], ["speak", "Tests au micro (≥ 65%)"]];
let SAMPLE = ["Hi! This is the voice you'll practice with.", "Let's work on your English.", "She took over down the stretch and sealed the win."];
V.stats = el => {
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const max = Math.max(30, ...days.map(d => (S.days[ymd(d)] || {}).xp || 0));
  const pr = k => { const p = S.pron[k]; return p && p.n ? Math.round(p.ok / p.n * 100) + "%" : "–"; };
  const totalXP = Object.values(S.days).reduce((a, d) => a + (d.xp || 0), 0);
  el.innerHTML = `<h1>Progrès</h1>
    <div class="card"><div class="row" style="justify-content:space-around;text-align:center">
      <div><div style="font-size:28px;font-weight:800;color:var(--accent)">${streak()}</div><div class="hint" style="margin:0">jours d'affilée</div></div>
      <div><div style="font-size:28px;font-weight:800">${learned()}</div><div class="hint" style="margin:0">mots vus</div></div>
      <div><div style="font-size:28px;font-weight:800;color:var(--ok)">${mastered()}</div><div class="hint" style="margin:0">maîtrisés</div></div>
    </div>
    <div class="week">${days.map(d => { const x = (S.days[ymd(d)] || {}).xp || 0; return `<div><i style="height:${x / max * 70}px"></i>${d.toLocaleDateString("fr-FR", { weekday: "narrow" })}</div>`; }).join("")}</div>
    <div class="hint center">${totalXP} XP au total · ${S.talks || 0} prises de parole</div></div>
    <h2>${COURSE === "ko" ? "Leçons" : "Modules"}</h2><div class="card">${unitList().map(u => {
      const ids = u.ids;
      const l = ids.filter(i => S.srs[i]).length, ms = ids.filter(i => S.srs[i] && S.srs[i].b >= 4).length;
      return `<div style="margin-bottom:12px"><div class="row"><span class="grow">${esc(u.name)}</span><span class="muted" style="font-size:14px">${ms} maîtrisés · ${l}/${ids.length}</span></div><div class="bar"><i style="width:${l / ids.length * 100}%"></i></div></div>`;
    }).join("")}<div class="hint">Un mot est « maîtrisé » après 4 bonnes réponses espacées dans le temps.</div></div>
    <h2>${COURSE === "ko" ? "Réussite par exercice" : "Prononciation (taux de réussite)"}</h2><div class="card list">
      ${pronRows().map(([k, l]) => `<div class="item"><span class="grow">${l}</span><b>${pr(k)}</b></div>`).join("")}
    </div>
    <h2>Réglages</h2><div class="card">
      <div class="set"><span>Voix</span><select id="voice"><option value="">Automatique</option>${VOICES.map(v => `<option value="${esc(v.voiceURI)}" ${S.settings.voice === v.voiceURI ? "selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("")}</select></div>
      <div class="set"><span>Vitesse de la voix</span><input id="rate" type="range" min="0.6" max="1.2" step="0.05" value="${S.settings.rate}"></div>
      <div class="set"><span>Nouveaux mots par séance</span><select id="npd">${[3, 6, 10, 15].map(n => `<option ${S.settings.newPerDay === n ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      ${COURSE === "ko" ? `<label class="set"><span>Afficher la romanisation</span><input type="checkbox" class="toggle" id="rom" ${S.settings.rom ? "checked" : ""}></label>` : `<div style="padding:12px 0 4px">Modules dans la séance du jour</div>
      ${MODS.map(m => `<label class="set"><span>${esc(m.name)}</span><input type="checkbox" class="toggle" data-mod="${m.id}" ${S.settings.modules.includes(m.id) ? "checked" : ""}></label>`).join("")}`}
      <div class="row" style="margin-top:14px"><button class="btn small" id="testv">${I.spk} Tester la voix</button><button class="btn small" id="exp">Sauvegarder</button><button class="btn small" id="imp">Restaurer</button></div>
      <div class="hint">Ta progression est stockée sur ce téléphone. « Sauvegarder » copie un code à garder dans tes notes, « Restaurer » le recharge.</div>
    </div>
    <p class="hint center" style="margin-top:20px">Fluent · fait par Claude pour toi</p>`;
  $("#voice").onchange = e => { S.settings.voice = e.target.value; save(); say(SAMPLE[0]); };
  $("#rate").onchange = e => { S.settings.rate = +e.target.value; save(); say(SAMPLE[1]); };
  if ($("#rom")) $("#rom").onchange = e => { S.settings.rom = e.target.checked; save(); };
  $("#npd").onchange = e => { S.settings.newPerDay = +e.target.value; save(); };
  el.querySelectorAll("[data-mod]").forEach(c => c.onchange = () => {
    const on = [...el.querySelectorAll("[data-mod]:checked")].map(x => x.dataset.mod);
    if (!on.length) { c.checked = true; return; }
    S.settings.modules = on; save();
  });
  $("#testv").onclick = () => say(SAMPLE[2]);
  $("#exp").onclick = async () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    try { await navigator.clipboard.writeText(code); alert("Code copié. Colle-le dans tes notes pour le garder."); }
    catch (e) { prompt("Copie ce code :", code); }
  };
  $("#imp").onclick = () => {
    const code = prompt("Colle ton code de sauvegarde :");
    if (!code) return;
    try { S = Object.assign(defaults(), JSON.parse(decodeURIComponent(escape(atob(code.trim()))))); save(); render(); alert("Progression restaurée."); }
    catch (e) { alert("Code invalide."); }
  };
};

/* ---------- démarrage ---------- */
function boot() {
  if (COURSE === "ko" && window.initKorean) initKorean();
  render();
}
if ("speechSynthesis" in window) setTimeout(() => { loadVoices(); if (TAB === "stats") render(); }, 800);
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
