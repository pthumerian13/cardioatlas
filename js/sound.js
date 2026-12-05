/* Kalp sesi sentezi (Web Audio) + fonokardiyogram */
window.KA = window.KA || {};
(function () {
  const SR = 22050;
  function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 * 2 - 1; }; }
  // cycle: RR = 800 ms, S1 = 40 ms, S2 = 370 ms
  function render(spec, cycles = 4, rr = 800) {
    const n = Math.round(SR * rr / 1000 * cycles), out = new Float32Array(n), r = rnd(7);
    const thump = (t0, f, dur, amp) => { const i0 = Math.round(t0 / 1000 * SR), len = Math.round(dur / 1000 * SR); for (let i = 0; i < len && i0 + i < n; i++) { if (i0 + i < 0) continue; const t = i / SR; const e = Math.sin(Math.PI * i / len) ** 2; out[i0 + i] += amp * e * (Math.sin(2 * Math.PI * f * t) + .5 * Math.sin(2 * Math.PI * f * 1.9 * t + 1)); } };
    const noise = (t0, t1, envf, lo, hi, amp) => {
      const i0 = Math.round(t0 / 1000 * SR), i1 = Math.round(t1 / 1000 * SR); let lp = 0, lp2 = 0, hp = 0, prev = 0;
      const aL = Math.exp(-2 * Math.PI * hi / SR), aH = Math.exp(-2 * Math.PI * lo / SR);
      for (let i = i0; i < i1 && i < n; i++) { const x = r(); lp = (1 - aL) * x + aL * lp; lp2 = (1 - aL) * lp + aL * lp2; hp = aH * (hp + lp2 - prev); prev = lp2; const u = (i - i0) / (i1 - i0); out[i] += amp * envf(u) * hp * 3; }
    };
    for (let c = 0; c < cycles; c++) {
      const b = c * rr, s1 = b + 40, s2 = b + 370;
      if (spec.s1 !== 0) thump(s1, 55, 95, .55 * (spec.s1 || 1));
      const sp = spec.split ? (spec.fixed ? spec.split : (c % 2 ? spec.split : spec.split * .35)) : 0;
      if (spec.s2 !== 0) { thump(s2, 75, 70, .45 * (spec.s2 || 1)); if (sp) thump(s2 + sp, 70, 60, .32); }
      if (spec.s3) thump(s2 + 150, 32, 80, .35);
      if (spec.s4) thump(b - 50 + rr * 0, 30, 70, .3);
      if (spec.click) thump(s1 + spec.click, 160, 25, .35);
      if (spec.os) thump(s2 + spec.os, 140, 30, .38);
      if (spec.ej) thump(s1 + 60, 170, 22, .25);
      for (const m of spec.mur || []) {
        const A = m.a || .22;
        if (m.type === 'sem') noise(s1 + 55, s2 - 25, u => Math.sin(Math.PI * Math.pow(u, m.peak || 1)) ** 1.4, 120, 520, A);
        if (m.type === 'hol') noise(s1 + 10, s2 + 10, u => .85 + .15 * Math.sin(Math.PI * u), 220, 700, A);
        if (m.type === 'late') noise(s1 + spec.click, s2, u => .4 + .6 * u, 220, 700, A);
        if (m.type === 'edd') noise(s2 + 15, b + rr - 60, u => Math.pow(1 - u, 1.6), 300, 900, A);
        if (m.type === 'mdr') { noise(s2 + (spec.os || 80) + 20, b + rr - 140, u => .8 * Math.pow(1 - u, .8), 30, 140, A); noise(b + rr - 130, b + rr + 30, u => u, 30, 140, A * 1.1); }
        if (m.type === 'cont') { noise(s1 + 30, s2, u => .3 + .7 * u, 120, 550, A); noise(s2, b + rr + 30, u => 1 - .8 * u, 120, 550, A); }
        if (m.type === 'rub') { noise(b, b + 90, u => Math.sin(Math.PI * u), 300, 1200, A); noise(s1 + 120, s1 + 220, u => Math.sin(Math.PI * u), 300, 1200, A); noise(s2 + 140, s2 + 240, u => Math.sin(Math.PI * u), 300, 1200, A); }
        if (m.type === 'flow') noise(s1 + 60, s2 - 60, u => Math.sin(Math.PI * u), 150, 500, A);
      }
    }
    let mx = 0; for (const v of out) mx = Math.max(mx, Math.abs(v)); if (mx > 0) for (let i = 0; i < n; i++) out[i] /= mx * 1.1;
    return out;
  }
  let ctx = null, src = null;
  function play(spec, onEnd) {
    stop();
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    if (ctx.state === 'suspended') ctx.resume();
    const data = render(spec, 6); const buf = ctx.createBuffer(1, data.length, SR); buf.copyToChannel ? buf.copyToChannel(data, 0) : buf.getChannelData(0).set(data);
    src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const gn = ctx.createGain(); gn.gain.value = .9; src.connect(lp).connect(gn).connect(ctx.destination); src.start();
    src._t0 = ctx.currentTime; return true;
  }
  function stop() { if (src) { try { src.stop(); } catch (e) { } src = null; } }
  function playing() { return !!src; }
  function pos() { if (!src || !ctx) return -1; return ((ctx.currentTime - src._t0) * 1000) % 800; }
  function drawPhono(cv, spec, cursor = -1) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight || 140;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv._d = null; }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!cv._d || cv._spec !== spec) { cv._d = render(spec, 2); cv._spec = spec; }
    const d = cv._d, n = d.length; c.clearRect(0, 0, w, h);
    const css = getComputedStyle(document.documentElement);
    c.strokeStyle = css.getPropertyValue('--line'); c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    const col = KA.ECG ? KA.ECG.resolveColor('var(--ink)') : '#222';
    c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
    const per = n / w;
    for (let x = 0; x < w; x++) { let mn = 0, mx = 0; const i0 = Math.floor(x * per), i1 = Math.floor((x + 1) * per); for (let i = i0; i < i1; i++) { if (d[i] < mn) mn = d[i]; if (d[i] > mx) mx = d[i]; } c.moveTo(x + .5, h / 2 - mx * h * .45); c.lineTo(x + .5, h / 2 - mn * h * .45); }
    c.stroke();
    c.fillStyle = KA.ECG ? KA.ECG.resolveColor('var(--mut)') : '#777'; c.font = '600 12px Public Sans,sans-serif';
    for (let k = 0; k < 2; k++) { const x1 = (k * 800 + 40) / 1600 * w, x2 = (k * 800 + 370) / 1600 * w; c.fillText('S1', x1 - 4, h - 6); c.fillText('S2', x2 - 4, h - 6); c.fillText(k ? '' : KA.t('sistol', 'systole'), (x1 + x2) / 2 - 14, 14); c.fillText(k ? '' : KA.t('diyastol', 'diastole'), (x2 + (800 + 40) / 1600 * w) / 2 - 20, 14); }
    if (cursor >= 0) { const x = cursor / 1600 * w; c.strokeStyle = KA.ECG.resolveColor('var(--art)'); c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  }
  KA.Sound = { render, play, stop, playing, pos, drawPhono };
})();
