/* Kardiyo Atlas — sentetik EKG motoru: ritim olayları, dalga sentezi, 12 derivasyon çizimi, monitör, kalp senkronu */
window.KA = window.KA || {};
(function () {
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const g = (x, c, a, w) => { const z = (x - c) / w; return a * Math.exp(-z * z); };
  const env = (dt, dur) => (dt < 0 || dt > dur) ? 0 : Math.sin(Math.PI * dt / dur);
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const LEADS = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  const BASE = ['I', 'II', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  const NORMAL = {
    I: { p: .08, q: -.04, r: .7, s: -.1, t: .22 }, II: { p: .14, q: -.06, r: 1.15, s: -.18, t: .33 },
    V1: { p: .06, p2: -.05, r: .22, s: -1.05, t: .06 }, V2: { p: .08, r: .42, s: -1.35, t: .45 },
    V3: { p: .08, r: .85, s: -.85, t: .5 }, V4: { p: .08, q: -.03, r: 1.45, s: -.45, t: .48 },
    V5: { p: .08, q: -.06, r: 1.45, s: -.22, t: .38 }, V6: { p: .08, q: -.06, r: 1.15, s: -.12, t: .3 }
  };
  // Normal olmayan QRS morfolojileri (sadece I, II ve V derivasyonları; diğerleri türetilir)
  const W = (a, b = 0, c = .4) => ({ qrs: [[55, a, 30], ...(b ? [[120, b, 22]] : [])], t: c, tw: 65 });
  const MORPH = {
    pvc: { I: W(.7, -.15, -.3), II: W(1.35, -.25, -.5), V1: W(1.1, 0, -.4), V2: W(.9, 0, -.3), V3: W(.3, -.5, .1), V4: W(-.5, 0, .3), V5: W(-.9, 0, .4), V6: W(-.9, 0, .35) },
    esc: { I: W(.6, -.1, -.25), II: W(1.0, -.2, -.35), V1: W(-1.2, 0, .35), V2: W(-1.4, 0, .4), V3: W(-.9, 0, .3), V4: W(.4, -.4, 0), V5: W(.9, 0, -.25), V6: W(.9, 0, -.25) },
    paced: { I: W(.8, 0, -.3), II: W(-1.0, 0, .35), V1: W(-1.3, 0, .35), V2: W(-1.4, 0, .4), V3: W(-1.0, 0, .3), V4: W(-.6, 0, .2), V5: W(-.3, .4, 0), V6: W(.35, 0, -.1) },
    bb: { I: { qrs: [[38, .6, 12], [92, -.3, 20]], t: .2 }, II: { qrs: [[38, 1, 12], [92, -.25, 20]], t: .3 }, V1: { qrs: [[28, .25, 10], [55, -.4, 10], [100, .75, 15]], t: -.2 }, V2: { qrs: [[28, .35, 10], [58, -.6, 10], [100, .5, 15]], t: -.1 }, V3: { r: .8, s: -.7, t: .3 }, V4: { r: 1.3, s: -.5, t: .4 }, V5: { qrs: [[40, 1.2, 12], [92, -.35, 20]], t: .3 }, V6: { qrs: [[40, 1.0, 12], [92, -.3, 20]], t: .25 } }
  };
  MORPH.vt = MORPH.pvc;

  /* ---------- şablon derleme ---------- */
  const cache = new WeakMap();
  function compile(tp) {
    if (cache.has(tp)) return cache.get(tp);
    const k = tp.k || 1; let comps;
    if (tp.qrs) comps = tp.qrs.map(([c, a, w]) => [c * k, a, w * k]);
    else { comps = []; if (tp.q) comps.push([12 * k, tp.q, 7 * k]); if (tp.r) comps.push([38 * k, tp.r, 12 * k]); if (tp.s) comps.push([62 * k, tp.s, 10 * k]); if (tp.r2) comps.push([92 * k, tp.r2, 12 * k]); }
    if (tp.delta) comps.push([10, tp.delta, 20]);
    let J = 0; comps.forEach(([c, a, w]) => { if (Math.abs(a) > .05) J = Math.max(J, c + 1.5 * w); });
    const o = { comps, J: Math.max(J, 70), st: tp.st || 0, t: tp.t || 0, tw: tp.tw || 52, u: tp.u || 0, j: tp.j || 0, p: tp.p || 0, p2: tp.p2 || 0, pr: tp.pr || 0, sp: tp.spike || 0 };
    cache.set(tp, o); return o;
  }
  function beat(c, x, qt, amp = 1) { // x: QRS başlangıcına göre ms
    if (x < -40 || x > qt + 160) return 0;
    let v = 0; for (const [cc, a, w] of c.comps) v += g(x, cc, a * amp, w);
    const tc = qt - 78; const tw = x < tc ? c.tw : c.tw * .72;
    v += g(x, tc, c.t, tw);
    if (c.st) v += c.st * ss(c.J - 8, c.J + 22, x) * (1 - ss(tc - 5, tc + 70, x));
    if (c.u) v += g(x, qt + 65, c.u, 34);
    if (c.j) v += g(x, c.J - 4, c.j, 10);
    if (c.sp) v += g(x, -3, c.sp, 1.6);
    return v;
  }
  function pwave(c, x, pr, pa = 1) { if (x < 0 || x > Math.max(pr, 115) + 10) return 0; let v = g(x, 42, c.p * pa, 19) + g(x, 78, c.p2 * pa, 16); if (c.pr && pr > 100) v += c.pr * ss(100, 112, x) * (1 - ss(pr - 14, pr - 3, x)); return v; }

  /* ---------- ritim olay üreticileri ---------- */
  const D = 24000;
  const QT = rr => Math.max(260, Math.min(470, 405 * Math.sqrt(rr / 1000)));
  function sinusRun(ev, from, to, rate, o = {}) {
    let t = from, i = 0; const rr0 = 60000 / rate;
    while (t < to) {
      let rr = rr0; if (o.sa) rr = rr0 * (1 + .2 * Math.sin(2 * Math.PI * t / 4200));
      const pr = o.pr || 160;
      ev.push({ t, k: 'P', pr, sp: o.aspike });
      ev.push({ t: t + pr, k: 'Q', m: o.m || 'n', qt: o.qt || QT(rr), sp: o.vspike });
      t += rr; i++;
    }
    return t;
  }
  const GEN = {
    nsr: () => { const ev = []; sinusRun(ev, 300, D, 72); return { ev }; },
    sb: () => { const ev = []; sinusRun(ev, 300, D, 42); return { ev }; },
    st: () => { const ev = []; sinusRun(ev, 200, D, 128); return { ev }; },
    sa: () => { const ev = []; sinusRun(ev, 300, D, 70, { sa: 1 }); return { ev }; },
    sss: () => { const ev = []; let t = sinusRun(ev, 300, 5000, 68); t += 2600; t = sinusRun(ev, t, 14000, 52); t += 3000; sinusRun(ev, t, D, 60); return { ev }; },
    avb1: () => { const ev = []; sinusRun(ev, 200, D, 66, { pr: 320 }); return { ev }; },
    wpw: () => { const ev = []; sinusRun(ev, 200, D, 76, { pr: 100, m: 'delta' }); return { ev, fx: ['kent', 'conduct'] }; },
    mob1: () => { const ev = []; let t = 200; const prs = [170, 260, 320, 0]; let i = 0; while (t < D) { const pr = prs[i % 4]; if (pr) { ev.push({ t, k: 'P', pr }); ev.push({ t: t + pr, k: 'Q', m: 'n', qt: 380 }); } else ev.push({ t, k: 'P', pr: 200, blk: 1 }); t += 760; i++; } return { ev }; },
    mob2: () => { const ev = []; let t = 200, i = 0; while (t < D) { if (i % 3 === 2) ev.push({ t, k: 'P', pr: 180, blk: 1 }); else { ev.push({ t, k: 'P', pr: 180 }); ev.push({ t: t + 180, k: 'Q', m: 'bb', qt: 380 }); } t += 740; i++; } return { ev }; },
    avb3: () => { const ev = []; for (let t = 150; t < D; t += 700) ev.push({ t, k: 'P', pr: 200, blk: 1 }); for (let t = 500; t < D; t += 1650) ev.push({ t, k: 'Q', m: 'esc', qt: 470 }); return { ev }; },
    jr: () => { const ev = []; for (let t = 300; t < D; t += 1150) { ev.push({ t: t - 70, k: 'P', pr: 70, retro: 1 }); ev.push({ t, k: 'Q', m: 'n', qt: 420 }); } return { ev }; },
    aivr: () => { const ev = []; for (let t = 300; t < D; t += 900) ev.push({ t, k: 'Q', m: 'esc', qt: 440, foc: 1 }); return { ev }; },
    pac: () => { const ev = []; let t = 300, i = 0; while (t < D) { const prem = i % 4 === 3; if (prem) { ev.push({ t, k: 'P', pr: 150, pa: .55, ect: 1 }); ev.push({ t: t + 150, k: 'Q', m: 'n', qt: 360 }); t += 900; } else { ev.push({ t, k: 'P', pr: 160 }); ev.push({ t: t + 160, k: 'Q', m: 'n', qt: 390 }); t += i % 4 === 2 ? 520 : 820; } i++; } return { ev }; },
    pvc: () => { const ev = []; let t = 300; while (t < D) { ev.push({ t, k: 'P', pr: 160 }); ev.push({ t: t + 160, k: 'Q', m: 'n', qt: 390 }); ev.push({ t: t + 160 + 480, k: 'Q', m: 'pvc', qt: 420, foc: 1 }); t += 1640; } return { ev }; },
    af: (seed = 3) => { const r = rng(seed), ev = []; let t = 250; while (t < D) { ev.push({ t, k: 'Q', m: 'n', qt: 330 }); t += 545 * (.55 + r() * .9); } return { ev, cont: 'af' }; },
    afs: (seed = 5) => { const r = rng(seed), ev = []; let t = 250; while (t < D) { ev.push({ t, k: 'Q', m: 'n', qt: 370 }); t += 780 * (.6 + r() * .8); } return { ev, cont: 'af' }; },
    aflut: () => { const ev = []; for (let t = 290; t < D; t += 400) ev.push({ t, k: 'Q', m: 'n', qt: 320 }); return { ev, cont: 'flut' }; },
    aflut4: () => { const ev = []; for (let t = 290; t < D; t += 800) ev.push({ t, k: 'Q', m: 'n', qt: 380 }); return { ev, cont: 'flut' }; },
    mat: (seed = 9) => { const r = rng(seed), ev = []; let t = 200; while (t < D) { const pr = 120 + r() * 90; ev.push({ t, k: 'P', pr, pa: (.5 + r() * 1.3) * (r() < .2 ? -1 : 1) }); ev.push({ t: t + pr, k: 'Q', m: 'n', qt: 330 }); t += 470 + r() * 200; } return { ev }; },
    avnrt: () => { const ev = []; let t = sinusRun(ev, 200, 2800, 75); ev.push({ t: t - 330, k: 'P', pr: 270, pa: .6, ect: 1 }); let q = t - 330 + 270; while (q < D - 6000) { ev.push({ t: q, k: 'Q', m: 'n', qt: 260, re: 'avnrt', rr: 330 }); ev.push({ t: q + 45, k: 'P', pr: 40, retro: 1, pa: .5, nq: 1 }); q += 330; } sinusRun(ev, q + 400, D, 75); return { ev }; },
    avrt: () => { const ev = []; let q = 300; while (q < D) { ev.push({ t: q, k: 'Q', m: 'n', qt: 260, re: 'avrt', rr: 300 }); ev.push({ t: q + 130, k: 'P', pr: 40, retro: 1, pa: .6, nq: 1 }); q += 300; } return { ev, fx: ['kent', 'conduct'] }; },
    vt: () => { const ev = []; for (let q = 200; q < D; q += 350) ev.push({ t: q, k: 'Q', m: 'vt', qt: 330, re: 'vt', rr: 350 }); for (let p = 120; p < D; p += 820) ev.push({ t: p, k: 'P', pr: 0, pa: .7, nq: 1 }); return { ev, fx: ['scar-lv'] }; },
    tdp: () => { const ev = []; let t = sinusRun(ev, 200, 4200, 55, { qt: 600 }); const last = ev.filter(e => e.k === 'Q').pop(); const s = last.t + 470; ev.push({ t: s, k: 'Q', m: 'pvc', qt: 300, foc: 1 }); const e = s + 7500; sinusRun(ev, e + 600, D, 58, { qt: 590 }); return { ev, cont: 'tdp', win: [[s + 250, e]] }; },
    vf: () => ({ ev: [], cont: 'vf' }),
    asys: () => ({ ev: [], cont: 'flat' }),
    paced: () => { const ev = []; for (let t = 200; t < D; t += 860) { ev.push({ t, k: 'P', pr: 170, sp: 1.2, pace: 'a' }); ev.push({ t: t + 170, k: 'Q', m: 'paced', qt: 420, pace: 'v' }); } return { ev, fx: ['pacer'] }; },
    vpaced: () => { const ev = []; for (let t = 200; t < D; t += 860) ev.push({ t, k: 'Q', m: 'paced', qt: 420, pace: 'v' }); for (let p = 500; p < D; p += 1000) ev.push({ t: p, k: 'P', pr: 0, blk: 1, nq: 1 }); return { ev, fx: ['pacer'] }; },
    pea: () => { const ev = []; sinusRun(ev, 300, D, 60, { qt: 440 }); return { ev, pea: 1 }; }
  };

  function build(key, opt = {}) {
    const fn = GEN[key] || GEN.nsr; const r = fn(opt.seed);
    const ev = r.ev.sort((a, b) => a.t - b.t);
    if (opt.rate && key === 'sinus') { /* reserved */ }
    return { key, P: ev.filter(e => e.k === 'P'), Q: ev.filter(e => e.k === 'Q'), cont: r.cont, win: r.win, fx: r.fx || [], pea: r.pea, seed: opt.seed || 1 };
  }
  function sinusFor(rate, pr, qt, m) { const ev = []; sinusRun(ev, 250, 11000, rate, { pr, qt, m }); return { key: 'sinus', P: ev.filter(e => e.k === 'P'), Q: ev.filter(e => e.k === 'Q'), fx: [] }; }

  function lowerBound(arr, t) { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m].t < t) lo = m + 1; else hi = m; } return lo; }

  /* sürekli (fibrilasyon vb.) sinyaller; lead: derivasyon ölçeği */
  const CONT_AMP = { af: { I: .03, II: .06, V1: .11, V2: .07, V3: .05, V4: .04, V5: .03, V6: .03 }, flut: { I: .04, II: -.24, V1: .14, V2: .1, V3: .06, V4: .05, V5: .04, V6: .03 } };
  function contVal(rh, t, lead) {
    const c = rh.cont; if (!c) return 0;
    if (c === 'af') { const a = (CONT_AMP.af[lead] ?? .04); return a * (Math.sin(t * .0377 + 1) * .6 + Math.sin(t * .0471 + 2.3) * .5 + Math.sin(t * .0293 + .7) * .45 + Math.sin(t * .0561) * .3); }
    if (c === 'flut') { const a = (CONT_AMP.flut[lead] ?? .05); const ph = (t % 200) / 200; const saw = ph < .78 ? -ph / .78 : -1 + (ph - .78) / .22; return a * (saw + .5) * 1.6; }
    if (c === 'vf') { const s = lead === 'I' ? .7 : lead === 'II' ? 1 : .9; const m = .6 + .4 * Math.sin(t * .0011); return s * m * (.45 * Math.sin(t * .031) + .3 * Math.sin(t * .0437 + 1.1) + .2 * Math.sin(t * .0213 + 2)); }
    if (c === 'tdp') { for (const [a, b] of rh.win || []) if (t >= a && t <= b) { const x = t - a; const fade = ss(0, 400, x) * (1 - ss(b - a - 500, b - a, x)); const envl = Math.sin(Math.PI * x / 1700); const s = lead === 'I' ? .7 : lead === 'V1' ? -.8 : 1; return s * fade * 1.25 * envl * Math.sin(2 * Math.PI * x / 230); } return 0; }
    if (c === 'flat') return .015 * Math.sin(t * .002);
    return 0;
  }
  function tplFor(leads, lead, m) { if (!m || m === 'n' || m === 'delta') return leads[lead]; return (MORPH[m] && MORPH[m][lead]) || leads[lead]; }
  /* tek bir temel derivasyonda t anındaki gerilim */
  function sampleBase(rh, leads, lead, t, opt = {}) {
    let v = 0;
    const qi = lowerBound(rh.Q, t - 900);
    for (let i = qi; i < rh.Q.length && rh.Q[i].t < t + 50; i++) {
      const e = rh.Q[i]; const tp = tplFor(leads, lead, e.m); const c = compile(tp);
      let amp = 1; if (opt.alt) amp = (i % 2 ? 1 - opt.alt : 1);
      v += beat(c, t - e.t, e.qt, amp);
      if (e.m === 'delta' && !tp.delta) v += g(t - e.t, 6, .3 * Math.sign(c.comps.reduce((s, x) => s + x[1], 0) || 1), 20);
      if (e.pace === 'v') v += g(t - e.t, -3, 1.6, 1.6);
    }
    const pi = lowerBound(rh.P, t - 500);
    for (let i = pi; i < rh.P.length && rh.P[i].t < t + 10; i++) {
      const e = rh.P[i]; const c = compile(leads[lead]); let pa = e.pa || 1; if (e.retro) pa = -Math.abs(pa) * (lead === 'I' ? .3 : 1);
      v += pwave(c, t - e.t, e.pr || 160, pa);
      if (e.pace === 'a') v += g(t - e.t, -2, 1.2, 1.4);
    }
    v += contVal(rh, t, lead);
    return v * (opt.volt || 1);
  }
  function sampleLead(rh, leads, lead, t, opt) {
    if (BASE.includes(lead)) return sampleBase(rh, leads, lead, t, opt);
    const I = sampleBase(rh, leads, 'I', t, opt), II = sampleBase(rh, leads, 'II', t, opt);
    switch (lead) { case 'III': return II - I; case 'aVR': return -(I + II) / 2; case 'aVL': return I - II / 2; case 'aVF': return II - I / 2; }
    return 0;
  }

  /* ---------- desen (12 derivasyon) ---------- */
  function makeLeads(pat = {}) {
    const L = {};
    for (const k of BASE) {
      let o = Object.assign({}, NORMAL[k]);
      if (pat.set) Object.assign(o, pat.set);
      if (pat.scale) for (const f in pat.scale) if (o[f] != null) o[f] *= pat.scale[f];
      if (pat.leads && pat.leads[k]) Object.assign(o, pat.leads[k]);
      if (pat.k && !o.k) o.k = pat.k;
      L[k] = o;
    }
    return L;
  }
  function patternRhythm(pat) {
    if (pat.rhythm && pat.rhythm !== 'sinus') return build(pat.rhythm);
    const rate = pat.rate || 72, rr = 60000 / rate;
    return sinusFor(rate, pat.pr || 160, pat.qt || QT(rr));
  }
  function netArea(rh, leads, lead) { const q = rh.Q.find(e => e.t > 800) || rh.Q[0]; if (!q) return 0; let s = 0; for (let x = -10; x < 140; x += 2) s += sampleLead(rh, leads, lead, q.t + x, {}) - sampleLead(rh, leads, lead, q.t - 20, {}); return s; }
  function axisOf(pat) { const L = makeLeads(pat), rh = patternRhythm(pat); const I = netArea(rh, L, 'I'), F = netArea(rh, L, 'aVF'); return Math.round(Math.atan2(F, I) * 180 / Math.PI); }

  /* ---------- çizim yardımcıları ---------- */
  function cssv(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#000'; }
  function resolveColor(v, el) { const d = document.createElement('i'); d.style.color = v; (el || document.body).appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }
  function paper(ctx, w, h, mm) {
    const c1 = resolveColor('var(--grid1)'), c2 = resolveColor('var(--grid2)'), bg = resolveColor('var(--paper)');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 1; ctx.strokeStyle = c1; ctx.beginPath();
    for (let x = 0; x <= w; x += mm) { ctx.moveTo(Math.round(x) + .5, 0); ctx.lineTo(Math.round(x) + .5, h); }
    for (let y = 0; y <= h; y += mm) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(w, Math.round(y) + .5); }
    if (mm >= 2.2) ctx.stroke();
    ctx.strokeStyle = c2; ctx.beginPath();
    for (let x = 0; x <= w; x += mm * 5) { ctx.moveTo(Math.round(x) + .5, 0); ctx.lineTo(Math.round(x) + .5, h); }
    for (let y = 0; y <= h; y += mm * 5) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(w, Math.round(y) + .5); }
    ctx.stroke();
  }
  function setupCanvas(cv, hCss) { const dpr = Math.min(2, window.devicePixelRatio || 1); const w = cv.clientWidth || cv.parentElement.clientWidth; cv.width = Math.round(w * dpr); cv.height = Math.round(hCss * dpr); cv.style.height = hCss + 'px'; const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return { ctx, w, h: hCss }; }

  /* 12 derivasyon: 3x4 + DII ritim şeridi */
  function draw12(cv, pat, opt = {}) {
    const narrow = (cv.parentElement.clientWidth || 800) < 560;
    const leads = makeLeads(pat), rh = patternRhythm(pat), o = { alt: pat.alt, volt: pat.volt };
    const w0 = cv.parentElement.clientWidth || 800;
    const mm = narrow ? (w0 - 4) / 125 : (w0 - 4) / 252;
    const rowH = 25 * mm;
    let layout;
    if (narrow) { layout = [['I', 'aVR'], ['II', 'aVL'], ['III', 'aVF'], ['V1', 'V4'], ['V2', 'V5'], ['V3', 'V6']]; }
    else layout = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
    const rows = layout.length + 1;
    const H = rows * rowH + 6 * mm;
    const { ctx, w } = setupCanvas(cv, H);
    paper(ctx, w, H, mm);
    const trace = resolveColor('var(--trace)');
    const segMs = 2500, start = 1000; const colW = segMs / 40 * mm;
    const x0 = 6 * mm;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const plot = (lead, tStart, tLen, x, ymid) => {
      ctx.beginPath(); const n = Math.ceil(tLen / 40 * mm);
      for (let i = 0; i <= n; i++) { const t = tStart + i / mm * 40; const v = sampleLead(rh, leads, lead, t, o); const y = ymid - v * 10 * mm; i ? ctx.lineTo(x + i, y) : ctx.moveTo(x + i, y); }
      ctx.stroke();
    };
    ctx.strokeStyle = trace; ctx.lineWidth = Math.max(1.2, mm * .32);
    ctx.font = `700 ${Math.max(11, mm * 3)}px Public Sans, sans-serif`; ctx.fillStyle = trace;
    layout.forEach((row, r) => {
      const ym = (r + .62) * rowH + mm;
      // kalibrasyon
      ctx.beginPath(); ctx.moveTo(mm, ym); ctx.lineTo(2 * mm, ym); ctx.lineTo(2 * mm, ym - 10 * mm); ctx.lineTo(4.5 * mm, ym - 10 * mm); ctx.lineTo(4.5 * mm, ym); ctx.lineTo(5.6 * mm, ym); ctx.stroke();
      row.forEach((lead, c) => {
        const x = x0 + c * colW; plot(lead, start + c * segMs, segMs, x, ym);
        ctx.fillText(lead, x + 3, ym - 12 * mm + 2);
        if (c) { ctx.beginPath(); ctx.moveTo(x, ym - 3 * mm); ctx.lineTo(x, ym + 3 * mm); ctx.stroke(); }
      });
    });
    const yr = (rows - .38) * rowH + mm;
    const len = narrow ? 5000 : 10000;
    plot('II', start, len, x0, yr); ctx.fillText('II', x0 + 3, yr - 12 * mm + 2);
    ctx.font = `500 ${Math.max(10, mm * 2.4)}px Public Sans, sans-serif`; ctx.fillStyle = resolveColor('var(--mut)');
    ctx.fillText('25 mm/s · 10 mm/mV', w - 130, H - 6);
    cv._ecg = { mm, H, leads, rh };
    return cv._ecg;
  }
  /* tek derivasyon şerit (statik) */
  function drawStrip(cv, rh, lead = 'II', opt = {}) {
    const mm = opt.mm || 3.2, sec = opt.sec || ((cv.parentElement.clientWidth || 600) / mm / 25);
    const H = opt.h || 30 * mm; const { ctx, w } = setupCanvas(cv, H); paper(ctx, w, H, mm);
    const leads = opt.leads || makeLeads({}); const ym = H * .6;
    ctx.strokeStyle = resolveColor('var(--trace)'); ctx.lineWidth = 1.5; ctx.beginPath();
    for (let x = 0; x <= w; x++) { const t = (opt.t0 || 1000) + x / mm * 40; const v = sampleLead(rh, leads, lead, t, {}); const y = ym - v * 10 * mm; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.fillStyle = resolveColor('var(--trace)'); ctx.font = '700 12px Public Sans,sans-serif'; ctx.fillText(lead, 6, 14);
    cv._ecg = { mm, H }; return cv._ecg;
  }

  /* ---------- kalp animasyon durumu ---------- */
  function heartState(rh, t, pace = {}) {
    const s = { a: 0, v: 0, act: {}, dots: [] }; const A = s.act;
    const pi = lowerBound(rh.P, t - 1400);
    for (let i = pi; i < rh.P.length && rh.P[i].t <= t; i++) {
      const e = rh.P[i], dt = t - e.t;
      if (!e.retro) { A.sa = Math.max(A.sa || 0, env(dt, 50)); A.ra = Math.max(A.ra || 0, env(dt, 95)); A.la = Math.max(A.la || 0, env(dt - 25, 95)); }
      else { A.ra = Math.max(A.ra || 0, env(dt, 80)); A.la = Math.max(A.la || 0, env(dt, 80)); }
      if (e.pace === 'a') A.pacer = Math.max(A.pacer || 0, env(dt, 40));
      if (!rh.cont || rh.cont === 'tdp') s.a = Math.max(s.a, env(dt - 60, 170) * (rh.cont === 'af' ? 0 : 1));
      if (!e.retro && !e.nq) { if (e.blk) A.block = Math.max(A.block || 0, env(dt - 80, 260)); else if (e.pr > 60) A.av = Math.max(A.av || 0, dt > 70 && dt < e.pr - 25 ? .8 : 0); }
    }
    const qi = lowerBound(rh.Q, t - 1400);
    let lastQ = null;
    for (let i = qi; i < rh.Q.length && rh.Q[i].t <= t + 40; i++) {
      const e = rh.Q[i], dt = t - e.t;
      if (dt >= -40) lastQ = e.t <= t ? e : lastQ;
      const wide = e.m !== 'n' && e.m !== 'delta' && e.m !== 'bb';
      if (!wide) {
        A.his = Math.max(A.his || 0, env(dt + 38, 40)); A.bb = Math.max(A.bb || 0, env(dt + 15, 55)); A.purk = Math.max(A.purk || 0, env(dt - 15, 60));
        A.rv = Math.max(A.rv || 0, env(dt, 100)); A.lv = Math.max(A.lv || 0, env(dt, 100));
        if (e.m === 'delta' || rh.fx.includes('kent')) A.kent = Math.max(A.kent || 0, e.m === 'delta' ? env(dt + 20, 50) : 0);
        if (e.m === 'bb') A.rv = env(dt - 40, 100);
      } else {
        A.lv = Math.max(A.lv || 0, env(dt, 160)); A.rv = Math.max(A.rv || 0, env(dt - 50, 160));
        if (e.m === 'paced') { A.pacer = Math.max(A.pacer || 0, env(dt + 5, 40)); A.rv = Math.max(A.rv || 0, env(dt, 160)); A.lv = env(dt - 50, 160); }
      }
      if (e.re === 'avrt') A.kent = Math.max(A.kent || 0, env(dt - 80, 60));
      if (!rh.pea) s.v = Math.max(s.v, env(dt - 40, e.qt * .8) * (wide ? .75 : 1));
    }
    if (lastQ && lastQ.re && t - lastQ.t < (lastQ.rr || 400) + 10) {
      const ph = ((t - lastQ.t) / (lastQ.rr || 400)) % 1;
      if (lastQ.re === 'avnrt') s.dots.push([262 + 16 * Math.cos(ph * 6.283), 352 + 12 * Math.sin(ph * 6.283), '#ff4fd8', 6]);
      if (lastQ.re === 'vt') s.dots.push([470 + 34 * Math.cos(-ph * 6.283), 500 + 24 * Math.sin(-ph * 6.283), '#ff4fd8', 7]);
      if (lastQ.re === 'avrt') { const pts = [[262, 350], [340, 382], [372, 470], [440, 520], [510, 430], [512, 330], [460, 270], [330, 300], [262, 350]]; const L = pts.length - 1, f = ph * L, k = Math.floor(f), u = f - k; const a = pts[k], b = pts[k + 1]; s.dots.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, '#ff4fd8', 7]); }
    }
    if (rh.cont === 'af') s.flick = { atria: 1 };
    if (rh.cont === 'flut') { const ph = (t % 200) / 200; s.dots.push([172 + 62 * Math.cos(-ph * 6.283), 322 + 36 * Math.sin(-ph * 6.283), '#ff4fd8', 8]); A.ra = .25; }
    if (rh.cont === 'vf') { s.flick = { vent: 1 }; s.v = .1 * Math.random(); }
    if (rh.cont === 'tdp') for (const [a, b] of rh.win || []) if (t >= a && t <= b) { s.flick = { vent: 1 }; s.v = .1; }
    return s;
  }

  /* ---------- monitör (süpürmeli) ---------- */
  class Monitor {
    constructor(cv, opt = {}) { this.cv = cv; this.opt = opt; this.win = opt.win || 6000; this.segs = []; this.T = 0; this.speed = 1; this.paused = false; this.leads = makeLeads({}); this.resize(); }
    resize() { const r = setupCanvas(this.cv, this.opt.h || 150); this.ctx = r.ctx; this.w = r.w; this.h = r.h; }
    set(key, pre = null) {
      const rh = build(key, { seed: (Math.random() * 1e6) | 0 });
      const from = this.segs.length ? this.T : 0;
      if (pre) { this.segs.push({ from, rh: build(pre.key), off: from }); this.segs.push({ from: from + pre.dur, rh, off: from + pre.dur }); }
      else this.segs.push({ from, rh, off: from });
      if (this.segs.length > 6) this.segs.splice(0, this.segs.length - 6);
      this.key = key; this.rh = rh; return rh;
    }
    shockArt() { this.art = this.T; }
    seg(t) { let s = this.segs[0]; for (const x of this.segs) if (x.from <= t) s = x; return s; }
    local(t) { const s = this.seg(t); return { rh: s.rh, lt: ((t - s.off) % D + D) % D }; }
    sample(t) { if (this.art && t >= this.art && t < this.art + 120) { const x = t - this.art; return 4 * Math.exp(-x / 30) * Math.sin(x / 6); } const { rh, lt } = this.local(t); return sampleBase(rh, this.leads, 'II', lt); }
    hr() {
      const s = this.seg(this.T), rh = s.rh; if (rh.cont === 'vf' || rh.cont === 'flat') return '---';
      const lt = ((this.T - s.off) % D + D) % D; const arr = rh.Q.filter(e => e.t <= lt && e.t > lt - 6000);
      if (arr.length < 2) return '—'; const rr = (arr[arr.length - 1].t - arr[0].t) / (arr.length - 1); return Math.round(60000 / rr);
    }
    state() { const { rh, lt } = this.local(this.T); return heartState(rh, lt); }
    tick(dt) {
      if (!this.paused) this.T += dt * this.speed;
      const { ctx, w, h } = this; const win = this.win, T = this.T;
      ctx.fillStyle = '#0c1410'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(80,160,110,.12)'; ctx.lineWidth = 1; ctx.beginPath(); const mmx = w / (win / 40);
      for (let x = 0; x < w; x += mmx * 5) { ctx.moveTo(x, 0); ctx.lineTo(x, h); } for (let y = h % (mmx * 5); y < h; y += mmx * 5) { ctx.moveTo(0, y); ctx.lineTo(w, y); } ctx.stroke();
      const sweepStart = Math.floor(T / win) * win; const xT = (T - sweepStart) / win * w; const ym = h * .58, sc = Math.min(h * .3, 42);
      ctx.strokeStyle = '#54f08b'; ctx.lineWidth = 2; ctx.shadowColor = '#54f08b'; ctx.shadowBlur = 4; ctx.beginPath(); let pen = false;
      for (let x = 0; x < w; x += 1) {
        if (x > xT && x < xT + 14) { pen = false; continue; }
        const t = x <= xT ? sweepStart + x / w * win : sweepStart - win + x / w * win; if (t < 0) { pen = false; continue; }
        const y = ym - this.sample(t) * sc; if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#54f08b'; ctx.beginPath(); ctx.arc(xT, ym - this.sample(T) * sc, 3, 0, 7); ctx.fill();
    }
  }

  KA.ECG = { LEADS, NORMAL, MORPH, makeLeads, patternRhythm, sampleLead, draw12, drawStrip, axisOf, build, GEN, heartState, Monitor, paper, setupCanvas, resolveColor, D };
})();
