// Krieg: a HEMA longsword card game, played inside Posta hut against an AI master of another school.
// Rules: "Krieg A HEMA Longsword Card Game — Rules" (Cass, 2026-12-02); cards, guards and schools in data/krieg.js.
// Your fencer is your Armoury fencer (garb, weapon and all); the opponent wears their school's dress.
// Not built (yet): the optional afterblow, mastery tiers, Call It, Translate, the Codex and the lesson ladder.
(function () {
  const K = window.KRIEG; if (!K) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k, def) { try { const v = localStorage.getItem("so." + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem("so." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  const ALL = Object.fromEntries(window.GUARDS.map((g) => [g.id, g]));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sfx = (k) => { try { window.Sfx && Sfx.enabled !== false && Sfx[k] && Sfx[k](); } catch (e) { /* no audio */ } };
  const reduced = () => { const s = store.get("settings", {}); return s.reducedMotion != null ? !!s.reducedMotion : matchMedia("(prefers-reduced-motion: reduce)").matches; };
  const opts = Object.assign({ school: "liechtenauer", foe: "random", hints: true }, store.get("krieg", {}));
  const saveOpts = () => store.set("krieg", opts);

  // ---------- rules helpers ----------
  const FAM_OF = {}; for (const s of Object.values(K.SCHOOLS)) Object.assign(FAM_OF, s.mat, s.endOnly);
  const famOf = (gid) => FAM_OF[gid];
  const famName = (f) => (K.FAMILIES[f] ? K.FAMILIES[f].name : "—");
  const gName = (gid) => (ALL[gid] || {}).name || gid || "—";
  const CUTS = new Set(["desc", "rise", "horiz"]);
  const isCut = (line) => CUTS.has(line);
  const MASTER = new Set(["zornhau", "zwerchhau", "krumphau", "schielhau", "scheitelhau"]);
  const STEPS = ["", "The attack", "The remedy", "The counter-remedy", "The counter-counter-remedy"];
  const stepName = (n) => STEPS[Math.max(1, Math.min(n, 4))];
  const orList = (a) => (a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " or " + a[a.length - 1]);
  const andList = (a) => (a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
  const opposite = (side) => (side === "left" ? "right" : "left");
  // which historical plays score for which school (rules p. 13)
  const PLAY_SCHOOLS = { versetzen: ["liechtenauer", "meyer"], zwerch: ["liechtenauer", "meyer"], nachreisen: ["liechtenauer", "meyer"],
    kronhau: ["meyer"], prellhau: ["meyer"], colpo: ["fiore"], thrust: ["fiore"], counter: ["liechtenauer", "meyer", "fiore"] };
  const LINE_LOWER = { desc: "descending cut", rise: "rising cut", horiz: "horizontal cut", thrust: "thrust" };

  // text for a card's From, Answers and end guard (shown on every card)
  function fromGuards(d, school) {
    if (d.line === "foot") return [];
    const S = K.SCHOOLS[school], fams = d.from === "any" ? null : d.from;
    const ids = Object.keys(Object.assign({}, S.mat, S.endOnly)).filter((gid) => !fams || fams.includes(famOf(gid)) || (d.fromGuards || []).includes(gid));
    return ids;
  }
  function fromText(d) {
    if (d.line === "foot") return "Played when attacked";
    if (d.answerOnly) return "Answer only · from any guard";
    if (d.from === "any") return "Any guard";
    return andList(d.from.map(famName)) + ((d.fromGuards || []).length ? " and " + d.fromGuards.map(gName).join(", ") : "");
  }
  function answersText(d) {
    if (d.line === "feint") return "None (a feint)";
    const parts = (d.answers || []).map((a) => {
      if (typeof a === "string") return K.LINES[a];
      if (a.lower) return "Any attack at a lower opening";
      if (a.punish) return "A guard change, an overextended recovery or a withdrawal";
      if (a.donna) return "Any cut, only from Posta di Donna";
      if (a.thrustFrom) return "Thrust from " + orList(a.thrustFrom.map(famName));
      return "";
    });
    const s = parts.length ? parts.join("; ") : "None";
    return d.requires ? s + " (needs " + orList(d.requires.map(famName)) + ")" : s;
  }
  // "It answers any thrust." — for the missed-answer lessons
  function answersPhrase(d) {
    if (d.line === "foot") return "It steps off the line of any cut or thrust.";
    const parts = (d.answers || []).map((a) => typeof a === "string" ? "a " + LINE_LOWER[a] : a.lower ? "any attack at a lower opening"
      : a.punish ? "a guard change, a recovery or a withdrawal" : a.donna ? "any cut, from Posta di Donna" : a.thrustFrom ? "a thrust from " + orList(a.thrustFrom.map((f) => famName(f).toLowerCase())) : "");
    return "It answers " + orList(parts) + ".";
  }
  const endFam = (d) => d.end || K.END_OF[d.line];
  function endText(d, school) {
    if (d.line === "foot") return "Your guard stays";
    if (d.line === "feint") return "As announced";
    const f = endFam(d); return gName(K.SCHOOLS[school].end[f]) + " (" + famName(f) + ")";
  }

  // ---------- players and the bout ----------
  let G = null; // the bout
  const other = (p) => (p === G.me ? G.ai : G.me);
  const who = (p) => (p === G.me ? "You" : p.S.name);
  const whose = (p) => (p === G.me ? "your" : "their");
  function makePlayer(key, school) {
    const deck = []; let n = 0;
    for (const d of K.DECKS[school]) for (let i = 0; i < d.n; i++) deck.push({ uid: key + n++, d });
    return { key, school, S: K.SCHOOLS[school], deck: shuffle(deck), hand: [], discard: [], guard: null, score: 0,
      parryUsed: false, changes: 0, over: false, through: false };
  }
  function draw(p, n) {
    for (let i = 0; i < n; i++) {
      if (!p.deck.length) { if (!p.discard.length) return; p.deck = shuffle(p.discard); p.discard = []; }
      p.hand.push(p.deck.pop());
    }
  }
  const refill = (p) => draw(p, Math.max(0, K.HAND - p.hand.length));
  const spend = (p, c) => { p.hand = p.hand.filter((x) => x !== c); p.discard.push(c); };

  // can p throw this card as an attack from where they stand?
  function canThrow(p, d, gid = p.guard) {
    if (p.over || d.line === "foot" || d.answerOnly) return false;
    if (d.from === "any") return true;
    return d.from.includes(famOf(gid)) || (d.fromGuards || []).includes(gid);
  }
  // does the card answer this line at all (ignoring guard and Broken)?
  function answersLine(p, d, pend) {
    if (p.school === "fiore" && p.guard === "posta_di_donna" && isCut(d.line) && isCut(pend.line)) return true; // Posta di Donna covers all blows
    return (d.answers || []).some((a) => (typeof a === "string" && a === pend.line) || (a.lower && pend.target === "lower")
      || (a.donna && a.donna.includes(pend.line) && p.guard === "posta_di_donna")
      || (a.thrustFrom && pend.line === "thrust" && a.thrustFrom.includes(famOf(pend.by.guard))));
  }
  // why p can't answer the pending attack with this card ("" = it can)
  function answerProblem(p, d, pend) {
    if (d.line === "foot") return "";
    if (d.line === "feint") return "A feint can't answer an attack.";
    if (pend.broken) return d.tech === pend.tech ? "" : `You are Broken: only a card naming ${pend.name}, a void or a parry can answer.`;
    if (!answersLine(p, d, pend)) return `${d.name} doesn't answer a ${LINE_LOWER[pend.line] || pend.line}.`;
    if (d.requires && !d.requires.includes(famOf(p.guard))) return `${d.name} needs ${orList(d.requires.map(famName))}. You are in ${gName(p.guard)} (${famName(famOf(p.guard))}).`;
    return "";
  }
  const canAnswer = (p, d, pend) => d.line !== "foot" && !answerProblem(p, d, pend);
  const canPunish = (p, d) => !!G.punish && G.punish.against === other(p) && (d.answers || []).some((a) => a.punish);

  function setGuard(p, d) {
    let f = endFam(d);
    if (p.through && p.school === "meyer" && isCut(d.line)) f = "longpoint"; // Meyer: through the guards
    p.through = false;
    p.guard = p.S.end[f] || p.guard;
  }
  function newPending(p, d, o) {
    const foe = other(p);
    const pend = Object.assign({ by: p, d, name: d.name, tech: d.tech, line: d.line, target: d.target === "any" ? "upper" : d.target,
      side: Math.random() < 0.5 ? "left" : "right", step: 1, breaks: d.breaks || [], plays: [] }, o);
    pend.broken = pend.breaks.includes(famOf(foe.guard));
    if (pend.broken && MASTER.has(d.tech)) pend.plays.push("versetzen");
    return pend;
  }
  const targetText = (pend, toMe) => pend.target === "hands" ? (toMe ? "your hands" : "their hands")
    : `${toMe ? "your" : "their"} ${pend.target} ${pend.side}`;

  // ---------- log ----------
  function log(text, cls) { G.log.push({ ex: G.exchange, text, cls: cls || "" }); G.msg = text; }

  // ---------- actions (every one ends the turn unless it says otherwise) ----------
  function attack(p, c, o = {}) {
    const d = c.d, foe = other(p);
    spend(p, c); G.punish = null; G.withdrawing = null;
    let pend;
    if (o.feintAs) {
      const a = o.feintAs;
      pend = newPending(p, a, { feint: true, real: d, follow: d.follow || { line: "thrust", target: "upper" } });
      setGuard(p, a);
      log(p === G.me ? `You feint with ${d.name}, shown as ${a.name} → ${targetText(pend, false)}.` : `${who(p)}: ${a.name} → ${targetText(pend, true)}.`, "atk");
    } else {
      pend = newPending(p, d, { target: d.target === "any" ? o.target || "upper" : d.target });
      setGuard(p, d);
      log(`${who(p)}: ${d.name} → ${targetText(pend, foe === G.me)}.`, "atk");
    }
    if (G.leader === p && !G.leaderAttacked) { G.leaderAttacked = true; pend.vorBonus = true; }
    if (pend.broken) log(`${d.name === pend.name ? pend.name : pend.name} breaks ${famName(famOf(foe.guard))}: ${foe === G.me ? "you are" : "they are"} Broken.`, "brk");
    G.vor = p; G.pending = pend;
    strike(p, o.feintAs ? o.feintAs.tech : d.tech);
    pass(foe);
  }
  // the defender is fooled by a feint, or answers a Prellhau with a cut: the attacker's next blow comes at once
  function followUp(pend) {
    const f = pend.follow;
    return { by: pend.by, d: pend.real, name: pend.real.name + " follow-up", tech: pend.real.tech + ":follow", line: f.line, target: f.target,
      side: opposite(pend.side), step: pend.step, breaks: [], broken: false, plays: [], vorBonus: pend.vorBonus, follow: null };
  }
  function answer(p, c) {
    const pend = G.pending, d = c.d, foe = pend.by;
    spend(p, c); G.punish = null;
    if (pend.feint) {
      log(`It was a feint: ${pend.real.name}! ${d.name} is wasted, and the follow-up comes at ${targetText({ target: pend.follow.target, side: opposite(pend.side) }, p === G.me)}.`, "feint");
      G.pending = followUp(pend); strike(foe, pend.real.tech); return pass(p);
    }
    if (pend.d.rebound && !pend.reboundStrike && isCut(d.line)) {
      log(`${d.name} meets the Prellhau's flat and is cancelled: it rebounds to ${targetText({ target: "upper", side: opposite(pend.side) }, p === G.me)}!`, "feint");
      G.pending = { by: foe, d: pend.d, name: "Prellhau rebound", tech: "prellhau:rebound", line: "desc", target: "upper", side: opposite(pend.side),
        step: pend.step, breaks: [], broken: false, plays: ["prellhau"], vorBonus: pend.vorBonus, reboundStrike: true };
      strike(foe, "prellhau"); return pass(p);
    }
    const np = newPending(p, d, { target: d.target === "any" ? "upper" : d.target, side: opposite(pend.side), step: pend.step + 1 });
    if (d.tech === "zwerchhau" && pend.tech === "zwerchhau") np.plays.push("zwerch");
    if (d.tech === "kronhau" && pend.line === "desc") np.plays.push("kronhau");
    if (d.tech === "colpo_di_villano" && pend.line === "desc") np.plays.push("colpo");
    if ((d.tech === "scambiar_di_punta" || d.tech === "rompere_di_punta") && pend.line === "thrust") np.plays.push("thrust");
    setGuard(p, d);
    log(`${who(p)} answer${p === G.me ? "" : "s"} with ${d.name} (${stepName(np.step).replace("The ", "the ")}) → ${targetText(np, foe === G.me)}.`, "ans");
    if (np.broken) log(`${d.name} breaks ${famName(famOf(foe.guard))}: ${foe === G.me ? "you are" : "they are"} Broken.`, "brk");
    G.vor = p; G.pending = np; sfx("clash");
    strike(p, d.tech);
    pass(foe);
  }
  function voidIt(p, c) {
    const pend = G.pending, foe = pend.by;
    if (p === G.me) noteMissed(p, pend, "void");
    spend(p, c); G.punish = null;
    foe.over = true; G.pending = null; G.vor = p;
    log(`${who(p)} step${p === G.me ? "" : "s"} off the line (${c.d.name}): ${pend.feint ? "the feint fizzles and " : ""}${pend.name} finds nothing. ${foe === G.me ? "You are" : "They are"} overextended.`, "void");
    strike(p, c.d.tech);
    pass(foe);
  }
  function parry(p) {
    const pend = G.pending, foe = pend.by;
    if (p === G.me) noteMissed(p, pend, "parry");
    p.parryUsed = true; G.pending = null; G.punish = null; draw(foe, 1); G.vor = foe;
    log(`${who(p)} parr${p === G.me ? "y" : "ies"} ${pend.feint ? "the feint" : pend.name}. ${who(foe)} keep${foe === G.me ? "" : "s"} the Vor and draw${foe === G.me ? "" : "s"} a card.`, "parry");
    sfx("clash");
    pass(foe);
  }
  function counter(p, c) { // uncovered counter: both blows land
    const pend = G.pending, foe = pend.by, d = c.d;
    if (p === G.me) noteMissed(p, pend, "counter");
    spend(p, c); setGuard(p, d); strike(p, d.tech); G.punish = null;
    if (pend.feint) { // the feint was no blow: the counter lands clean
      log(`${who(p)} read the feint and strike${p === G.me ? "" : "s"} into it with ${d.name}!`, "feint");
      return land(newPending(p, d, { target: d.target === "any" ? "upper" : d.target, step: pend.step + 1 }));
    }
    G.doubles++;
    log(`Double hit: ${pend.name} and ${d.name} both land. Nobody scores.`, "dbl");
    endExchange({ double: true, text: `Double hit: ${pend.name} and ${d.name}. The sources warn against striking without cover.` });
  }
  function takeHit(p) {
    const pend = G.pending;
    if (pend.feint) {
      log(`${who(p)} hold${p === G.me ? "" : "s"} still: it was a feint (${pend.real.name}), so no damage — but the follow-up comes!`, "feint");
      G.pending = followUp(pend); strike(pend.by, pend.real.tech); return pass(p);
    }
    if (p === G.me) noteMissed(p, pend, "hit");
    land(pend);
  }
  function changeGuard(p, gid) {
    p.changes++; p.guard = gid; G.punish = { against: p, kind: "guard change" };
    log(`${who(p)} change${p === G.me ? "" : "s"} guard to ${gName(gid)}.`, "guard");
    settle(p);
    pass(other(p));
  }
  function recover(p, gid) {
    p.over = false; p.guard = gid; G.punish = { against: p, kind: "recovery" };
    log(`${who(p)} recover${p === G.me ? "" : "s"} into ${gName(gid)}.`, "guard");
    settle(p);
    pass(other(p));
  }
  function withdraw(p) {
    const foe = other(p);
    log(`${who(p)} withdraw${p === G.me ? "" : "s"}.`, "guard");
    if (foe.hand.some((c) => (c.d.answers || []).some((a) => a.punish))) { G.punish = { against: p, kind: "withdrawal" }; G.withdrawing = p; return pass(foe); }
    endExchange({ withdraw: true, text: `${who(p)} withdrew. No score.` });
  }
  function letGo(p) { const w = G.withdrawing; G.withdrawing = null; G.punish = null; endExchange({ withdraw: true, text: `${who(w)} withdrew. No score.` }); }
  function punish(p, c) {
    const d = c.d, victim = G.punish.against, kind = G.punish.kind;
    spend(p, c); G.punish = null; G.withdrawing = null;
    const pend = newPending(p, d, { target: "upper", plays: ["nachreisen"] });
    setGuard(p, d);
    log(`${who(p)} chase${p === G.me ? "" : "s"} the ${kind} with ${d.name} → ${targetText(pend, victim === G.me)}.`, "atk");
    G.vor = p; G.pending = pend; strike(p, d.tech);
    pass(victim);
  }
  function land(pend) {
    const p = pend.by, foe = other(p), parts = [];
    let pts = pend.target === "upper" ? 2 : 1;
    parts.push(`${pend.target === "upper" ? "Upper opening" : pend.target === "hands" ? "Hands" : "Lower opening"} ${pts}`);
    if (pend.line === "thrust") { pts++; parts.push("Thrust +1"); }
    if (p.school === "liechtenauer" && pend.vorBonus && G.leader === p) { pts++; parts.push("Vor +1"); }
    if (p.school === "fiore" && pend.step === 2) { pts++; parts.push("Remedy master +1"); }
    const plays = pend.plays.slice(); if (pend.step === 3) plays.push("counter");
    for (const k of new Set(plays)) if (PLAY_SCHOOLS[k].includes(p.school)) { pts++; parts.push(K.PLAYS[k].name + " +1"); (G.plays[p.key] = G.plays[p.key] || []).push(k); }
    p.score += pts; sfx("thud");
    log(`${pend.name} lands on ${targetText(pend, foe === G.me)}: ${who(p)} score${p === G.me ? "" : "s"} ${pts}.`, p === G.me ? "win" : "loss");
    hitFlash(foe);
    endExchange({ winner: p, pts, parts, pend, text: `${pend.name} lands on ${targetText(pend, foe === G.me)}.` });
  }

  // ---------- missed answers (rules p. 14): taking a hit, parrying or countering while holding a legal answer ----------
  function noteMissed(p, pend, how) {
    if (pend.feint || how === "void") return;
    const notes = [];
    for (const c of p.hand) {
      const d = c.d;
      if (d.line === "foot" && how !== "parry") notes.push(`You held ${d.name}. ${answersPhrase(d)}`);
      else if (d.line !== "foot" && d.line !== "feint" && !answerProblem(p, d, pend)) notes.push(`You held ${d.name}. ${answersPhrase(d)} ${d.lesson}`);
      else if (d.requires && !pend.broken && answersLine(p, d, pend) && !d.requires.includes(famOf(p.guard)))
        notes.push(`${d.name} needs ${orList(d.requires.map(famName))}. Your guard, ${gName(p.guard)}, is ${famName(famOf(p.guard))}.`);
    }
    for (const n of new Set(notes)) G.missed.push({ ex: G.exchange, against: pend.name, text: n });
  }

  // ---------- turn flow ----------
  function pass(p) {
    G.turn = p; G.busy = true;
    render();
    const wait = G.auto ? 0 : reduced() ? 250 : 950;
    clearTimeout(G.timer);
    G.timer = setTimeout(() => { G.busy = false; if (G.phase !== "play") return; render(); if (G.turn === G.ai || G.auto) aiTurn(G.turn); }, wait);
  }
  function startExchange() {
    G.exchange++; G.pending = null; G.punish = null; G.withdrawing = null; G.vor = null; G.leaderAttacked = false;
    for (const p of [G.me, G.ai]) { refill(p); p.parryUsed = false; p.changes = 0; p.over = false; p.through = false; p.guard = null; }
    G.phase = "guard"; G.result = null;
    log(`Exchange ${G.exchange}: ${G.leader === G.me ? "you lead" : G.ai.S.name + " leads"}.`, "ex");
    rest(G.me); rest(G.ai);
    render();
    if (G.auto) { G.me.guard = aiGuard(G.me); G.ai.guard = aiGuard(G.ai); settle(G.me); settle(G.ai); return guardsTaken(); }
    // the player isn't asked: they take the guard with the most cards in hand to throw (see bestGuard)
    if (G.leader === G.me) takeBestGuard("lead");
    else G.timer = setTimeout(() => { G.ai.guard = aiGuard(G.ai); settle(G.ai); log(`${G.ai.S.name} takes ${gName(G.ai.guard)}.`, "guard"); render(); takeBestGuard("follow"); }, reduced() ? 200 : 700);
  }
  // The opening guard for p: the most cards in hand that can be thrown from it; ties go to the guard that lets more
  // answer cards be used (their "needs" families), then to the school's own order of guards.
  function bestGuard(p) {
    const free = Object.assign({}, p, { over: false });
    let best = null, bs = -1;
    for (const g of Object.keys(p.S.mat)) {
      const f = famOf(g);
      const throws = p.hand.filter((c) => canThrow(free, c.d, g)).length;
      const ready = p.hand.filter((c) => c.d.requires && c.d.requires.includes(f)).length;
      const sc = throws * 10 + ready;
      if (sc > bs) { bs = sc; best = g; }
    }
    return best;
  }
  function takeBestGuard(why) {
    const p = G.me, g = bestGuard(p);
    const n = p.hand.filter((c) => canThrow(Object.assign({}, p, { over: false }), c.d, g)).length;
    p.guard = g; settle(p); sfx("quill");
    log(`You take ${gName(g)} (${n} card${n === 1 ? "" : "s"} to throw).`, "guard");
    if (why === "lead") { render(); G.timer = setTimeout(() => { G.ai.guard = aiGuard(G.ai); settle(G.ai); log(`${G.ai.S.name} takes ${gName(G.ai.guard)}.`, "guard"); guardsTaken(); }, reduced() ? 200 : 700); }
    else guardsTaken();
  }
  function guardsTaken() {
    G.phase = "play"; G.turn = G.leader;
    log(`${G.leader === G.me ? "You act" : G.ai.S.name + " acts"} first.`, "ex");
    pass(G.leader);
  }
  function endExchange(r) {
    G.phase = "result"; G.pending = null; G.result = r; clearTimeout(G.timer);
    G.timeline.push({ ex: G.exchange, text: r.text, parts: r.parts || [], winner: r.winner ? r.winner.key : null, double: !!r.double, score: [G.me.score, G.ai.score] });
    if (G.me.score >= K.WIN || G.ai.score >= K.WIN || G.doubles >= K.MAX_DOUBLES) G.over = true;
    render();
    if (G.auto) { if (G.over) { G.phase = "over"; G.auto(G); } else setTimeout(nextExchange, 0); }
  }
  function nextExchange() {
    if (G.over) return debrief();
    G.leader = other(G.leader);
    startExchange();
  }

  // ---------- the AI master ----------
  function aiGuard(p, exclude) {
    const foe = other(p);
    let best = null, bestScore = -1e9;
    for (const gid of Object.keys(p.S.mat)) {
      if (gid === exclude) continue;
      let s = Math.random() * 0.8;
      for (const c of p.hand) if (canThrow(Object.assign({}, p, { over: false }), c.d, gid)) s += 1 + (c.d.breaks && foe.guard && c.d.breaks.includes(famOf(foe.guard)) ? 1.5 : 0);
      if (p.school === "fiore" && gid === "posta_di_donna") s += 1.6; // all seven blows, and covers them
      if (famOf(gid) === "lowrear") s += 0.3; // can't be broken
      if (s > bestScore) { bestScore = s; best = gid; }
    }
    return best || Object.keys(p.S.mat)[0];
  }
  function attackValue(p, d, foe) {
    let v = Math.random() * 0.6;
    if (d.breaks && d.breaks.includes(famOf(foe.guard))) v += 3;
    if (d.target === "upper" || d.target === "any") v += 1;
    if (d.line === "thrust") v += 0.8;
    if (d.rebound) v += 0.6;
    return v;
  }
  function aiTurn(p = G && G.ai) {
    if (!G || G.phase !== "play" || G.turn !== p || G.busy) return;
    const foe = other(p), pend = G.pending;
    const chasers = p.hand.filter((c) => canPunish(p, c.d));
    if (G.withdrawing === foe) return chasers.length ? punish(p, chasers[0]) : letGo(p);
    if (pend && pend.by === foe) {
      const answers = p.hand.filter((c) => canAnswer(p, c.d, pend));
      if (answers.length && Math.random() < 0.93) {
        let best = answers[0], bv = -1e9;
        for (const c of answers) {
          let v = Math.random() * 0.5; const d = c.d;
          if (d.breaks && d.breaks.includes(famOf(foe.guard))) v += 3;
          if (d.target === "upper") v += 1;
          if (d.line === "thrust") v += 0.6;
          if ((d.tech === "zwerchhau" && pend.tech === "zwerchhau") || (d.tech === "kronhau" && pend.line === "desc") || (d.tech === "colpo_di_villano" && pend.line === "desc")
            || ((d.tech === "scambiar_di_punta" || d.tech === "rompere_di_punta") && pend.line === "thrust")) v += 1.5;
          if ((d.answers || []).some((a) => a.punish)) v -= 2;
          if (v > bv) { bv = v; best = c; }
        }
        if (p.school === "meyer" && isCut(best.d.line) && endFam(best.d) === "low" && Math.random() < 0.5) p.through = true;
        return answer(p, best);
      }
      const voids = p.hand.filter((c) => c.d.line === "foot");
      if (voids.length && (pend.target === "upper" || Math.random() < 0.5)) return voidIt(p, voids[0]);
      if (!p.parryUsed && (pend.target === "upper" || pend.line === "thrust" || Math.random() < 0.6)) return parry(p);
      return takeHit(p);
    }
    if (p.over) return recover(p, aiGuard(p));
    if (chasers.length && Math.random() < 0.9) return punish(p, chasers[0]);
    const attacks = p.hand.filter((c) => canThrow(p, c.d));
    const feints = attacks.filter((c) => c.d.line === "feint");
    const real = attacks.filter((c) => c.d.line !== "feint");
    // Fiore in Posta Longa: any Punta may be played as a feint
    const longaFeint = p.school === "fiore" && p.guard === "posta_longa" ? p.hand.filter((c) => c.d.tech === "punta") : [];
    if ((feints.length || longaFeint.length) && Math.random() < (real.length ? 0.25 : 0.8)) {
      const shown = announceable(p);
      if (shown.length) {
        let a = shown[0], av = -1e9; for (const d of shown) { const v = attackValue(p, d, foe); if (v > av) { av = v; a = d; } }
        return attack(p, feints[0] || longaFeint[0], { feintAs: a });
      }
    }
    if (real.length) {
      let best = real[0], bv = -1e9; for (const c of real) { const v = attackValue(p, c.d, foe); if (v > bv) { bv = v; best = c; } }
      if (p.school === "meyer" && isCut(best.d.line) && endFam(best.d) === "low" && Math.random() < 0.5) p.through = true;
      return attack(p, best, { target: "upper" });
    }
    if (p.changes < K.MAX_CHANGES) {
      const gid = aiGuard(p, p.guard);
      if (gid !== p.guard && p.hand.some((c) => canThrow(p, c.d, gid))) return changeGuard(p, gid);
    }
    return withdraw(p);
  }
  // the strikes a feint may be announced as: any strike of the school you could legally throw from your guard
  function announceable(p) {
    const seen = new Set(), out = [];
    for (const d of K.DECKS[p.school]) if (!seen.has(d.tech) && d.line !== "feint" && canThrow(p, d)) { seen.add(d.tech); out.push(d); }
    return out;
  }

  // ---------- pictures: your Armoury fencer, or the opponent in their school's dress ----------
  let thumbFig = null, dressed = null, figMe = null, figAi = null;
  const art = new Map();
  function record() { const all = store.get("players", {}), name = store.get("player", ""); return Object.assign({ xp: 0 }, all[name] || {}); }
  function dress(fig, side) {
    if (side === "me") { try { window.Armoury.showFencer(fig, record()); } catch (e) { window.Armoury.showFencer(fig, {}); } }
    else { fig.setSword(null); fig.setAccent(G.ai.S.color); fig.setLook(G.aiLook); }
  }
  const techPose = (tech) => window.guardPose(ALL["krieg_" + tech], "right", 0);
  function guardPoseOf(gid) {
    const g = ALL[gid]; if (!g) return window.Fencer3D.REST;
    return window.guardPose(g, K.GUARD_SIDE[gid] || (window.sidesUsedOf ? window.sidesUsedOf(g) : ["right"])[0], 0);
  }
  function picture(side, kind, id) {
    const key = side + "|" + kind + "|" + id + "|" + G.seed;
    if (art.has(key)) return art.get(key);
    if (!thumbFig) thumbFig = window.Fencer3D.makeFigure(document.createElement("div"), "#a3261d", { preserve: true, size: [240, 280] });
    if (dressed !== side + G.seed) { dress(thumbFig, side); dressed = side + G.seed; }
    const p = kind === "tech" ? techPose(id) : guardPoseOf(id);
    thumbFig.setFocus(null); thumbFig.set(p); thumbFig.setView(p.view != null ? p.view : 25); thumbFig.render();
    const src = thumbFig.canvas.toDataURL("image/png");
    art.set(key, src); return src;
  }
  // the two fencers on the piste: you on the left, the opponent on the right (their canvas is mirrored to face you)
  const STAGE_VIEW = 28;
  function stageFigs() {
    if (!figMe) figMe = window.Fencer3D.makeFigure($("#kg-fig-me"), "#a3261d");
    if (!figAi) figAi = window.Fencer3D.makeFigure($("#kg-fig-ai"), "#1f4e8c");
    dress(figMe, "me"); dress(figAi, "ai");
    figMe.setView(STAGE_VIEW); figAi.setView(STAGE_VIEW);
  }
  const figOf = (p) => (p === G.me ? figMe : figAi);
  function rest(p) { const f = figOf(p); if (!f) return; f.set(window.Armoury.stancePose("at_ease")); f.setView(STAGE_VIEW); f.render(); }
  function settle(p) {
    const f = figOf(p); if (!f || !p.guard) return;
    const to = guardPoseOf(p.guard);
    if (reduced()) { f.set(to); f.render(); } else f.animateTo(to, 420);
  }
  function strike(p, tech) {
    const f = figOf(p); if (!f) return;
    const hit = techPose(tech.split(":")[0]), end = p.guard ? guardPoseOf(p.guard) : null;
    if (reduced() || !end) { f.set(end || hit); f.render(); return; }
    f.animateTo(hit, 260, () => { clearTimeout(f._kgT); f._kgT = setTimeout(() => f.animateTo(end, 420), 420); });
  }
  function hitFlash(p) {
    const el = p === G.me ? $("#kg-side-me") : $("#kg-side-ai"); if (!el || reduced()) return;
    el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit");
  }

  // ---------- drawing the screen ----------
  const LINE_CLS = { desc: "l-desc", rise: "l-rise", horiz: "l-horiz", thrust: "l-thrust", feint: "l-feint", foot: "l-foot" };
  function cardHTML(d, side, o = {}) {
    const school = d.school, chips = fromGuards(d, school);
    const fromHTML = d.line === "foot" ? `<span class="kc-any">When attacked</span>` : d.answerOnly ? `<span class="kc-any">Answer only</span>`
      : d.from === "any" ? `<span class="kc-any">Any guard</span>` : chips.map((g) => `<span class="kc-g">${esc(gName(g))}</span>`).join("");
    return `<div class="kc-line ${LINE_CLS[d.line]}">${esc(K.LINES[d.line])}</div>
      <img class="kc-art" alt="" src="${picture(side, "tech", d.tech)}">
      <div class="kc-name">${esc(d.name)}<small>${esc(d.en)}</small></div>
      <div class="kc-row"><i>From</i>${fromHTML}</div>
      <div class="kc-row"><i>Answers</i><span>${esc(answersText(d))}</span></div>
      <div class="kc-row"><i>Ends</i><span class="kc-end">${esc(endText(d, school))}</span></div>
      ${d.breaks ? `<div class="kc-row kc-brk"><i>Breaks</i><span>${esc(andList(d.breaks.map(famName)))}</span></div>` : ""}` + (o.full ? `
      <div class="kc-row"><i>Result</i><span>${esc(d.result)}</span></div>
      <p class="kc-lesson">${esc(d.lesson)}</p>` : "");
  }
  function plate(p) {
    const me = p === G.me, badges = [];
    if (G.vor === p) badges.push(`<span class="kg-vor" title="Holds the Vor">Vor</span>`);
    if (G.leader === p) badges.push(`<span class="kg-b">Leader</span>`);
    if (p.over) badges.push(`<span class="kg-b warn">Overextended</span>`);
    if (G.pending && G.pending.by !== p && G.pending.broken) badges.push(`<span class="kg-b warn">Broken</span>`);
    badges.push(`<span class="kg-b${p.parryUsed ? " spent" : ""}">Parry${p.parryUsed ? " used" : ""}</span>`);
    badges.push(`<span class="kg-b">Changes ${K.MAX_CHANGES - p.changes}</span>`);
    return `<div class="kg-who" style="color:${me ? "var(--ink)" : p.S.color}">${me ? esc(store.get("player", "") || "You") + " · " : ""}${esc(p.S.name)}</div>
      <div class="kg-guard">${p.guard ? esc(gName(p.guard)) + `<small>${esc(famName(famOf(p.guard)))}</small>` : "<small>no guard yet</small>"}</div>
      <div class="kg-badges">${badges.join("")}</div>`;
  }
  function render() {
    if (!G) return;
    $("#kg-me-score").textContent = G.me.score; $("#kg-ai-score").textContent = G.ai.score;
    $("#kg-ai-name").textContent = G.ai.S.name;
    $("#kg-doubles").innerHTML = Array.from({ length: K.MAX_DOUBLES }, (_, i) => `<i class="${i < G.doubles ? "on" : ""}"></i>`).join("");
    $("#kg-doubles").title = `Double hits: ${G.doubles} of ${K.MAX_DOUBLES}`;
    $("#kg-ex").textContent = "Exchange " + G.exchange;
    $("#kg-plate-me").innerHTML = plate(G.me); $("#kg-plate-ai").innerHTML = plate(G.ai);
    $("#kg-side-me").classList.toggle("turn", G.phase === "play" && G.turn === G.me);
    $("#kg-side-ai").classList.toggle("turn", G.phase === "play" && G.turn === G.ai);
    renderTable(); renderActions(); renderHand();
  }
  function renderTable() {
    const t = $("#kg-table"), pend = G.pending;
    if (G.phase === "result") {
      const r = G.result, mine = r.winner === G.me;
      const missed = G.missed.filter((m) => m.ex === G.exchange);
      t.innerHTML = `<div class="kg-res ${r.double ? "dbl" : r.winner ? (mine ? "win" : "loss") : ""}">
        <b>${r.double ? "Double hit" : r.winner ? (mine ? "You score " + r.pts : G.ai.S.name + " scores " + r.pts) : "Withdrawn"}</b>
        <p>${esc(r.text)}</p>${r.parts ? `<p class="kg-parts">${r.parts.map(esc).join(" · ")}</p>` : ""}
        ${missed.length ? `<div class="kg-missed"><i>Missed answer</i>${missed.map((m) => `<p>${esc(m.text)}</p>`).join("")}</div>` : ""}
        <button class="big" id="kg-next">${G.over ? "The verdict" : "Next exchange"}</button></div>`;
      $("#kg-next").onclick = () => { sfx("quill"); nextExchange(); };
      return;
    }
    if (pend) {
      const toMe = pend.by === G.ai, shown = pend.feint && !toMe ? pend.real : pend.d;
      const label = pend.feint && !toMe ? `${esc(pend.real.name)} <small>(feint, shown as ${esc(pend.name)})</small>` : esc(pend.name);
      t.innerHTML = `<button class="kg-pend" id="kg-pend"><img alt="" src="${picture(toMe ? "ai" : "me", "tech", (pend.feint && toMe ? pend.d : shown).tech)}">
        <span><small>${esc(stepName(pend.step))} · ${toMe ? esc(G.ai.S.name) : "You"}</small><b>${label}</b>
        <em>${esc(K.LINES[pend.line] || "")} → ${esc(targetText(pend, toMe))}</em>
        ${pend.broken ? `<em class="brk">Breaks ${esc(famName(famOf((toMe ? G.me : G.ai).guard)))}: ${toMe ? "you are" : "they are"} Broken</em>` : ""}</span></button>
        <p class="kg-msg">${esc(G.msg || "")}</p>`;
      $("#kg-pend").onclick = () => openCard(pend.feint && toMe ? pend.d : shown, toMe ? "ai" : "me", null);
      return;
    }
    t.innerHTML = `<p class="kg-msg big-msg">${esc(G.msg || "")}</p>`;
  }
  function prompt() {
    if (G.phase === "guard") return G.leader === G.me || G.ai.guard ? "Take a guard." : `${G.ai.S.name} is choosing a guard…`;
    if (G.turn !== G.me || G.busy) return G.turn === G.ai ? `${G.ai.S.name} is thinking…` : "";
    if (G.withdrawing === G.ai) return "They withdraw. Chase them with Nachreisen, or let them go.";
    if (G.me.over) return "You are overextended: take a guard to recover.";
    if (G.pending && stuck()) return "Nothing in hand answers it and your parry is spent: take the hit.";
    if (G.pending) return G.pending.broken ? "Broken! Answer with a card naming that strike, void, parry, or take the hit." : "Answer, void, parry, counter, or take the hit.";
    return G.punish && G.punish.against === G.ai ? `They made a ${G.punish.kind}: you may chase it, or attack, change guard or withdraw.` : "Attack, feint, change guard or withdraw.";
  }
  // under attack with nothing left to do (no card plays, parry spent): only taking the hit remains
  const stuck = () => G.me.parryUsed && !G.me.hand.some((c) => playsFor(c).out.length);
  function renderActions() {
    const a = $("#kg-actions"), mine = G.phase === "play" && G.turn === G.me && !G.busy;
    const btns = [];
    if (mine) {
      if (G.withdrawing === G.ai) btns.push(["kg-letgo", "Let them go"]);
      else if (G.me.over) btns.push(["kg-recover", "Recover: take a guard"]);
      else if (G.pending) {
        if (!G.me.parryUsed) btns.push(["kg-parry", "Parry (once)"]);
        btns.push(["kg-hit", "Take the hit", stuck() ? "must" : ""]); // red when it's the only way on
      }
      else { if (G.me.changes < K.MAX_CHANGES) btns.push(["kg-change", `Change guard (${K.MAX_CHANGES - G.me.changes})`]); btns.push(["kg-withdraw", "Withdraw"]); }
    }
    a.innerHTML = `<p class="kg-prompt">${esc(G.phase === "result" ? "" : prompt())}</p><div class="kg-btns">${btns.map(([id, l, cls]) => `<button class="big ${cls || "ghost"}" id="${id}">${esc(l)}</button>`).join("")}</div>`;
    const on = (id, f) => { const b = $("#" + id); if (b) b.onclick = () => { sfx("quill"); f(); }; };
    on("kg-letgo", () => letGo(G.me));
    on("kg-recover", () => openGuards("recover"));
    on("kg-parry", () => parry(G.me));
    on("kg-hit", () => takeHit(G.me));
    on("kg-change", () => openGuards("change"));
    on("kg-withdraw", () => withdraw(G.me));
  }
  // what the player could do with a card right now: [{ label, run }]; plus why not, if nothing
  function playsFor(c) {
    const p = G.me, d = c.d, out = [];
    if (G.phase !== "play" || G.turn !== p || G.busy) return { out, why: G.phase === "play" ? "Wait for your turn." : "" };
    if (G.withdrawing === G.ai) {
      if (canPunish(p, d)) out.push({ label: `Chase with ${d.name}`, run: () => punish(p, c) });
      return { out, why: out.length ? "" : "Only Nachreisen can chase a withdrawal." };
    }
    if (p.over) return { out, why: "You are overextended: take a guard first." };
    const pend = G.pending;
    if (pend) {
      if (d.line === "foot") out.push({ label: "Void: step off the line", run: () => voidIt(p, c) });
      else if (canAnswer(p, d, pend)) out.push({ label: `Answer ${pend.name} (Indes)`, run: () => answer(p, c), cut: isCut(d.line) });
      if (d.line !== "foot" && d.line !== "feint" && canThrow(p, d) && !canAnswer(p, d, pend)) out.push({ label: "Uncovered counter (double hit)", run: () => counter(p, c), warn: true, cut: isCut(d.line) });
      return { out, why: out.length ? "" : answerProblem(p, d, pend) || "This card can't be played now." };
    }
    if (canPunish(p, d)) out.push({ label: `Chase the ${G.punish.kind} (${d.name})`, run: () => punish(p, c), cut: true });
    if (d.line === "feint" || (p.school === "fiore" && p.guard === "posta_longa" && d.tech === "punta")) {
      if (canThrow(p, d) || d.tech === "punta") out.push({ label: d.line === "feint" ? "Feint as…" : "Play as a feint…", feint: true, run: () => openFeint(c) });
    }
    if (d.line !== "feint" && canThrow(p, d)) {
      if (d.target === "any") { out.push({ label: "Attack the upper opening", run: () => attack(p, c, { target: "upper" }), cut: isCut(d.line) }); out.push({ label: "Attack the lower opening", run: () => attack(p, c, { target: "lower" }), cut: isCut(d.line) }); }
      else out.push({ label: `Attack ${d.target === "hands" ? "the hands" : "the " + d.target + " opening"}`, run: () => attack(p, c), cut: isCut(d.line) });
    }
    let why = "";
    if (!out.length) why = d.line === "foot" ? "A void is played when you are attacked." : d.answerOnly ? `${d.name} is an answer: ${answersPhrase(d)}`
      : `${d.name} is thrown from ${fromText(d)}. You are in ${gName(p.guard)} (${famName(famOf(p.guard))}).`;
    return { out, why };
  }
  // ---------- the hand: fanned out like held cards ----------
  // Sliding a finger (or the mouse) over the fan raises the card under it; tapping the raised card opens it.
  let raised = null; // the hand entry lifted to the top of the fan
  // the player is the one to act now (cards are only greyed out then, not while the AI thinks or guards are taken)
  const myMove = () => !!G && G.phase === "play" && G.turn === G.me && !G.busy;
  function renderHand() {
    const h = $("#kg-hand");
    fanSetup(h);
    h.innerHTML = "";
    if (raised && !G.me.hand.includes(raised)) raised = null;
    for (const c of G.me.hand) {
      const b = document.createElement("button"); b.className = "kcard";
      if (opts.hints) {
        const out = playsFor(c).out;
        if (out.some((o) => !o.warn)) b.classList.add("legal"); // an uncovered counter (a double hit) doesn't count
        else if (!out.length && myMove()) b.classList.add("dead"); // no use at all on this turn: greyed out
      }
      b.innerHTML = cardHTML(c.d, "me");
      b.kcard = c;
      // pointer taps are handled on the fan; this is the keyboard (Enter / Space) path
      b.onclick = (e) => { if (e.detail === 0 && fanLive()) { sfx("card"); openCard(c.d, "me", c); } };
      b.onfocus = () => raise(c);
      h.appendChild(b);
    }
    layoutFan();
    $("#kg-deck").textContent = `Deck ${G.me.deck.length} · Discard ${G.me.discard.length}`;
  }
  // the fan only answers the finger once the exchange is under way (not while guards are being taken)
  const fanLive = () => !!G && G.phase === "play";
  function raise(c) { if (fanLive() && raised !== c) { raised = c; layoutFan(); } }
  // the small ‹ › buttons beside the fan step the raised card along the hand
  function stepRaised(dir) {
    const hand = G.me.hand; if (!hand.length || !fanLive()) return;
    const i = hand.indexOf(raised);
    const j = i < 0 ? (dir > 0 ? 0 : hand.length - 1) : Math.max(0, Math.min(hand.length - 1, i + dir));
    if (hand[j] !== raised) { sfx("card"); raise(hand[j]); }
  }
  function syncNav() {
    const hand = G.me.hand, i = hand.indexOf(raised), p = $("#kg-fan-prev"), n = $("#kg-fan-next");
    if (!p) return;
    const off = !hand.length || !fanLive();
    p.disabled = off || i === 0; n.disabled = off || i === hand.length - 1;
  }
  function layoutFan() {
    const h = $("#kg-hand"), cards = [...h.children], n = cards.length;
    if (!fanLive()) raised = null; // nothing stays raised outside play
    h.classList.toggle("idle", !fanLive());
    syncNav();
    if (!n) return;
    const W = h.clientWidth, H = h.clientHeight;
    if (!W || !H) return;
    const lift = Math.round(Math.min(30, H * 0.13)); // room above the fan for the raised card
    const mid = (n - 1) / 2, drop = mid * mid * 2.2; // the outer cards sit a little lower, along an arc
    const foot = 18; // the outer cards' tilted bottom corners dip below the arc
    const avail = (H - lift - drop - foot) / 1.06; // the raised card is scaled up 6% from its foot
    const cw = Math.min(W * 0.46, avail * 0.66), ch = Math.min(avail, cw / 0.62);
    // centre the fan in the space below the prompt
    const y0 = lift + ch * 0.06 + Math.max(0, (H - (lift + ch * 1.06 + drop + foot)) / 2);
    for (const id of ["kg-fan-prev", "kg-fan-next"]) { const nb = $("#" + id); if (nb) nb.style.marginBottom = Math.max(0, Math.round(H - (y0 + ch / 2) - 22)) + "px"; } // level with the fan
    const ang = n > 1 ? Math.min(5, 15 / mid) : 0; // degrees between neighbouring cards
    // the outer cards' top corners lean out by ch·sin(tilt); the fan may slip under the ‹ › buttons (≈28px each side)
    const lean = ch * Math.sin((mid * ang * Math.PI) / 180);
    const dx = n > 1 ? Math.max(14, Math.min(cw * 0.68, (W + 56 - cw - 2 * lean) / (n - 1))) : 0; // overlap so the fan fits
    cards.forEach((b, i) => {
      const off = i - mid, up = b.kcard === raised;
      const x = W / 2 - cw / 2 + off * dx, y = y0 + off * off * 2.2;
      b.style.width = cw + "px"; b.style.height = ch + "px";
      b.style.transform = up
        ? `translate(${x}px, ${y - lift}px) rotate(${off * ang * 0.35}deg) scale(1.06)`
        : `translate(${x}px, ${y}px) rotate(${off * ang}deg)`;
      b.style.zIndex = up ? 50 : i + 1;
      b.classList.toggle("up", up);
      b.fanX = x + cw / 2; b.fanW = cw; // centre and width, for finding the card under the finger
    });
  }
  function cardAt(h, e) {
    const cards = [...h.children], r = h.getBoundingClientRect(), px = e.clientX - r.left;
    if (!cards.length) return null;
    const first = cards[0], last = cards[cards.length - 1];
    if (px < first.fanX - first.fanW / 2 - 8 || px > last.fanX + last.fanW / 2 + 8) return null;
    let best = null, bd = Infinity;
    for (const b of cards) { const d = Math.abs(b.fanX - px); if (d < bd) { bd = d; best = b; } }
    return best && best.kcard;
  }
  function fanSetup(h) {
    if (h.dataset.fan) return;
    h.dataset.fan = "1";
    $("#kg-fan-prev").onclick = () => stepRaised(-1);
    $("#kg-fan-next").onclick = () => stepRaised(1);
    let down = null; // the touch in progress: the card raised when it began, and whether the finger slid
    h.addEventListener("pointerdown", (e) => {
      const c = cardAt(h, e);
      down = { was: raised, x: e.clientX, y: e.clientY, moved: false };
      try { h.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
      if (c) raise(c);
    });
    h.addEventListener("pointermove", (e) => {
      if (down) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down.moved = true; }
      else if (e.pointerType !== "mouse") return; // a mouse raises cards just by hovering
      const c = cardAt(h, e); if (c) raise(c);
    });
    h.addEventListener("pointerup", (e) => {
      const d = down; down = null;
      if (!d || d.moved) return;
      const c = cardAt(h, e);
      if (c && c === d.was && fanLive()) { sfx("card"); openCard(c.d, "me", c); } // a tap on the card already on top
    });
    h.addEventListener("pointercancel", () => { down = null; });
    if (window.ResizeObserver) new ResizeObserver(layoutFan).observe(h);
  }

  // ---------- sheets ----------
  function sheet(html, cls) {
    const s = $("#kg-sheet"); s.className = "sheet kg-sheet " + (cls || ""); s.innerHTML = html; s.scrollTop = 0;
    return s;
  }
  const closeSheet = () => $("#kg-sheet").classList.add("hidden");
  function openCard(d, side, c) {
    const school = d.school, eq = Object.entries(d.eq || {}).filter(([k]) => k !== school);
    const end = d.line === "foot" || d.line === "feint" ? null : K.SCHOOLS[school].end[endFam(d)];
    const pl = c ? playsFor(c) : { out: [], why: "" };
    const thr = c && school === "meyer" && pl.out.some((o) => o.cut);
    const s = sheet(`<div class="kc-big kcard">${cardHTML(d, side, { full: true })}</div>
      ${eq.length ? `<p class="kc-eq"><i>In the other schools</i> ${eq.map(([k, v]) => `${esc(K.SCHOOLS[k].name)}: <b>${esc(v)}</b>`).join(" · ")}</p>` : ""}
            ${thr ? `<label class="set kg-through"><input type="checkbox" id="kg-through"><span><b>Through the guards</b><small>Stop this cut in Langort instead of ${esc(gName(end))}.</small></span></label>` : ""}
      <div class="kg-sheet-btns">${pl.out.map((o, i) => `<button class="big${o.warn ? " ghost warn" : ""}" data-i="${i}">${esc(o.label)}</button>`).join("")}
      ${pl.why ? `<p class="kg-why">${esc(pl.why)}</p>` : ""}<button class="big ghost" id="kg-close">Close</button></div>`);
    s.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => {
      const o = pl.out[+b.dataset.i]; const t = $("#kg-through"); if (t && t.checked) G.me.through = true;
      if (!o.feint) closeSheet(); sfx("quill"); o.run();
    });
    $("#kg-close").onclick = () => { sfx("quill"); closeSheet(); };
  }
  function openFeint(c) {
    const list = announceable(G.me);
    const s = sheet(`<h2>Feint with ${esc(c.d.name)}</h2><p class="kg-why">Played face down. Announce it as any strike you could throw: ${esc(G.ai.S.name)} sees only that.
      If they answer with a card or take it, the follow-up comes: ${esc(c.d.follow ? K.LINES[c.d.follow.line] + " at the opposite " + c.d.follow.target + " opening" : "a thrust at the opposite upper opening")}.</p>
      <div class="kg-pick">${list.map((d, i) => `<button class="kcard mini" data-i="${i}">${cardHTML(d, "me")}</button>`).join("")}</div>
      <button class="big ghost" id="kg-close">Cancel</button>`);
    s.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { closeSheet(); sfx("quill"); attack(G.me, c, { feintAs: list[+b.dataset.i] }); });
    $("#kg-close").onclick = () => { sfx("quill"); closeSheet(); };
  }
  // the guard mat: choose a guard (exchange start, a change, or recovering)
  function openGuards(why) {
    const p = G.me, ids = Object.keys(p.S.mat).filter((g) => why !== "change" || g !== p.guard);
    const title = why === "lead" ? "You lead: take a guard" : why === "follow" ? `${G.ai.S.name} took ${gName(G.ai.guard)}: take yours` : why === "recover" ? "Recover: take a guard" : "Change guard";
    const foeFam = G.ai.guard ? famOf(G.ai.guard) : null;
    const s = sheet(`<h2>${esc(title)}</h2>
      ${why === "follow" ? `<p class="kg-why">${esc(gName(G.ai.guard))} is ${esc(famName(foeFam))}: it launches ${esc(K.FAMILIES[foeFam].launches)}${K.FAMILIES[foeFam].brokenBy ? ", and " + esc(K.TECH[K.FAMILIES[foeFam].brokenBy].name) + " breaks it" : " and can't be broken"}.</p>` : ""}
      <div class="kg-mat">${ids.map((g) => { const f = famOf(g), n = p.hand.filter((c) => canThrow(Object.assign({}, p, { over: false }), c.d, g)).length, F = K.FAMILIES[f];
        return `<button class="kg-g" data-g="${g}"><img alt="" src="${picture("me", "guard", g)}"><b>${esc(gName(g))}</b><small>${esc(F.name)} · launches ${esc(F.launches)}</small>
          <small>${F.brokenBy ? "Broken by " + esc(K.TECH[F.brokenBy].name) : "Can't be broken"}</small><em>${n} card${n === 1 ? "" : "s"} in hand to throw</em></button>`; }).join("")}</div>
      ${why === "change" || why === "recover" ? `<button class="big ghost" id="kg-close">Cancel</button>` : ""}`, ids.length > 6 ? "kg-guards many" : "kg-guards");
    s.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => {
      const g = b.dataset.g; closeSheet(); sfx("quill");
      if (why === "change") return changeGuard(p, g);
      if (why === "recover") return recover(p, g);
      p.guard = g; settle(p); log(`You take ${gName(g)}.`, "guard");
      if (why === "lead") { render(); G.timer = setTimeout(() => { G.ai.guard = aiGuard(G.ai); settle(G.ai); log(`${G.ai.S.name} takes ${gName(G.ai.guard)}.`, "guard"); guardsTaken(); }, reduced() ? 200 : 700); }
      else guardsTaken();
    });
    const x = $("#kg-close"); if (x) x.onclick = () => { sfx("quill"); closeSheet(); };
  }
  function openLog() {
    const s = sheet(`<h2>The bout so far</h2><ol class="kg-log">${G.log.map((l) => `<li class="${l.cls}">${esc(l.text)}</li>`).join("")}</ol><button class="big ghost" id="kg-close">Close</button>`);
    $("#kg-close").onclick = () => { sfx("quill"); closeSheet(); };
    const ol = s.querySelector(".kg-log"); s.scrollTop = ol.scrollHeight;
  }
  function debrief() {
    G.phase = "over";
    const me = G.me.score, ai = G.ai.score, both = G.doubles >= K.MAX_DOUBLES;
    const won = !both && me > ai;
    const stats = store.get("kriegStats", {}); const st = stats[G.me.school] = stats[G.me.school] || { won: 0, lost: 0 };
    if (won) st.won++; else st.lost++; store.set("kriegStats", stats);
    const xp = won ? K.XP_WIN : K.XP_LOSS; if (window.addXP) window.addXP(xp);
    const plays = (k) => (G.plays[k] || []).map((x) => K.PLAYS[x].name);
    sheet(`<h2>${both ? "Both of you lose" : won ? "Victory" : "Defeat"}</h2>
      <p class="kg-xp">+${xp.toLocaleString()} XP</p>
      <p class="kg-verdict">${both ? "Three double hits: the sources warn against striking without cover." : `${won ? "You" : G.ai.S.name} won the bout ${Math.max(me, ai)}–${Math.min(me, ai)}.`}</p>
      <h3 class="setup-h">Exchanges</h3>
      <ol class="kg-log plain">${G.timeline.map((t) => `<li class="${t.double ? "dbl" : t.winner === "me" ? "win" : t.winner ? "loss" : ""}"><b>${t.ex}.</b> ${esc(t.text)}${t.parts.length ? ` <small>(${t.parts.map(esc).join(" · ")})</small>` : ""} <small>${t.score[0]}–${t.score[1]}</small></li>`).join("")}</ol>
      ${plays("me").length ? `<h3 class="setup-h">Your historical plays</h3><p class="kg-why">${esc(plays("me").join(" · "))}</p>` : ""}
      ${G.missed.length ? `<h3 class="setup-h">Missed answers</h3><ol class="kg-log plain">${G.missed.map((m) => `<li><b>${m.ex}.</b> Against ${esc(m.against)}: ${esc(m.text)}</li>`).join("")}</ol>` : ""}
      <div class="kg-sheet-btns"><button class="big" id="kg-again">Again</button><button class="big ghost" id="kg-menu">Menu</button></div>`, "kg-debrief");
    $("#kg-again").onclick = () => { sfx("quill"); closeSheet(); begin(); };
    $("#kg-menu").onclick = () => { sfx("quill"); closeSheet(); quit(); };
  }
  function openRules(where) {
    const s = $(where === "setup" ? "#kg-setup-sheet" : "#kg-sheet");
    s.className = "sheet kg-sheet"; s.innerHTML = `<h2>How to play Krieg</h2>
      <p>A duel of strikes and counter-strikes from Liechtenauer, Meyer and Fiore. There are no binds: every answer is a cut, a thrust or a step that defends and strikes at once. First to ${K.WIN} points wins.</p>
      <p><b>Guards.</b> Each exchange the Leader takes a guard, then the Follower. You take the guard with the most cards in hand to throw; use Change guard on your turn to pick another. Every guard belongs to a family (High, High point, Middle point, Long point, Low, Low rear). A card's <i>From</i> lists the guards it can be thrown from. Every strike ends in a guard (descending → Low, rising and horizontal → High point, thrusts → Long point), so where you strike decides what you can do next.</p>
      <p><b>Your turn, with no attack coming:</b> attack with a card, feint (face down, announced as another strike), change guard (twice per exchange), or withdraw.</p>
      <p><b>When attacked:</b> answer with a card whose <i>Answers</i> include the attack's line (it strikes back at once: Indes), void with footwork (the attacker is overextended and must recover), parry once per exchange (they keep the Vor and draw a card), make an uncovered counter (a double hit: nobody scores; three doubles and you both lose), or take the hit. Every descending cut can also answer a thrust, beating the point aside from above.</p>
      <p><b>The breaks.</b> Zwerchhau breaks High, Krumphau High point, Schielhau Middle and Long point, Scheitelhau Low. A Broken fencer may only answer with a card naming that strike, a void or a parry.</p>
      <p><b>Scoring.</b> Upper opening 2, lower or hands 1, thrust +1. Liechtenauer: +1 if the Leader's first attack lands. Fiore: +1 when a remedy (the first answer) lands. Historical plays (Versetzen, Zwerch against Zwerch, Nachreisen, Kronhau, Prellhau rebound, Colpo di Villano, the exchange or break of the thrust, a hit at the counter-remedy) score +1.</p>
      <p><b>The remedy chain.</b> The attack, the remedy, the counter-remedy, the counter-counter-remedy: each answer goes one step deeper. A parry or void starts it again.</p>
      <p>Tap a card to see its stances, what it answers and where it leaves you. With Hints on, cards you can play glow and cards with no use this turn are greyed out.</p>
      <button class="big ghost" id="kg-rules-x">Close</button>`;
    s.scrollTop = 0;
    $("#kg-rules-x").onclick = () => { sfx("quill"); s.classList.add("hidden"); };
  }

  // ---------- setup and start ----------
  function renderSetup() {
    const box = $("#kg-schools"), stats = store.get("kriegStats", {});
    box.innerHTML = Object.entries(K.SCHOOLS).map(([id, s]) => { const st = stats[id];
      return `<button class="kg-school${opts.school === id ? " on" : ""}" data-s="${id}" style="--c:${s.color}"><b>${esc(s.name)}</b><small>${esc(s.era)}</small>
        <span>${esc(s.ability)}</span><em>${esc(s.plays)}</em>${st ? `<i>Won ${st.won} · Lost ${st.lost}</i>` : ""}</button>`; }).join("");
    box.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => { opts.school = b.dataset.s; saveOpts(); sfx("quill"); renderSetup(); });
    const foe = $("#kg-foe");
    foe.innerHTML = [["random", "Random"], ...Object.entries(K.SCHOOLS).map(([k, s]) => [k, s.name])]
      .map(([k, l]) => `<button data-v="${k}" class="${opts.foe === k ? "on" : ""}">${esc(l)}</button>`).join("");
    foe.querySelectorAll("button").forEach((b) => b.onclick = () => { opts.foe = b.dataset.v; saveOpts(); sfx("quill"); renderSetup(); });
    $("#kg-hints").checked = !!opts.hints;
  }
  function begin() {
    const others = Object.keys(K.SCHOOLS).filter((k) => k !== opts.school);
    const foe = opts.foe === "random" ? pick(others) : opts.foe;
    G = { me: makePlayer("me", opts.school), ai: makePlayer("ai", foe), exchange: 0, doubles: 0, log: [], timeline: [], missed: [], plays: {},
      phase: "guard", seed: Date.now(), msg: "" };
    G.aiLook = window.Looks.randomLook(K.SCHOOLS[foe].tradition);
    G.leader = Math.random() < 0.5 ? G.me : G.ai;
    art.clear(); dressed = null;
    window.showScreen("krieg");
    closeSheet();
    requestAnimationFrame(() => { stageFigs(); log(`${K.SCHOOLS[opts.school].name} against ${K.SCHOOLS[foe].name}. First to ${K.WIN}.`, "ex"); startExchange(); });
  }
  function quit() { if (G) { clearTimeout(G.timer); G.phase = "over"; } closeSheet(); window.showScreen("title"); }

  function init() {
    if (!$("#krieg")) return;
    $("#kg-begin").addEventListener("click", () => { sfx("quill"); begin(); });
    $("#kg-hints").addEventListener("change", (e) => { opts.hints = e.target.checked; saveOpts(); });
    $("#kg-rules-btn").addEventListener("click", () => { sfx("quill"); openRules("setup"); });
    $("#kg-quit").addEventListener("click", () => { sfx("quill"); if (!G || G.phase === "over" || confirm("Leave this bout? It won't count.")) quit(); });
    $("#kg-log-btn").addEventListener("click", () => { sfx("quill"); if (G) openLog(); });
    $("#kg-help").addEventListener("click", () => { sfx("quill"); openRules("game"); });
  }
  // debug: Krieg._selfPlay(done) plays a whole bout with the AI on both sides (no animation), then calls done(bout)
  window.Krieg = { init, renderSetup, begin, get bout() { return G; },
    _selfPlay(done) { begin(); G.auto = done || (() => {}); } };
  init();
})();
