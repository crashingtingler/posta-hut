// Krieg: a HEMA longsword card game (rules: "Krieg A HEMA Longsword Card Game — Rules", Cass, 2026-12-02).
// Pure data: the guard families, the three schools' guard mats, and the three 30-card decks. js/krieg.js plays it.
//
// Every card shows its strike as a 3D fencer. The strikes have no guard of their own in Posta hut, so each technique
// gets a pose here (first drafts, 2026-12-02). They are pushed into window.GUARDS as "Krieg card" entries
// (krieg: true), so the Guard Editor lists them and any pose saved there replaces the draft, exactly as for a guard.
// They are never asked in the quiz, shown in the Salle or sold in the Armoury.
// Load this file after data/guards.js and before js/pose-edits.js.
(function () {
  // ---------- guard families (rules p. 2) ----------
  // launches: the lines a family can throw (shown on the mat); brokenBy: the master cut that breaks it
  const FAMILIES = {
    high:        { name: "High",         launches: "Descending, Horizontal",                brokenBy: "zwerchhau" },
    highpoint:   { name: "High point",   launches: "Thrust (upper), Horizontal, Descending", brokenBy: "krumphau" },
    middlepoint: { name: "Middle point", launches: "Thrust, Rising",                         brokenBy: "schielhau" },
    longpoint:   { name: "Long point",   launches: "Thrust",                                 brokenBy: "schielhau" },
    low:         { name: "Low",          launches: "Rising (Alber and Dente di Zenghiaro also thrust)", brokenBy: "scheitelhau" },
    lowrear:     { name: "Low rear",     launches: "Rising, Horizontal",                     brokenBy: null },
  };

  // ---------- the schools: guard mats (Posta hut guard ids), end guards, abilities ----------
  // mat: the guards a player may take. endOnly: reached only as the end of a strike (Liechtenauer's Langort).
  // end: the guard each family's strikes leave you in (descending → Low, rising/horizontal → High point, thrust → Long point).
  const SCHOOLS = {
    liechtenauer: {
      name: "Liechtenauer", era: "14th century", tradition: "german", color: "#a3261d",
      mat: { vom_tag: "high", ochs: "highpoint", pflug: "middlepoint", alber: "low" },
      endOnly: { langort: "longpoint" },
      end: { high: "vom_tag", highpoint: "ochs", middlepoint: "pflug", longpoint: "langort", low: "alber" },
      ability: "Vor. If you are the Leader and your first attack of the exchange lands, score +1.",
      plays: "All five master cuts in strength, many Indes answers, no voids. Four guards only.",
    },
    meyer: {
      name: "Meyer", era: "1570", tradition: "german", color: "#7d5a14",
      mat: { vom_tag: "high", zornhut: "high", ochs: "highpoint", einhorn: "highpoint", schluessel: "highpoint", pflug: "middlepoint",
        langort: "longpoint", alber: "low", eisenport: "low", nebenhut: "lowrear", wechsel: "lowrear", schrankhut: "lowrear" },
      endOnly: {},
      end: { high: "vom_tag", highpoint: "ochs", middlepoint: "pflug", longpoint: "langort", low: "alber", lowrear: "wechsel" },
      ability: "Through the guards. After any cut you may stop in Langort (Long point), the guard it passes through, instead of its normal end guard.",
      plays: "The five master cuts plus Meyer's reversed cuts, struck with the short edge or flat. The most guards of any school.",
    },
    fiore: {
      name: "Fiore", era: "c. 1400", tradition: "italian", color: "#1f4e8c",
      mat: { posta_di_donna: "high", posta_frontale: "high", posta_di_finestra: "highpoint", posta_breve: "middlepoint", posta_di_bicorno: "middlepoint",
        posta_longa: "longpoint", tutta_porta_di_ferro: "low", porta_di_ferro_mezana: "low", dente_di_zenghiaro: "low", coda_longa: "lowrear" },
      endOnly: {},
      end: { high: "posta_di_donna", highpoint: "posta_di_finestra", middlepoint: "posta_breve", longpoint: "posta_longa", low: "tutta_porta_di_ferro", lowrear: "coda_longa" },
      ability: "Remedy master. A remedy (the first answer of an exchange) that lands scores +1. In Posta di Donna any of your cuts may answer any cut. In Posta Longa any Punta may be played as a feint.",
      plays: "No master cuts. Strong answers to thrusts, a counter for the heavy downward blow, and footwork that steps off the line.",
    },
  };

  // ---------- the strikes' poses (first drafts; edit them in the Guard Editor under "Krieg card") ----------
  // The moment the blow lands. Same fields as any guard (js/fencer3d.js). view: the camera angle for the card picture.
  const TECH = {
    zornhau:       { name: "Zornhau", en: "Wrath Cut", tradition: "german", tip: "A strong diagonal cut from the right shoulder, long edge, stepping in with the right foot.",
      pose: { lead: "right", stance: 1.15, width: 0.30, crouch: 0.22, shift: 0.15, turn: -15, twist: -15, lean: 18, hilt: [0.72, 1.32, 0.02], blade: [-18, 12], roll: 40, view: 150 } },
    zwerchhau:     { name: "Zwerchhau", en: "Thwart Cut", tradition: "german", tip: "A level cut across with the hilt high, so the hands cover the head as the short edge strikes.",
      pose: { lead: "right", stance: 1.10, width: 0.30, crouch: 0.20, shift: 0.12, turn: -20, twist: 10, lean: 12, hilt: [0.50, 1.68, 0.12], blade: [-75, 2], roll: 90, view: 110 } },
    krumphau:      { name: "Krumphau", en: "Crooked Cut", tradition: "german", tip: "Stepping wide to the right, the hands cross and the blade falls onto his hands.",
      pose: { lead: "right", stance: 1.00, width: 0.50, crouch: 0.20, shift: 0.10, turn: -30, twist: 20, lean: 15, hilt: [0.50, 1.10, -0.15], blade: [10, -28], roll: 180, poleR: [0.1, -0.5, 1], poleL: [0.3, -1, -0.6], footRSide: 0.2, view: 150 } },
    schielhau:     { name: "Schielhau", en: "Squinting Cut", tradition: "german", tip: "A short-edge cut from the right with the arms long, the hands turned over, looking past the blade.",
      pose: { lead: "right", stance: 1.10, width: 0.30, crouch: 0.18, shift: 0.12, turn: -10, twist: -20, lean: 14, hilt: [0.68, 1.50, 0.20], blade: [-12, -8], roll: 180, headTurn: 15, view: 150 } },
    scheitelhau:   { name: "Scheitelhau", en: "Scalp Cut", tradition: "german", tip: "A vertical cut at full reach, the arms long and high, the blade falling onto his scalp.",
      pose: { lead: "right", stance: 1.15, width: 0.30, crouch: 0.18, shift: 0.15, turn: -10, twist: -20, lean: 12, hilt: [0.62, 1.72, 0.03], blade: [0, -22], view: 150 } },
    oberhau:       { name: "Oberhau", en: "High Cut", tradition: "german", tip: "A plain straight cut from above, finishing with the arms extended.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.20, shift: 0.12, turn: -10, twist: -15, lean: 15, hilt: [0.68, 1.25, 0.03], blade: [0, -2], view: 150 } },
    unterhau:      { name: "Unterhau", en: "Low Cut", tradition: "german", tip: "A cut rising from below into the lower opening.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.24, shift: 0.12, turn: -15, twist: 15, lean: 16, hilt: [0.55, 1.00, 0.12], blade: [-15, 28], roll: -45, view: 150 } },
    mittelhau:     { name: "Mittelhau", en: "Middle Cut", tradition: "german", tip: "A level cut straight across the body.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.20, shift: 0.12, turn: -25, twist: 5, lean: 10, hilt: [0.55, 1.25, 0.05], blade: [-70, 0], view: 115 } },
    stich:         { name: "Stich", en: "Thrust", tradition: "german", tip: "A thrust from Ochs or Pflug, driving the point into the face.",
      pose: { lead: "left", stance: 1.25, width: 0.28, crouch: 0.28, shift: 0.22, turn: 15, twist: -25, lean: 22, hilt: [0.88, 1.35, 0.02], blade: [-3, 2], roll: 90 } },
    absetzen:      { name: "Absetzen", en: "Setting Aside", tradition: "german", tip: "Thrusting from a pointing guard, the hilt turns his blade aside as the point lands.",
      pose: { lead: "right", stance: 1.10, width: 0.30, crouch: 0.22, shift: 0.15, turn: -15, twist: -15, lean: 16, hilt: [0.70, 1.42, 0.20], blade: [-14, 0], roll: 90, view: 150 } },
    durchwechseln: { name: "Durchwechseln", en: "Changing Through", tradition: "german", tip: "The point slips under his blow and thrusts in on the other side.",
      pose: { lead: "right", stance: 1.15, width: 0.30, crouch: 0.24, shift: 0.17, turn: -15, twist: -10, lean: 18, hilt: [0.78, 1.20, -0.10], blade: [10, 8], view: 150 } },
    ueberlaufen:   { name: "Überlaufen", en: "Overrunning", tradition: "german", tip: "Weight back from his low blow, the arms reach long and high and strike over him.",
      pose: { lead: "left", stance: 1.10, width: 0.30, crouch: 0.18, shift: -0.05, turn: 20, twist: -20, lean: 8, hilt: [0.58, 1.82, 0.02], blade: [0, -30], view: 40 } },
    nachreisen:    { name: "Nachreisen", en: "Chasing", tradition: "german", tip: "A long passing step that chases him as he winds up, changes guard or steps away.",
      pose: { lead: "right", stance: 1.35, width: 0.30, crouch: 0.30, shift: 0.25, turn: -10, twist: -20, lean: 26, hilt: [0.85, 1.30, 0.00], blade: [-6, 0], view: 150 } },
    fehler:        { name: "Fehler", en: "Feint", tradition: "german", tip: "A half-cut that threatens one opening to draw his cover.",
      pose: { lead: "right", stance: 1.00, width: 0.30, crouch: 0.18, shift: 0.08, turn: -20, twist: 10, lean: 10, hilt: [0.45, 1.50, -0.10], blade: [-40, 30], roll: 60, headTurn: -10, view: 150 } },
    kronhau:       { name: "Kronhau", en: "Crown Cut", tradition: "german", tip: "The crossguard raised high like a crown catches his cut, then the short edge strikes.",
      pose: { lead: "left", stance: 1.00, width: 0.28, crouch: 0.18, shift: 0.08, turn: 20, twist: -10, lean: 6, hilt: [0.48, 1.78, 0.03], blade: [-5, 78], roll: 90 } },
    glitzhau:      { name: "Glitzhau", en: "Clash Cut", tradition: "german", tip: "Clashing into his high cut and turning it into your own strike.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.20, shift: 0.12, turn: -10, twist: -10, lean: 12, hilt: [0.60, 1.55, 0.18], blade: [-25, 30], roll: 30, view: 150 } },
    prellhau:      { name: "Prellhau", en: "Bounce Cut", tradition: "german", tip: "Striking his blade with the flat and letting it rebound to the other side.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.20, shift: 0.10, turn: -15, twist: -15, lean: 12, hilt: [0.62, 1.42, 0.08], blade: [-30, 18], roll: 90, view: 150 } },
    kniechelhau:   { name: "Kniechelhau", en: "Knuckle Cut", tradition: "german", tip: "A short cut onto his hands where they come closest.",
      pose: { lead: "left", stance: 1.00, width: 0.30, crouch: 0.20, shift: 0.10, turn: 20, twist: -20, lean: 14, hilt: [0.70, 1.18, 0.12], blade: [-18, -12], roll: 170 } },
    sturzhau:      { name: "Sturzhau", en: "Plunging Cut", tradition: "german", tip: "From a high guard the point drops down over his cover.",
      pose: { lead: "left", stance: 1.00, width: 0.28, crouch: 0.16, shift: 0.08, turn: 25, twist: -10, lean: 8, hilt: [0.45, 1.75, 0.12], blade: [-5, -55], roll: 90 } },
    blendhau:      { name: "Blendhau", en: "Blind Cut", tradition: "german", tip: "A deceptive cut whose real line, a short-edge cut across, shows only at the last moment.",
      pose: { lead: "right", stance: 1.00, width: 0.30, crouch: 0.20, shift: 0.08, turn: -25, twist: -10, lean: 10, hilt: [0.45, 1.50, -0.18], blade: [55, 10], roll: 180, view: 150 } },
    wechselhau:    { name: "Wechselhau", en: "Changing Cut", tradition: "german", tip: "The cut changes from one line to the other in the middle of the blow.",
      pose: { lead: "right", stance: 1.00, width: 0.30, crouch: 0.22, shift: 0.08, turn: -20, twist: 10, lean: 14, hilt: [0.45, 0.95, 0.22], blade: [-30, -25], view: 150 } },
    fendente:      { name: "Fendente", en: "Descending Blow", tradition: "italian", tip: "The great diagonal blow from the shoulder, passing forward.",
      pose: { lead: "right", stance: 1.10, width: 0.32, crouch: 0.22, shift: 0.15, turn: -18, twist: -20, lean: 20, hilt: [0.65, 1.15, 0.00], blade: [-22, -12], roll: 35, view: 130 } },
    sottano:       { name: "Sottano", en: "Rising Blow", tradition: "italian", tip: "The rising blow, natural from the low guards.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.22, shift: 0.12, turn: -15, twist: 15, lean: 12, hilt: [0.55, 1.35, -0.18], blade: [22, 30], roll: -70, view: 150 } },
    mezzano:       { name: "Mezzano", en: "Middle Blow", tradition: "italian", tip: "The level blow across the body.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.20, shift: 0.12, turn: -25, twist: 10, lean: 10, hilt: [0.55, 1.35, -0.20], blade: [65, 5], roll: 180, view: 150 } },
    punta:         { name: "Punta", en: "Thrust", tradition: "italian", tip: "The thrust, present in every guard that points at him.",
      pose: { lead: "left", stance: 1.20, width: 0.28, crouch: 0.26, shift: 0.20, turn: 15, twist: -30, lean: 22, hilt: [0.88, 1.20, 0.04], blade: [-4, 10] } },
    colpo_di_villano: { name: "Colpo di Villano", en: "Peasant's Blow", tradition: "italian", tip: "Stepping off the line after meeting his big blow, the thrust goes into his chest.",
      pose: { lead: "right", stance: 1.00, width: 0.45, crouch: 0.22, shift: 0.12, turn: -25, twist: -10, lean: 16, hilt: [0.78, 1.20, 0.05], blade: [-8, 6], footRSide: 0.25, view: 150 } },
    scambiar_di_punta: { name: "Scambiar di Punta", en: "Exchange of Thrust", tradition: "italian", tip: "Off the line, arms low and point high, the thrust goes in as his goes past.",
      pose: { lead: "right", stance: 1.10, width: 0.40, crouch: 0.22, shift: 0.15, turn: -20, twist: -15, lean: 18, hilt: [0.60, 1.00, 0.05], blade: [-3, 28], footRSide: 0.18, view: 150 } },
    rompere_di_punta: { name: "Rompere di Punta", en: "Breaking the Thrust", tradition: "italian", tip: "His thrust is beaten down to the ground before the blow goes to his head.",
      pose: { lead: "right", stance: 1.05, width: 0.30, crouch: 0.26, shift: 0.12, turn: -10, twist: -20, lean: 22, hilt: [0.55, 0.95, 0.04], blade: [-8, -38], view: 150 } },
    passare:       { name: "Passare fuora di strada", en: "Passing off the line", tradition: "italian", tip: "A step out of the line of his attack, the sword low in Porta di Ferro, so his blow finds nothing.",
      pose: { lead: "right", stance: 0.95, width: 0.55, crouch: 0.20, shift: 0.05, turn: -45, twist: 0, lean: 10, hilt: [0.30, 0.80, 0.12], blade: [0, -42], footRSide: 0.3, sideLean: -8, view: 150 } },
  };
  for (const [id, t] of Object.entries(TECH)) {
    window.GUARDS.push({ id: "krieg_" + id, name: t.name, variants: [], tradition: t.tradition, master: "krieg", krieg: true,
      sideUse: { right: true, left: false }, plate: null, source: "", tip: t.tip, pose: t.pose, poses: [t.pose] });
  }

  // ---------- the player's own strike poses (baked 2026-12-02/03 from stance-off-poses(2)–(5).json) ----------
  // Saved in the Guard Editor; each replaces its card's draft pose above. pose-edits.js skips these saves.
  window.BAKED_SAVED = window.BAKED_SAVED || new Set();
  const BAKED_KRIEG = [
    {"name":"Zornhau (right)","saved":"2026-12-03T06:06:36.092Z","guard":"krieg_zornhau","side":"right","vi":0,"pose":{"lead":"right","stance":1.15,"width":0.3,"crouch":0.22,"shift":0.15,"turn":-15,"twist":-15,"lean":18,"hilt":[0.894,1.052,-0.109],"blade":[-1,12],"roll":40,"view":150}},
    {"name":"Zwerchhau (right)","saved":"2026-12-03T07:54:53.952Z","guard":"krieg_zwerchhau","side":"right","vi":0,"pose":{"lead":"left","stance":1.1,"width":0.3,"crouch":0.2,"shift":0.12,"turn":40,"twist":10,"lean":12,"hilt":[0.367,1.585,0.2],"blade":[-15,2],"roll":90,"view":110,"footRSide":0.04,"footRFwd":0.31,"headTurn":-41,"headNod":1}},
    {"name":"Krumphau (right)","saved":"2026-12-03T07:55:01.657Z","guard":"krieg_krumphau","side":"right","vi":0,"pose":{"lead":"right","stance":1,"width":0.5,"crouch":0.14,"shift":0.42,"turn":30,"twist":20,"lean":15,"hilt":[0.706,0.911,0.442],"blade":[78,25],"roll":76,"poleR":[-0.816,-0.5,0.587],"poleL":[0.67,-1,-0.04],"footRSide":-0.01,"view":150,"footLFwd":0.77,"footLSide":0.27,"headTurn":50,"headNod":2,"footRTurn":56,"footLTurn":-43,"kneeR":-7}},
    {"name":"Schielhau (right)","saved":"2026-12-03T07:55:19.853Z","guard":"krieg_schielhau","side":"right","vi":0,"pose":{"lead":"right","stance":1.04,"width":0.3,"crouch":0.18,"shift":0.12,"turn":-10,"twist":-20,"lean":14,"hilt":[0.815,1.139,-0.175],"blade":[5,16],"roll":167,"headTurn":15,"view":150,"footLFwd":0.17}},
    {"name":"Scheitelhau (right)","saved":"2026-12-03T06:23:42.831Z","guard":"krieg_scheitelhau","side":"right","vi":0,"pose":{"lead":"right","stance":0.77,"width":0.19,"crouch":0,"shift":0.03,"turn":-10,"twist":-20,"lean":12,"hilt":[0.743,1.642,-0.048],"blade":[-1,9],"view":150,"footLFwd":0.42,"footRSide":-0.01,"footRFwd":-0.38,"kneeR":-27,"kneeL":25}},
    {"name":"Oberhau (right)","saved":"2026-12-03T07:55:31.474Z","guard":"krieg_oberhau","side":"right","vi":0,"pose":{"lead":"right","stance":1.05,"width":0.3,"crouch":0.2,"shift":0.12,"turn":-17,"twist":0,"lean":15,"hilt":[0.843,1.103,0.071],"blade":[13,22],"view":150,"roll":22,"elbowR":0,"elbowL":0,"sideLean":0,"headTurn":0,"headNod":0,"headLean":0,"kneeR":0,"kneeL":0,"footLFwd":0,"footRFwd":0,"footLSide":0,"footRSide":0,"footLTurn":0,"footRTurn":0}},
    {"name":"Unterhau (right)","saved":"2026-12-03T07:55:39.399Z","guard":"krieg_unterhau","side":"right","vi":0,"pose":{"lead":"right","stance":1.05,"width":0.3,"crouch":0.24,"shift":0.12,"turn":-15,"twist":15,"lean":16,"hilt":[0.782,1.311,0.083],"blade":[24,-32],"roll":-45,"view":150}},
    {"name":"Mittelhau (right)","saved":"2026-12-03T07:55:48.621Z","guard":"krieg_mittelhau","side":"right","vi":0,"pose":{"lead":"right","stance":1.05,"width":0.3,"crouch":0.2,"shift":0.12,"turn":-25,"twist":5,"lean":10,"hilt":[0.89,1.14,0.05],"blade":[11,1],"view":115,"roll":92}},
    {"name":"Stich (right)","saved":"2026-12-03T06:31:07.324Z","guard":"krieg_stich","side":"right","vi":0,"pose":{"lead":"left","stance":1.25,"width":0.28,"crouch":0.28,"shift":0.22,"turn":15,"twist":-25,"lean":22,"hilt":[0.96,1.25,0.02],"blade":[-3,2],"roll":90,"footRFwd":0.22}},
    {"name":"Absetzen (right)","saved":"2026-12-03T07:56:02.931Z","guard":"krieg_absetzen","side":"right","vi":0,"pose":{"lead":"right","stance":1.02,"width":0.29,"crouch":0.14,"shift":0.15,"turn":-15,"twist":-15,"lean":16,"hilt":[0.884,1.234,-0.164],"blade":[5,9],"roll":90,"view":150,"footLFwd":0.13}},
    {"name":"Überlaufen (right)","saved":"2026-12-03T06:38:59.191Z","guard":"krieg_ueberlaufen","side":"right","vi":0,"pose":{"lead":"left","stance":0.69,"width":0.3,"crouch":0.08,"shift":0.13,"turn":20,"twist":-20,"lean":8,"hilt":[0.787,1.301,0.008],"blade":[7,5],"view":40,"footRSide":-0.01,"footRFwd":0.18,"footLFwd":-0.04}},
    {"name":"Nachreisen (right)","saved":"2026-12-03T07:57:47.565Z","guard":"krieg_nachreisen","side":"right","vi":0,"pose":{"lead":"left","stance":0.79,"width":0.28,"crouch":0.14,"shift":0.15,"turn":15,"twist":-30,"lean":17,"hilt":[0.87,1.22,0.05],"blade":[-11,25]}},
    {"name":"Fehler (right)","saved":"2026-12-03T06:51:06.994Z","guard":"krieg_fehler","side":"right","vi":0,"pose":{"lead":"right","stance":1,"width":0.3,"crouch":0.18,"shift":0.08,"turn":-20,"twist":10,"lean":10,"hilt":[0.666,1.137,0.026],"blade":[41,51],"roll":60,"headTurn":-10,"view":150}},
    {"name":"Kronhau (right)","saved":"2026-12-03T06:51:59.349Z","guard":"krieg_kronhau","side":"right","vi":0,"pose":{"lead":"left","stance":1,"width":0.28,"crouch":0.15,"shift":0.08,"turn":20,"twist":-10,"lean":6,"hilt":[0.51,1.66,0.03],"blade":[-5,78],"roll":90,"footRFwd":0.06}},
    {"name":"Glitzhau (right)","saved":"2026-12-03T07:58:01.191Z","guard":"krieg_glitzhau","side":"right","vi":0,"pose":{"lead":"right","stance":1.05,"width":0.3,"crouch":0.14,"shift":0.37,"turn":-10,"twist":-10,"lean":12,"hilt":[1.07,1.427,0.002],"blade":[37,5],"roll":90,"view":150,"footLFwd":0.63,"footLSide":0.25,"elbowL":82,"headTurn":33}},
    {"name":"Prellhau (right)","saved":"2026-12-03T07:58:10.861Z","guard":"krieg_prellhau","side":"right","vi":0,"pose":{"lead":"right","stance":1.05,"width":0.3,"crouch":0.2,"shift":0.1,"turn":-15,"twist":-21,"lean":12,"hilt":[0.82,1.257,-0.124],"blade":[-1,-2],"roll":-180,"view":150}},
    {"name":"Kniechelhau (right)","saved":"2026-12-03T07:58:36.271Z","guard":"krieg_kniechelhau","side":"right","vi":0,"pose":{"lead":"right","stance":1,"width":0.3,"crouch":0.18,"shift":0.08,"turn":-40,"twist":-10,"lean":10,"hilt":[0.68,1.5,-0.217],"blade":[8,-19],"roll":90,"poleR":[1,-0.3,0.4],"elbowR":63,"elbowL":77,"sideLean":0,"headTurn":0,"headNod":0,"headLean":0,"kneeR":0,"kneeL":0,"footLFwd":0,"footRFwd":0,"footLSide":0,"footRSide":0,"footLTurn":0,"footRTurn":0,"handB":0.25}},
    {"name":"Sturzhau (right)","saved":"2026-12-03T07:58:44.921Z","guard":"krieg_sturzhau","side":"right","vi":0,"pose":{"lead":"right","stance":1,"width":0.3,"crouch":0.08,"shift":0.2,"turn":-40,"twist":-10,"lean":10,"hilt":[0.79,1.57,-0.22],"blade":[8,-25],"roll":-180,"poleR":[1,-0.3,0.4],"elbowR":63,"elbowL":77,"sideLean":0,"headTurn":0,"headNod":0,"headLean":0,"kneeR":0,"kneeL":0,"footLFwd":0.42,"footRFwd":0.1,"footLSide":0,"footRSide":0,"footLTurn":0,"footRTurn":0}},
    {"name":"Blendhau (right)","saved":"2026-12-03T07:59:15.382Z","guard":"krieg_blendhau","side":"right","vi":0,"pose":{"lead":"right","stance":1,"width":0.3,"crouch":0.2,"shift":0.08,"turn":-25,"twist":-10,"lean":10,"hilt":[0.7,1.27,-0.24],"blade":[4,10],"roll":76,"view":150,"elbowR":9,"elbowL":30}},
    {"name":"Wechselhau (right)","saved":"2026-12-03T07:24:00.643Z","guard":"krieg_wechselhau","side":"right","vi":0,"pose":{"lead":"left","stance":1,"width":0.32,"crouch":0.2,"shift":0.05,"turn":30,"twist":5,"lean":4,"hilt":[0.183,1.707,0.12],"blade":[180,36],"roll":9,"elbowL":49}},
    {"name":"Fendente (right)","saved":"2026-12-03T07:24:27.989Z","guard":"krieg_fendente","side":"right","vi":0,"pose":{"lead":"right","stance":1.15,"width":0.3,"crouch":0.22,"shift":0.15,"turn":-15,"twist":-15,"lean":18,"hilt":[0.894,1.052,-0.109],"blade":[-1,12],"roll":40,"view":150}},
    {"name":"Mezzano (right)","saved":"2026-12-03T07:59:59.725Z","guard":"krieg_mezzano","side":"right","vi":0,"pose":{"lead":"right","stance":1.05,"width":0.3,"crouch":0.2,"shift":0.12,"turn":-25,"twist":5,"lean":10,"hilt":[0.89,1.14,0.05],"blade":[11,1],"view":115,"roll":92}},
    {"name":"Punta (right)","saved":"2026-12-03T07:31:38.532Z","guard":"krieg_punta","side":"right","vi":0,"pose":{"lead":"left","stance":1.2,"width":0.28,"crouch":0.26,"shift":0.2,"turn":15,"twist":-30,"lean":22,"hilt":[0.88,1.2,0.04],"blade":[-4,10],"footRFwd":0.19,"roll":-180}},
    {"name":"Colpo di Villano (right)","saved":"2026-12-03T07:32:06.985Z","guard":"krieg_colpo_di_villano","side":"right","vi":0,"pose":{"lead":"right","stance":1,"width":0.45,"crouch":0.22,"shift":0.12,"turn":-25,"twist":-10,"lean":16,"hilt":[0.78,1.2,0.05],"blade":[-8,6],"footRSide":0.25,"view":150}},
    {"name":"Rompere di Punta (right)","saved":"2026-12-03T07:36:35.258Z","guard":"krieg_rompere_di_punta","side":"right","vi":0,"pose":{"lead":"right","stance":1.05,"width":0.3,"crouch":0.26,"shift":0.12,"turn":-10,"twist":-20,"lean":22,"hilt":[0.68,0.74,0.04],"blade":[-8,-38],"view":150,"roll":30,"headTurn":23,"headNod":1}},
    {"name":"Passare fuora di strada (right)","saved":"2026-12-03T07:38:22.964Z","guard":"krieg_passare","side":"right","vi":0,"pose":{"lead":"left","stance":1.05,"width":0.26,"crouch":0.2,"shift":0.08,"turn":30,"twist":0,"lean":8,"hilt":[0.32,0.68,0.18],"blade":[87,-48]}},
  ];
  for (const e of BAKED_KRIEG) {
    window.BAKED_SAVED.add(e.name + "|" + e.saved);
    const g = window.GUARDS.find((x) => x.id === e.guard);
    if (g) { g.pose = e.pose; g.poses = [e.pose]; }
  }

  // ---------- the decks (rules pp. 6–11) ----------
  // line: desc | rise | horiz | thrust | feint | foot
  // from: guard families the card can be thrown from as an attack ("any" = any guard); fromGuards: single guards that also may
  // requires: families your guard must be in to answer with it
  //   (house rule, 2026-12-03: Fendente answers a Descending blow from a High guard, as two fendenti cross at the middle of the
  //   swords in Fiore's zogho largo; the rulebook has it answer only from Posta di Donna)
  // answers: what the card answers — lines; or a special { lower: true } (any attack at a lower opening), { punish: true }
  //   (a guard change, an overextended recovery or a withdrawal), { donna: [...] } (those lines, only from Posta di Donna),
  //   { thrustFrom: [...] } (a thrust while the attacker's guard is in those families)
  // answerOnly: an answer that can't open an attack (its From is "Any": it works from wherever you stand)
  // target: upper | lower | any | hands — the opening it hits. indesTarget: when played as an answer (default: same)
  // breaks: families it breaks; end: the family it ends in, when not the default for its line
  // follow: a feint's follow-up { line, target }
  // eq: equivalents in the other schools
  const C = (o) => o;
  const MASTER_CUTS = {
    zornhau: C({ tech: "zornhau", n: 0, line: "desc", from: ["high"], answers: ["desc"], target: "upper", result: "Indes, upper opening", lesson: "A strong diagonal cut from the shoulder takes his line and his opening at once.", eq: { fiore: "Fendente" } }),
    zwerchhau: C({ tech: "zwerchhau", n: 0, line: "horiz", from: ["high", "highpoint"], answers: ["desc", "horiz"], target: "upper", breaks: ["high"], result: "Indes, upper. Breaks High", lesson: "Cut across with the hilt high so your hands cover your head as you strike.", eq: { fiore: "Mezzano" } }),
    krumphau: C({ tech: "krumphau", n: 0, line: "desc", from: ["high"], answers: ["thrust"], target: "hands", breaks: ["highpoint"], result: "Indes, hits the hands. Breaks High point", lesson: "Strike across with crossed hands onto his hands as you step wide.", eq: { fiore: "Rompere di Punta" } }),
    schielhau: C({ tech: "schielhau", n: 0, line: "desc", from: ["high"], answers: ["desc", { thrustFrom: ["middlepoint", "longpoint"] }], target: "upper", breaks: ["middlepoint", "longpoint"], result: "Indes, upper. Breaks Middle and Long point", lesson: "A short-edge cut that beats the strong overhead striker and the extended point.", eq: {} }),
    scheitelhau: C({ tech: "scheitelhau", n: 0, line: "desc", from: ["high"], answers: ["rise"], target: "upper", breaks: ["low"], result: "Indes, upper. Breaks Low", lesson: "A vertical cut at full reach outruns any blow rising from below.", eq: { fiore: "Fendente" } }),
  };
  const card = (base, over) => Object.assign({}, base, over);
  const DECKS = {
    liechtenauer: [
      card(MASTER_CUTS.zornhau, { n: 4 }),
      card(MASTER_CUTS.zwerchhau, { n: 3 }),
      card(MASTER_CUTS.krumphau, { n: 3 }),
      card(MASTER_CUTS.schielhau, { n: 3 }),
      card(MASTER_CUTS.scheitelhau, { n: 3 }),
      { tech: "oberhau", n: 2, line: "desc", from: ["high", "highpoint"], answers: [], target: "upper", result: "Attack an upper opening", lesson: "A plain cut from above: honest, but easy to answer.", eq: { meyer: "Oberhau", fiore: "Fendente" } },
      { tech: "unterhau", n: 2, line: "rise", from: ["low", "middlepoint"], answers: [], target: "lower", result: "Attack a lower opening", lesson: "A rising cut from below.", eq: { meyer: "Unterhau", fiore: "Sottano" } },
      { tech: "stich", n: 2, line: "thrust", from: ["highpoint", "middlepoint"], fromGuards: ["alber"], answers: [], target: "any", result: "Attack any opening", lesson: "Thrust from the pointing guards, or upward out of Alber.", eq: { fiore: "Punta" } },
      { tech: "absetzen", n: 2, line: "thrust", from: ["highpoint", "middlepoint"], requires: ["highpoint", "middlepoint"], answers: ["thrust", "rise"], target: "upper", result: "Indes thrust, upper", lesson: "Turn his attack aside with your own thrust, landing as you deflect.", eq: { fiore: "Scambiar di Punta" } },
      { tech: "durchwechseln", n: 2, line: "thrust", from: "any", answers: ["desc"], answerOnly: true, target: "upper", result: "Indes thrust to the other side", lesson: "As his blow comes for your blade, slip your point under it and thrust on the other side.", eq: { meyer: "Durchwechseln", fiore: "Colpo di Villano" } },
      { tech: "ueberlaufen", n: 1, line: "desc", from: "any", answers: [{ lower: true }], answerOnly: true, target: "upper", result: "Indes, upper", lesson: "Whoever strikes low, strike high over him: the longer reach lands first.", eq: {} },
      { tech: "nachreisen", n: 2, line: "desc", from: "any", answers: [{ punish: true }], answerOnly: true, target: "upper", result: "Indes, upper", lesson: "Strike as he winds up, changes guard or steps away.", eq: { meyer: "Nachreisen" } },
      { tech: "fehler", n: 1, line: "feint", from: "any", answers: [], target: "upper", follow: { line: "desc", target: "upper" }, result: "Follow-up: Descending at the opposite upper opening", lesson: "Threaten one opening to draw his cover, then strike the other.", eq: { meyer: "Blendhau, Wechselhau", fiore: "Punta from Posta Longa" } },
    ],
    meyer: [
      card(MASTER_CUTS.zornhau, { n: 2, lesson: "A strong diagonal cut from the shoulder." }),
      card(MASTER_CUTS.zwerchhau, { n: 2, lesson: "Cut across with the hilt high to cover your head." }),
      card(MASTER_CUTS.krumphau, { n: 2, lesson: "Cross your hands and strike onto his hands." }),
      card(MASTER_CUTS.schielhau, { n: 2, lesson: "Short-edge cut against the strong striker and the long point." }),
      card(MASTER_CUTS.scheitelhau, { n: 2, lesson: "A vertical cut at full reach outruns the rising blow." }),
      { tech: "oberhau", n: 1, line: "desc", from: ["high", "highpoint"], answers: [], target: "upper", result: "Attack an upper opening", lesson: "The basic straight cut from above.", eq: { liechtenauer: "Oberhau", fiore: "Fendente" } },
      { tech: "mittelhau", n: 2, line: "horiz", from: ["high", "highpoint", "lowrear"], answers: [], target: "upper", result: "Attack an upper opening", lesson: "A level cut across the body.", eq: { fiore: "Mezzano" } },
      { tech: "stich", n: 2, line: "thrust", from: ["highpoint", "middlepoint", "longpoint"], fromGuards: ["alber"], answers: [], target: "any", result: "Attack any opening", lesson: "Thrust from the pointing guards and Langort, or upward out of Alber.", eq: { fiore: "Punta" } },
      { tech: "unterhau", n: 1, line: "rise", from: ["low", "middlepoint", "lowrear"], answers: [], target: "lower", result: "Attack a lower opening", lesson: "The straight cut rising from below.", eq: { liechtenauer: "Unterhau", fiore: "Sottano" } },
      { tech: "kronhau", n: 2, line: "rise", from: ["low", "middlepoint"], requires: ["low", "middlepoint"], answers: ["desc"], target: "upper", end: "highpoint", result: "Indes short-edge cut, upper. Ends High point", lesson: "Catch his high cut on your raised crossguard, then cut with the short edge.", eq: {} },
      { tech: "glitzhau", n: 2, line: "desc", from: ["high"], answers: ["desc"], target: "upper", result: "Indes, upper", lesson: "Clash into his high cut and redirect it suddenly into your strike.", eq: {} },
      { tech: "prellhau", n: 2, line: "desc", from: ["high"], answers: [], target: "upper", rebound: true, result: "Attack, upper. If answered by a cut, that answer is cancelled and the Prellhau strikes again at the opposite upper opening", lesson: "Strike his blade with the flat and let it rebound to the other side.", eq: {} },
      { tech: "kniechelhau", n: 1, line: "desc", from: ["highpoint", "middlepoint"], answers: [], target: "hands", result: "Attack the hands", lesson: "Cut at his hands where they are closest to you.", eq: {} },
      { tech: "sturzhau", n: 1, line: "desc", from: ["highpoint"], answers: [], target: "upper", result: "Attack an upper opening", lesson: "Drop the point down over his cover from a high guard.", eq: {} },
      { tech: "blendhau", n: 1, line: "feint", from: "any", answers: [], target: "upper", follow: { line: "horiz", target: "upper" }, result: "Follow-up: Horizontal short-edge cut at the opposite upper opening", lesson: "A deceptive cut that hides its real line until the last moment.", eq: { liechtenauer: "Fehler" } },
      { tech: "wechselhau", n: 1, line: "feint", from: "any", answers: [], target: "upper", follow: { line: "rise", target: "lower" }, result: "Follow-up: Rising at the opposite lower opening", lesson: "Change from one line to the other in the middle of the cut.", eq: { liechtenauer: "Fehler" } },
      { tech: "durchwechseln", n: 2, line: "thrust", from: "any", answers: ["desc"], answerOnly: true, target: "upper", result: "Indes thrust to the other side", lesson: "Slip your point under his blow and thrust on the other side.", eq: { liechtenauer: "Durchwechseln", fiore: "Colpo di Villano" } },
      { tech: "nachreisen", n: 2, line: "desc", from: "any", answers: [{ punish: true }], answerOnly: true, target: "upper", result: "Indes, upper", lesson: "Strike as he winds up, changes guard or steps away.", eq: { liechtenauer: "Nachreisen" } },
    ],
    fiore: [
      { tech: "fendente", n: 6, line: "desc", from: ["high", "highpoint"], answers: ["desc", { donna: ["desc", "rise", "horiz"] }], requires: ["high"], target: "upper", result: "Attack or Indes, upper", lesson: "The great diagonal blow from the shoulder.", eq: { liechtenauer: "Oberhau, Zornhau", meyer: "Oberhau, Zornhau" } },
      { tech: "sottano", n: 4, line: "rise", from: ["low", "lowrear"], answers: [{ donna: ["desc", "rise", "horiz"] }], target: "lower", result: "Attack or Indes, lower", lesson: "The rising blow, natural from the low guards.", eq: { liechtenauer: "Unterhau", meyer: "Unterhau" } },
      { tech: "mezzano", n: 3, line: "horiz", from: ["high", "highpoint", "lowrear"], answers: [{ donna: ["desc", "rise", "horiz"] }], target: "upper", result: "Attack or Indes, upper", lesson: "The level blow across the body.", eq: { liechtenauer: "Zwerchhau", meyer: "Mittelhau" } },
      { tech: "punta", n: 4, line: "thrust", from: ["highpoint", "middlepoint", "longpoint"], fromGuards: ["dente_di_zenghiaro"], answers: [], target: "any", result: "Attack any opening. From Dente di Zenghiaro it rises into the face", lesson: "The thrust is present in every guard that points at him.", eq: { liechtenauer: "Stich", meyer: "Stich" } },
      { tech: "colpo_di_villano", n: 3, line: "thrust", from: "any", answers: ["desc"], answerOnly: true, target: "upper", result: "Indes thrust to the chest", lesson: "Wait for his big blow in a narrow stance, step off the line, meet it at the middle of your sword, then thrust.", eq: { liechtenauer: "Durchwechseln", meyer: "Kronhau" } },
      { tech: "scambiar_di_punta", n: 3, line: "thrust", from: "any", answers: ["thrust"], answerOnly: true, target: "upper", result: "Indes thrust, upper", lesson: "Step off the line with arms low and point high, and send your thrust in as his goes past.", eq: { liechtenauer: "Absetzen" } },
      { tech: "rompere_di_punta", n: 2, line: "desc", from: "any", answers: ["thrust"], answerOnly: true, target: "upper", result: "Indes, upper", lesson: "Beat his thrust down to the ground, then strike his head.", eq: { liechtenauer: "Krumphau", meyer: "Krumphau" } },
      { tech: "passare", n: 5, line: "foot", from: "any", answers: ["desc", "rise", "horiz", "thrust"], answerOnly: true, target: null, result: "Void", lesson: "Step out of the line of his attack, so it finds nothing.", eq: {} },
    ],
  };
  for (const [school, deck] of Object.entries(DECKS)) {
    deck.forEach((c) => { c.school = school; c.id = school + ":" + c.tech; const t = TECH[c.tech]; c.name = t.name; c.en = t.en; });
    const total = deck.reduce((s, c) => s + c.n, 0);
    if (total !== 30) console.warn("Krieg: the " + school + " deck has " + total + " cards, not 30");
  }

  // ---------- historical plays (rules p. 13) ----------
  const PLAYS = {
    versetzen: { name: "Versetzen (the break)", lesson: "A master cut broke his guard and landed." },
    zwerch: { name: "Zwerch against Zwerch", lesson: "You answered a Zwerchhau with a Zwerchhau and it landed." },
    nachreisen: { name: "Nachreisen", lesson: "You punished a guard change, recovery or withdrawal and it landed." },
    kronhau: { name: "Kronhau against the Oberhau", lesson: "You answered a descending cut with Kronhau and it landed." },
    prellhau: { name: "Prellhau rebound", lesson: "The rebound strike of a Prellhau landed." },
    colpo: { name: "Colpo di Villano", lesson: "You answered a descending cut with Colpo di Villano and the thrust landed." },
    thrust: { name: "Exchange or break of the thrust", lesson: "You answered a thrust with Scambiar di Punta or Rompere di Punta and it landed." },
    counter: { name: "Counter-remedy", lesson: "A hit landed at the counter-remedy step of the chain." },
  };

  const LINES = { desc: "Descending", rise: "Rising", horiz: "Horizontal", thrust: "Thrust", feint: "Feint", foot: "Footwork" };
  const LINE_IT = { desc: "fendente", rise: "sottano", horiz: "mezzano", thrust: "punta" };
  const LINE_DE = { desc: "Oberhau", rise: "Unterhau", horiz: "Mittelhau", thrust: "Stich" };
  // the default end guard family for each line (rules p. 4)
  const END_OF = { desc: "low", rise: "highpoint", horiz: "highpoint", thrust: "longpoint" };

  // which side's version of a Posta hut guard Krieg draws (default: the first side the guard uses, usually the right)
  const GUARD_SIDE = { posta_di_donna: "left" };
  // House rule (2026-12-03, the player's call): every descending cut also answers a thrust, beating the point aside from
  // above. Rising and horizontal cuts don't. A card's own conditions still apply (Fendente needs High).
  for (const deck of Object.values(DECKS)) for (const c of deck) {
    if (c.line !== "desc") continue;
    const rest = (c.answers || []).filter((a) => a !== "thrust" && !(a && a.thrustFrom)); // a plain "thrust" covers these
    c.answers = [...rest, "thrust"];
  }

  window.KRIEG = { FAMILIES, GUARD_SIDE, SCHOOLS, TECH, DECKS, PLAYS, LINES, LINE_IT, LINE_DE, END_OF, WIN: 7, XP_WIN: 10000, XP_LOSS: 1500, HAND: 5, MAX_DOUBLES: 3, MAX_CHANGES: 2 };
})();
