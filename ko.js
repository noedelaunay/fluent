"use strict";
// Cours de coréen : s'appuie sur le moteur de app.js (session, choix, voix, micro, révisions espacées)
function initKorean() {
  const K = window.DATA_KO;
  const LJ = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", VJ = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const BASIC_L = "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ", BASIC_V = "ㅏㅓㅗㅜㅡㅣㅑㅕㅛㅠㅐㅔ";
  const decomp = ch => { const c = ch.charCodeAt(0) - 0xAC00; return c < 0 || c > 11171 ? null : { l: Math.floor(c / 588), v: Math.floor((c % 588) / 28), t: c % 28 }; };
  const comp = (l, v) => String.fromCharCode(0xAC00 + (l * 21 + v) * 28);
  const sylls = s => s.replace(/[^가-힣]/g, "").split("");
  const CONFUSE = [["애", "에"], ["얘", "예"], ["왜", "외", "웨"]];
  const confusable = (a, b) => CONFUSE.some(g => g.includes(a) && g.includes(b));

  /* ----- éléments ----- */
  const ITEMS = [], UNITS = [];
  K.hangul.forEach(h => {
    const u = { id: h.id, name: h.name, sub: h.sub, kind: "hg", items: [] };
    h.items.forEach(([jamo, ko, rom, tip]) => { const it = { id: "h:" + h.id + ":" + ko, kind: "hg", unit: h.id, jamo, ko, rom, tip, fr: tip }; u.items.push(it); ITEMS.push(it); });
    UNITS.push(u);
  });
  K.units.forEach(u0 => {
    const u = { id: u0.id, name: u0.name, sub: u0.sub, kind: "voc", items: [] };
    u0.items.forEach(([ko, rom, fr, ex, exFr]) => { const it = { id: "v:" + u0.id + ":" + ko, kind: "voc", unit: u0.id, ko, rom, fr, ex, exFr }; u.items.push(it); ITEMS.push(it); });
    UNITS.push(u);
  });
  const G = { id: "gram", name: "Grammaire", sub: "Les structures de base, pas à pas", kind: "gram", items: [] };
  K.grammar.forEach((g, i) => { const it = { id: "g:" + i, kind: "gram", unit: "gram", ko: g[0], fr: g[1], ex: g[2], exRom: g[3], exFr: g[4], quiz: g[5] }; G.items.push(it); ITEMS.push(it); });
  UNITS.push(G);
  const PATH = K.path.flatMap(t => /^G\d+$/.test(t) ? [G.items[+t.slice(1) - 1]] : (UNITS.find(u => u.id === t) || { items: [] }).items);
  const unitOf = id => UNITS.find(u => u.id === id) || G;
  const VOC = ITEMS.filter(i => i.kind === "voc");
  const seen = it => !!S.srs[it.id];
  const canCompose = it => it.kind === "hg" && it.ko.length === 1 && (d => d && d.t === 0)(decomp(it.ko));
  const canBuild = it => it.kind === "voc" && sylls(it.ko).length >= 2;
  const sentence = it => it.ex && it.ex.trim().split(/\s+/).length >= 3;
  const romH = (it, force) => (force || S.settings.rom) && it.rom ? `<div class="rom">${esc(it.rom)}</div>` : "";
  const ko = s => `<span class="ko">${esc(s)}</span>`;
  const sameUnit = (it, n, f, ok = () => true) => {
    let pool = unitOf(it.unit).items.filter(x => x !== it && f(x) !== f(it) && ok(x));
    if (pool.length < n) pool = pool.concat(ITEMS.filter(x => x.kind === it.kind && x.unit !== it.unit && f(x) !== f(it) && ok(x)));
    const out = [];
    shuffle(pool).forEach(x => { if (out.length < n && !out.includes(f(x))) out.push(f(x)); });
    return out;
  };
  function again(st) {
    const it = st.it;
    if (it && !SES.retried.has(it.id)) { SES.retried.add(it.id); SES.steps.push({ ...checkStep(it), again: true }); }
  }
  const exBox = (k, fr) => `<div class="ex"><span><span class="ko" style="font-style:normal;font-size:19px">${esc(k)}</span><br><span class="muted" style="font-size:15px">${esc(fr)}</span></span>${spk(k)}</div>`;

  /* ----- exercices ----- */
  R.klearn = (st, el) => {
    const it = st.it, u = unitOf(it.unit);
    if (it.kind === "hg") {
      const word = it.jamo === it.ko || it.ko.length > 1;
      el.innerHTML = `<div class="tag">Nouveau · ${esc(u.name)}</div>
        ${word ? `<div class="jamo ko" style="font-size:64px">${esc(it.ko)}</div>` : `<div class="jamo ko">${esc(it.jamo)}</div><div class="center muted">dans la syllabe</div><div class="jamo ko" style="font-size:56px">${esc(it.ko)}</div>`}
        <div class="center" style="margin:6px 0">${spk(it.ko)} ${spk(it.ko, 1)}</div>
        <div class="center fr">${esc(it.rom)}</div>
        <div class="def center">${esc(it.tip)}</div>
        ${speakBlock(it.ko)}`;
    } else if (it.kind === "voc") {
      el.innerHTML = `<div class="tag">Nouveau mot · ${esc(u.name)}</div>
        <div class="word ko">${esc(it.ko)} ${spk(it.ko)} ${spk(it.ko, 1)}</div>${romH(it, true)}
        <div class="fr">${esc(it.fr)}</div>
        ${exBox(it.ex, it.exFr)}
        ${speakBlock(it.ko)}`;
    } else {
      el.innerHTML = `<div class="tag">Grammaire</div>
        <div class="q ko">${esc(it.ko)}</div><div class="def">${esc(it.fr)}</div>
        ${exBox(it.ex, it.exFr)}<div class="rom" style="margin-top:6px">${esc(it.exRom)}</div>
        ${speakBlock(it.ex)}`;
    }
    say(it.kind === "gram" ? it.ex : it.ko);
    footer([{ label: "Compris", primary: true, fn: () => { if (!seen(it)) grade(it.id, true); done(5); next(); } }]);
  };
  R.hread = (st, el) => {
    const it = st.it;
    const opts = shuffle([it.rom, ...sameUnit(it, 3, x => x.rom)]);
    el.innerHTML = `<div class="tag">Lis le hangeul</div><div class="jamo ko" style="font-size:${it.ko.length > 1 ? 60 : 88}px">${esc(it.ko)}</div><div class="q center" style="font-size:18px">Comment ça se lit ?</div>`;
    choices(el, opts.map(esc), opts.indexOf(it.rom), ok => {
      if (!st.check || !ok) grade(it.id, ok); score(ok); pronStat("hread", ok); if (!ok) again(st);
      say(it.ko);
      fb(el, ok, `<b class="ko">${esc(it.ko)}</b> = <b>${esc(it.rom)}</b> ${spk(it.ko)}<div class="hint">${esc(it.tip)}</div>`);
      cont();
    }, "grid");
  };
  R.hlisten = (st, el) => {
    const it = st.it;
    const opts = shuffle([it.ko, ...sameUnit(it, 3, x => x.ko, x => !confusable(x.ko, it.ko))]);
    el.innerHTML = `<div class="tag">Écoute</div><div class="q">Quelle syllabe entends-tu ?</div>
      <div class="center" style="margin:10px 0 22px"><button class="iconbtn" style="width:84px;height:84px" data-say="${enc(it.ko)}">${I.spk}</button> <button class="iconbtn" data-say="${enc(it.ko)}" data-slow="1" style="font-size:13px;font-weight:700">lent</button></div>`;
    say(it.ko);
    choices(el, opts.map(ko), opts.indexOf(it.ko), ok => {
      if (!st.check || !ok) grade(it.id, ok); score(ok); pronStat("hlisten", ok); if (!ok) again(st);
      fb(el, ok, `C'était <b class="ko">${esc(it.ko)}</b> (${esc(it.rom)}) ${spk(it.ko)}`);
      cont();
    }, "grid");
  };
  R.hcompose = (st, el) => {
    const it = st.it, d = decomp(it.ko);
    const Ls = shuffle([LJ[d.l], ...pick(BASIC_L.split("").filter(c => c !== LJ[d.l]), 3)]);
    const Vs = shuffle([VJ[d.v], ...pick(BASIC_V.split("").filter(c => c !== VJ[d.v] && !confusable(comp(d.l, VJ.indexOf(c)), it.ko)), 3)]);
    let sl = null, sv = null, fin = false;
    el.innerHTML = `<div class="tag">Écris la syllabe</div><div class="q">Compose « ${esc(it.rom)} » ${spk(it.ko)}</div>
      <div class="answer ko" id="ans">?</div>
      <p class="hint center">Consonne de départ</p><div class="tiles ko" id="tl"></div>
      <p class="hint center">Voyelle</p><div class="tiles ko" id="tv"></div>`;
    const upd = () => {
      $("#ans").textContent = sl != null && sv != null ? comp(LJ.indexOf(sl), VJ.indexOf(sv)) : (sl || "") + (sv || "") || "?";
      el.querySelectorAll(".tile").forEach(b => b.classList.toggle("on", b.textContent === (b.parentElement.id === "tl" ? sl : sv)));
      el.querySelectorAll(".tile").forEach(b => b.style.borderColor = b.classList.contains("on") ? "var(--accent)" : "");
      if (sl != null && sv != null) check();
    };
    const mk = (box, arr, set) => arr.forEach(c => { const b = document.createElement("button"); b.className = "tile"; b.textContent = c; b.onclick = () => { if (fin) return; set(c); upd(); }; $(box, el).appendChild(b); });
    mk("#tl", Ls, c => sl = c); mk("#tv", Vs, c => sv = c);
    const check = () => {
      fin = true;
      const got = $("#ans").textContent, ok = got === it.ko;
      $("#ans").classList.add(ok ? "ok" : "bad");
      grade(it.id, ok); score(ok); pronStat("hcompose", ok);
      say(it.ko);
      fb(el, ok, ok ? `Parfait : <b class="ko">${esc(it.ko)}</b> = ${esc(LJ[d.l])} + ${esc(VJ[d.v])}` : `C'était <b class="ko">${esc(it.ko)}</b> = ${esc(LJ[d.l])} + ${esc(VJ[d.v])}. Toi : <span class="ko">${esc(got)}</span>`);
      cont();
    };
  };
  R.kmeaning = (st, el) => {
    const it = st.it;
    const opts = shuffle([it.fr, ...sameUnit(it, 3, x => x.fr)]);
    el.innerHTML = `<div class="tag">${st.check ? "Vérification" : "Que veut dire…"} · ${esc(unitOf(it.unit).name)}</div><div class="word ko">${esc(it.ko)} ${spk(it.ko)}</div>${romH(it)}<div style="height:16px"></div>`;
    say(it.ko);
    choices(el, opts.map(esc), opts.indexOf(it.fr), ok => {
      if (!st.check || !ok) grade(it.id, ok); score(ok); if (!ok) again(st);
      fb(el, ok, `<b class="ko">${esc(it.ko)}</b> (${esc(it.rom)}) = ${esc(it.fr)}`);
      el.insertAdjacentHTML("beforeend", exBox(it.ex, it.exFr));
      cont();
    });
  };
  R.kreverse = (st, el) => {
    const it = st.it;
    const opts = shuffle([it.ko, ...sameUnit(it, 3, x => x.ko)]);
    const rom = k => { const x = ITEMS.find(i => i.ko === k); return S.settings.rom && x ? `<div class="rom" style="font-size:14px">${esc(x.rom)}</div>` : ""; };
    el.innerHTML = `<div class="tag">Comment dit-on… · ${esc(unitOf(it.unit).name)}</div><div class="q">${esc(it.fr)}</div>`;
    choices(el, opts.map(k => ko(k) + rom(k)), opts.indexOf(it.ko), ok => {
      grade(it.id, ok); score(ok); if (!ok) again(st);
      say(it.ko);
      fb(el, ok, `<b class="ko">${esc(it.ko)}</b> (${esc(it.rom)}) ${spk(it.ko)}`);
      cont();
    });
  };
  R.klisten = (st, el) => {
    const it = st.it;
    const opts = shuffle([it.fr, ...sameUnit(it, 3, x => x.fr)]);
    el.innerHTML = `<div class="tag">Écoute · ${esc(unitOf(it.unit).name)}</div><div class="q">Qu'est-ce que tu entends ?</div>
      <div class="center" style="margin:10px 0 22px"><button class="iconbtn" style="width:84px;height:84px" data-say="${enc(it.ko)}">${I.spk}</button> <button class="iconbtn" data-say="${enc(it.ko)}" data-slow="1" style="font-size:13px;font-weight:700">lent</button></div>`;
    say(it.ko);
    choices(el, opts.map(esc), opts.indexOf(it.fr), ok => {
      grade(it.id, ok); score(ok); if (!ok) again(st);
      fb(el, ok, `<b class="ko">${esc(it.ko)}</b> (${esc(it.rom)}) = ${esc(it.fr)}`);
      cont();
    });
  };
  // exercice à tuiles : écrire un mot (syllabes) ou ordonner une phrase (mots)
  function tiles(el, target, extra, sep, onDone) {
    const pieces = shuffle([...target, ...extra]);
    const ans = [];
    el.insertAdjacentHTML("beforeend", `<div class="answer ko" id="ans"></div><div class="tiles ko" id="tt"></div>`);
    const box = $("#tt", el), A = $("#ans", el);
    const draw = () => {
      A.innerHTML = ans.length ? ans.map((p, k) => `<button class="tile" data-k="${k}" style="font-size:22px;padding:6px 10px">${esc(pieces[p])}</button>`).join(sep ? "" : "") : '<span class="muted" style="font-size:15px;font-weight:500">Touche les tuiles dans l\'ordre</span>';
      box.querySelectorAll(".tile").forEach((b, i) => b.classList.toggle("used", ans.includes(i)));
      A.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { if (A.dataset.done) return; ans.splice(+b.dataset.k, 1); draw(); });
    };
    pieces.forEach((p, i) => { const b = document.createElement("button"); b.className = "tile"; b.textContent = p; b.onclick = () => { if (A.dataset.done || ans.includes(i)) return; ans.push(i); draw(); if (ans.length === target.length) check(); }; box.appendChild(b); });
    const check = () => {
      A.dataset.done = 1;
      const got = ans.map(i => pieces[i]).join(sep), ok = got === target.join(sep);
      A.classList.add(ok ? "ok" : "bad");
      onDone(ok, got);
    };
    draw();
  }
  R.kbuild = (st, el) => {
    const it = st.it, t = sylls(it.ko);
    const extra = pick([...new Set(VOC.flatMap(x => sylls(x.ko)))].filter(s => !t.includes(s)), 3);
    el.innerHTML = `<div class="tag">Écris le mot</div><div class="q">${esc(it.fr)} ${spk(it.ko)}</div>${romH(it)}`;
    say(it.ko);
    tiles(el, t, extra, "", (ok, got) => {
      grade(it.id, ok); score(ok); pronStat("kbuild", ok); if (!ok) again(st);
      say(it.ko);
      fb(el, ok, ok ? `Parfait : <b class="ko">${esc(it.ko)}</b>` : `C'était <b class="ko">${esc(it.ko)}</b> (${esc(it.rom)})`);
      cont();
    });
  };
  R.korder = (st, el) => {
    const [k, fr] = st.s, words = k.trim().split(/\s+/);
    el.innerHTML = `<div class="tag">Construis la phrase</div><div class="q">${esc(fr)} ${spk(k)}</div><p class="hint">Rappel : en coréen, le verbe vient à la fin.</p>`;
    tiles(el, words, [], " ", ok => {
      score(ok); pronStat("korder", ok);
      say(k);
      fb(el, ok, `<b class="ko">${esc(k)}</b> ${spk(k)} ${spk(k, 1)}`);
      el.insertAdjacentHTML("beforeend", speakBlock(k));
      cont();
    });
  };
  R.gquiz = (st, el) => {
    const it = st.it, [q, opts, c, fr] = it.quiz;
    const order = shuffle(opts.map((o, i) => i));
    const full = q.replace("___", opts[c]);
    el.innerHTML = `<div class="tag">Grammaire · ${esc(it.ko)}</div><div class="q ko" style="font-size:26px">${esc(q).replace("___", '<span style="color:var(--accent)">___</span>')}</div><div class="def muted">${esc(fr)}</div><div style="height:16px"></div>`;
    choices(el, order.map(i => ko(opts[i])), order.indexOf(c), ok => {
      if (!st.check || !ok) grade(it.id, ok); score(ok); pronStat("gquiz", ok); if (!ok) again(st);
      say(full);
      fb(el, ok, `<b class="ko">${esc(full)}</b> ${spk(full)}<div class="hint">${esc(it.fr)}</div>`);
      cont();
    }, "grid");
  };
  R.kshadow = (st, el) => {
    const [k, fr] = st.s;
    el.innerHTML = `<div class="tag">Répète</div><div class="q ko" style="font-size:28px">${esc(k)}</div><div class="def muted">${esc(fr)}</div>
      <p class="hint">Écoute, puis répète en copiant la mélodie. Enregistre-toi pour comparer.</p>${speakBlock(k)}`;
    say(k);
    footer([{ label: "Suivant", primary: true, fn: () => { done(5); next(); } }]);
  };

  /* ----- séances ----- */
  function checkStep(it) { return { t: it.kind === "hg" ? (rand(2) ? "hread" : "hlisten") : it.kind === "gram" ? "gquiz" : rand(2) ? "kmeaning" : "klisten", it, check: true }; }
  function reviewStep(it) {
    if (it.kind === "hg") { const t = ["hread", "hlisten"]; if (canCompose(it)) t.push("hcompose"); return { t: t[rand(t.length)], it }; }
    if (it.kind === "gram") return rand(3) ? { t: "gquiz", it } : { t: "korder", s: [it.ex, it.exFr] };
    const t = ["kmeaning", "kreverse", "klisten"]; if (canBuild(it)) t.push("kbuild", "kbuild");
    return { t: t[rand(t.length)], it };
  }
  const due = n => { const t = today(); return ITEMS.filter(i => S.srs[i.id] && S.srs[i.id].due <= t).sort((a, b) => S.srs[a.id].due.localeCompare(S.srs[b.id].due)).slice(0, n); };
  const fresh = n => PATH.filter(i => !seen(i)).slice(0, n);
  function daily() {
    const f = fresh(S.settings.newPerDay), d = due(12), steps = [];
    f.forEach(it => steps.push({ t: "klearn", it }));
    steps.push(...shuffle(d.map(reviewStep)));
    steps.push(...shuffle(f.map(checkStep)));
    const hg = ITEMS.filter(i => seen(i) && canCompose(i));
    if (hg.length) steps.push({ t: "hcompose", it: pick(hg, 1)[0] });
    const kv = VOC.filter(seen);
    const b = kv.filter(canBuild); if (b.length) steps.push({ t: "kbuild", it: pick(b, 1)[0] });
    const sv = [...kv.filter(sentence).map(i => [i.ex, i.exFr]), ...G.items.filter(seen).map(i => [i.ex, i.exFr])];
    pick(sv, 2).forEach(s => steps.push({ t: "korder", s }));
    if (sv.length) steps.push({ t: "kshadow", s: pick(sv, 1)[0] });
    return steps;
  }
  const pool = (list, n) => { const s = list.filter(seen); return s.length >= 4 ? pick(s, n) : pick(list, n); };
  const KP = {
    learn: u => { const f = unitOf(u).items.filter(i => !seen(i)).slice(0, 5); return f.length ? [...f.map(it => ({ t: "klearn", it })), ...shuffle(f).map(checkStep)] : KP.quiz(u); },
    quiz: u => { const items = unitOf(u).items, s = items.filter(seen); return shuffle(s.length >= 6 ? pick(s, 10) : pick(items, 10)).map(reviewStep); },
    hread: () => pool(ITEMS.filter(i => i.kind === "hg"), 10).map(it => ({ t: "hread", it })),
    hlisten: () => pool(ITEMS.filter(i => i.kind === "hg"), 10).map(it => ({ t: "hlisten", it })),
    hcompose: () => pool(ITEMS.filter(canCompose), 8).map(it => ({ t: "hcompose", it })),
    kbuild: () => pool(VOC.filter(canBuild), 8).map(it => ({ t: "kbuild", it })),
    korder: () => pool(VOC.filter(sentence), 6).map(it => ({ t: "korder", s: [it.ex, it.exFr] })),
    kshadow: () => pool(VOC.filter(sentence), 6).map(it => ({ t: "kshadow", s: [it.ex, it.exFr] })),
  };

  /* ----- écrans ----- */
  const dayIdx = () => Math.floor(Date.now() / 864e5);
  V.today = el => {
    const f = fresh(S.settings.newPerDay), dn = due(12).length, d = S.days[today()] || {};
    const nextU = f[0] ? unitOf(f[0].unit).name : "Tout le parcours est vu, place aux révisions !";
    const done = PATH.filter(seen).length;
    const kv = VOC.filter(seen), w = (kv.length ? kv : VOC)[dayIdx() % (kv.length || VOC.length)];
    el.innerHTML = `
      <div class="row" style="justify-content:space-between"><div><div class="muted" style="font-size:14px">${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div><h1 class="ko">${d.done ? "Séance faite ✓" : "시작해요!"}</h1>${d.done ? "" : '<div class="muted" style="font-size:13px">sijakaeyo : on commence !</div>'}</div>
      <div class="pill" style="color:var(--accent)">${I.flame} ${streak()}</div></div>
      <div class="card hero" style="margin-top:14px">
        <div style="font-size:20px;font-weight:750">Séance du jour</div>
        <div class="muted" style="margin-top:4px">Prochaine étape : <b>${esc(nextU)}</b></div>
        <div class="stats">
          <div class="stat"><b>${dn}</b><span>à revoir</span></div>
          <div class="stat"><b>${f.length}</b><span>nouveaux</span></div>
          <div class="stat"><b>${d.xp || 0}</b><span>XP aujourd'hui</span></div>
        </div>
        <div style="margin-top:12px;font-size:13px">Parcours : ${done}/${PATH.length}</div><div class="bar" style="background:rgba(255,255,255,.25)"><i style="width:${done / PATH.length * 100}%;background:#fff"></i></div>
        <button class="btn primary" id="go" style="margin-top:16px">${d.done ? "Refaire une séance" : "Commencer"}</button>
      </div>
      ${isStandalone() ? "" : `<div class="card"><b>Installer l'appli</b><div class="hint">iPhone : Safari → Partager → « Sur l'écran d'accueil ». Android : menu ⋮ de Chrome → « Installer l'application ».</div></div>`}
      <h2>Mot du jour</h2>
      <div class="card"><div class="row"><div class="grow"><div class="ko" style="font-size:26px;font-weight:750">${esc(w.ko)}</div><div class="rom" style="margin:0">${esc(w.rom)}</div><div class="fr" style="margin-top:2px;font-size:16px">${esc(w.fr)}</div></div>${spk(w.ko)}</div>
        <div class="hint"><span class="ko">${esc(w.ex)}</span> · ${esc(w.exFr)}</div></div>
      <h2>Le parcours</h2>
      <div class="card"><div class="hint" style="margin:0">Tu commences par l'alphabet (le hangeul, qui s'apprend en quelques jours), puis les mots et la grammaire arrivent petit à petit. Chaque jour : de nouveaux éléments, les révisions, de l'écoute, de l'écriture et de la parole.</div></div>`;
    $("#go").onclick = () => startSession(daily(), "Séance du jour", true);
  };
  V.practice = el => {
    const uRow = u => {
      const n = u.items.length, l = u.items.filter(seen).length;
      return `<div class="item"><div class="grow"><div style="font-weight:650">${esc(u.name)}</div><div class="hint" style="margin-top:0">${l}/${n}</div><div class="bar"><i style="width:${l / n * 100}%"></i></div></div>
        <button class="btn small primary" data-p="learn" data-u="${u.id}">Apprendre</button><button class="btn small" data-p="quiz" data-u="${u.id}">Quiz</button></div>`;
    };
    const row = (k, t, s) => `<div class="item" data-p="${k}" style="cursor:pointer"><div class="grow"><div style="font-weight:650">${t}</div><div class="hint" style="margin-top:0">${s}</div></div><span class="muted">›</span></div>`;
    el.innerHTML = `<h1>Exercices</h1><p class="muted">Entraîne-toi librement, en plus de la séance du jour.</p>
      <h2>Compétences</h2><div class="card list">
        ${row("hread", "Lire le hangeul", "Une syllabe → sa prononciation")}
        ${row("hlisten", "Écouter le hangeul", "Un son → la bonne syllabe")}
        ${row("hcompose", "Composer des syllabes", "Consonne + voyelle = syllabe")}
        ${row("kbuild", "Écrire des mots", "Assemble les syllabes")}
        ${row("korder", "Construire des phrases", "Remets les mots dans l'ordre")}
        ${row("kshadow", "Répéter à voix haute", "Écoute, répète, enregistre-toi")}
      </div>
      <h2>Hangeul</h2><div class="card list">${UNITS.filter(u => u.kind === "hg").map(uRow).join("")}</div>
      <h2>Vocabulaire</h2><div class="card list">${UNITS.filter(u => u.kind === "voc").map(uRow).join("")}</div>
      <h2>Grammaire</h2><div class="card list">${uRow(G)}</div>`;
    const titles = { learn: "Apprendre", quiz: "Quiz", hread: "Lire le hangeul", hlisten: "Écouter le hangeul", hcompose: "Composer des syllabes", kbuild: "Écrire des mots", korder: "Construire des phrases", kshadow: "Répéter" };
    el.querySelectorAll("[data-p]").forEach(b => b.onclick = e => {
      e.stopPropagation();
      const k = b.dataset.p, u = b.dataset.u;
      startSession(KP[k](u), titles[k] + (u ? " · " + unitOf(u).name : ""));
    });
  };
  let LX = { q: "", f: "hg" };
  V.lex = el => {
    const chips = [["hg", "Hangeul"], ["all", "Tous les mots"], ...UNITS.filter(u => u.kind === "voc").map(u => [u.id, u.name]), ["gram", "Grammaire"]];
    el.innerHTML = `<h1>Lexique</h1><input class="search" type="search" placeholder="Chercher (coréen, romanisation, français)" value="${esc(LX.q)}">
      <div class="chips">${chips.map(([k, l]) => `<button class="chip ${LX.f === k ? "on" : ""}" data-f="${k}">${esc(l)}</button>`).join("")}</div>
      <div id="lexlist" style="margin-top:12px"></div>`;
    const draw = () => {
      const q = LX.q.trim().toLowerCase();
      const has = (...s) => !q || s.some(x => x && x.toLowerCase().includes(q));
      let html = "";
      if (LX.f === "hg") {
        const letters = ITEMS.filter(i => i.kind === "hg" && i.jamo !== i.ko && i.ko.length === 1 && has(i.jamo, i.ko, i.rom));
        const uniq = []; letters.forEach(i => { if (!uniq.some(u => u.jamo === i.jamo)) uniq.push(i); });
        html = `<p class="hint">Touche une lettre pour l'entendre.</p><div class="hgrid">${uniq.map(i => `<button data-say="${enc(i.ko)}"><b class="ko">${esc(i.jamo)}</b><span>${esc(i.ko)} · ${esc(i.rom)}</span></button>`).join("")}</div>`;
      } else if (LX.f === "gram") {
        html = G.items.filter(g => has(g.ko, g.fr, g.ex, g.exFr)).map(g => `<div class="lex open"><div class="top"><div class="grow"><span class="w ko">${esc(g.ko)}</span></div></div><div class="more"><div>${esc(g.fr)}</div>${exBox(g.ex, g.exFr)}</div></div>`).join("");
      } else {
        html = VOC.filter(v => (LX.f === "all" || v.unit === LX.f) && has(v.ko, v.rom, v.fr)).map(v => {
          const c = S.srs[v.id];
          return `<div class="lex"><div class="top" data-open><span class="dot ${c ? (c.b >= 4 ? "m" : "l") : ""}"></span><div class="grow"><span class="w ko">${esc(v.ko)}</span> <span class="muted">${esc(v.rom)}</span><div style="font-size:15px">${esc(v.fr)}</div></div>${spk(v.ko)}</div>
            <div class="more">${exBox(v.ex, v.exFr)}</div></div>`;
        }).join("");
      }
      $("#lexlist").innerHTML = html || '<p class="muted">Aucun résultat.</p>';
      $("#lexlist").querySelectorAll("[data-open]").forEach(t => t.onclick = e => { if (!e.target.closest("[data-say]")) t.parentElement.classList.toggle("open"); });
    };
    $(".search", el).oninput = e => { LX.q = e.target.value; draw(); };
    el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { LX.f = b.dataset.f; V.lex(el); });
    draw();
  };
  unitList = () => UNITS.map(u => ({ name: u.name, ids: u.items.map(i => i.id) }));
  pronRows = () => [["hread", "Lire le hangeul"], ["hlisten", "Écouter le hangeul"], ["hcompose", "Composer des syllabes"], ["kbuild", "Écrire des mots"], ["korder", "Construire des phrases"], ["gquiz", "Grammaire"], ["speak", "Tests au micro (≥ 65%)"]];
  SAMPLE = ["안녕하세요! 같이 한국어를 공부해요.", "천천히 말해 볼게요.", "오늘도 파이팅!"];
  window._KO = { ITEMS, UNITS, PATH, daily, KP, reviewStep, checkStep };
}
