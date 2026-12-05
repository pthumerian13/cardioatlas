/* Kalp döngüsü: Wiggers diyagramı ve basınç–hacim (PV) halkası */
window.KA = window.KA || {};
(function () {
  // monoton kübik interpolasyon
  function mono(pts) {
    const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
    return x => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]; };
  }
  const T = 800;
  const LVP = mono([[0, 6], [70, 10], [110, 8], [150, 12], [200, 80], [280, 118], [330, 122], [420, 102], [450, 90], [500, 30], [540, 5], [600, 3], [700, 5], [800, 6]]);
  const AOP = mono([[0, 85], [200, 80], [280, 116], [330, 119], [420, 101], [448, 96], [458, 91], [474, 97], [560, 93], [800, 85]]);
  const LAP = mono([[0, 6], [70, 11], [130, 7], [165, 9], [260, 4], [420, 10], [530, 13], [600, 7], [700, 6], [800, 6]]);
  const LVV = mono([[0, 110], [90, 122], [200, 122], [300, 82], [450, 52], [540, 52], [620, 94], [700, 106], [800, 110]]);
  const g = (x, c, a, w) => { const z = (x - c) / w; return a * Math.exp(-z * z); };
  const ECG = x => g(x, 40, .15, 20) + g(x, 112, -.08, 6) + g(x, 128, 1.1, 9) + g(x, 146, -.22, 8) + g(x, 400, .3, 40);
  const PHASES = [
    [0, 150, 'Atriyal sistol', 'P dalgasını izleyen atriyal kasılma ventrikülü son %15–20 oranında doldurur (“atriyal tekme”). LA basıncında “a” dalgası. AF’de kaybolur; S4 burada (sert ventrikülde) duyulur.'],
    [150, 200, 'İzovolümetrik kontraksiyon', 'QRS sonrası LV basıncı LA’yı geçer → mitral kapanır (S1). Tüm kapaklar kapalı, hacim sabit, basınç hızla yükselir. LA’da “c” dalgası (kapakçık atriyuma bombeleşir).'],
    [200, 320, 'Hızlı ejeksiyon', 'LV basıncı aort diyastolik basıncını (~80 mmHg) aşar → aort kapağı açılır. Atım hacminin çoğu bu evrede atılır; aort basıncı zirveye çıkar.'],
    [320, 450, 'Yavaş ejeksiyon', 'Ventrikül repolarize olur (T dalgası), basınç düşmeye başlar; akım ivme ile kısa süre devam eder. Ejeksiyon sonunda hacim = ESV (~50 mL).'],
    [450, 540, 'İzovolümetrik gevşeme', 'LV basıncı aortun altına düşer → aort kapağı kapanır (S2; aort eğrisinde insizüra/dikrotik çentik). Tüm kapaklar kapalı, basınç hızla düşer. LA’da “v” dalgası dolum ile yükselir.'],
    [540, 650, 'Hızlı ventriküler dolum', 'LV basıncı LA’nın altına düşer → mitral açılır, LA’da “y” inişi. Pasif dolumun çoğu bu evrede; S3 (dilate/aşırı yüklü ventrikül) burada.'],
    [650, 800, 'Diyastaz', 'Basınçlar eşitlenir, dolum yavaşlar. Taşikardide ilk kısalan evre diyastazdır — bu yüzden diyastolik dolum (ve koroner perfüzyon) taşikardide bozulur.']
  ];
  const valves = t => ({ mit: t < 150 || t >= 540, aor: t >= 200 && t < 450 });
  function phase(t) { return PHASES.find(p => t >= p[0] && t < p[1]) || PHASES[0]; }

  function drawWiggers(svg, cursor) {
    const W = svg.clientWidth || 600, H = svg.clientHeight || 520; const narrow = W < 520;
    const L = narrow ? 38 : 58, R = 12, x = t => L + t / T * (W - L - R);
    const bands = [{ k: 'p', h: .46, lab: 'Basınç (mmHg)' }, { k: 'v', h: .2, lab: 'LV hacmi (mL)' }, { k: 'e', h: .14, lab: 'EKG' }, { k: 's', h: .1, lab: 'Kalp sesleri' }];
    let y0 = 8, out = ''; const gap = 10, avail = H - 8 - gap * 4 - 22; const box = {};
    bands.forEach(b => { box[b.k] = [y0, b.h * avail]; y0 += b.h * avail + gap; });
    const col = { ink: 'var(--ink)', mut: 'var(--mut)', line: 'var(--line)', a: 'var(--art)', v: 'var(--ven)', c: 'var(--cond)' };
    // faz bantları
    PHASES.forEach((p, i) => { out += `<rect x="${x(p[0])}" y="0" width="${x(p[1]) - x(p[0])}" height="${H - 18}" fill="${i % 2 ? 'var(--bg2)' : 'transparent'}" opacity=".7"/>`; });
    const path = (f, k, lo, hi, stroke, wdt = 2, dash = '') => { const [by, bh] = box[k]; let d = ''; for (let t = 0; t <= T; t += 4) { const v = f(t); const yy = by + bh - (v - lo) / (hi - lo) * bh; d += (t ? 'L' : 'M') + x(t).toFixed(1) + ',' + yy.toFixed(1); } return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${wdt}" ${dash ? `stroke-dasharray="${dash}"` : ''} stroke-linejoin="round"/>`; };
    out += path(AOP, 'p', 0, 130, col.a, 2.5) + path(LVP, 'p', 0, 130, col.ink, 2.5) + path(LAP, 'p', 0, 130, col.v, 2.2);
    out += path(LVV, 'v', 40, 130, col.ink, 2.5) + path(ECG, 'e', -.3, 1.2, col.ink, 1.8);
    const [sy, sh] = box.s; [[150, 'S1'], [450, 'S2']].forEach(([t, s]) => { for (let i = -3; i <= 3; i++) { const hh = sh * (.9 - Math.abs(i) * .2); out += `<line x1="${x(t + i * 5)}" x2="${x(t + i * 5)}" y1="${sy + sh / 2 - hh / 2}" y2="${sy + sh / 2 + hh / 2}" stroke="${col.ink}" stroke-width="1.5"/>`; } out += `<text x="${x(t) + 22}" y="${sy + sh / 2 + 4}" font-size="12" font-weight="700" fill="${col.ink}">${s}</text>`; });
    // etiketler
    const [py, ph] = box.p; const yp = v => py + ph - v / 130 * ph;
    if (!narrow) { out += `<text x="${x(300)}" y="${yp(127)}" font-size="12" font-weight="700" fill="${col.a}" text-anchor="middle">Aort</text><text x="${x(250)}" y="${yp(60)}" font-size="12" font-weight="700" fill="${col.ink}">Sol ventrikül</text><text x="${x(610)}" y="${yp(14)}" font-size="12" font-weight="700" fill="${col.v}">Sol atriyum</text>`; out += `<text x="${x(70)}" y="${yp(16)}" font-size="11" fill="${col.v}" text-anchor="middle">a</text><text x="${x(165)}" y="${yp(15)}" font-size="11" fill="${col.v}" text-anchor="middle">c</text><text x="${x(530)}" y="${yp(19)}" font-size="11" fill="${col.v}" text-anchor="middle">v</text><text x="${x(462)}" y="${yp(84)}" font-size="11" fill="${col.a}">insizüra</text>`; }
    [0, 40, 80, 120].forEach(v => out += `<text x="${L - 6}" y="${yp(v) + 4}" font-size="11" fill="${col.mut}" text-anchor="end">${v}</text><line x1="${L}" x2="${W - R}" y1="${yp(v)}" y2="${yp(v)}" stroke="${col.line}"/>`);
    const [vy, vh] = box.v; out += `<text x="${L - 6}" y="${vy + 10}" font-size="11" fill="${col.mut}" text-anchor="end">EDV</text><text x="${L - 6}" y="${vy + vh}" font-size="11" fill="${col.mut}" text-anchor="end">ESV</text>`;
    bands.forEach(b => { out += `<text x="${L}" y="${box[b.k][0] + 2}" dy="9" font-size="11" font-weight="700" fill="${col.mut}" dx="4" opacity="${b.k === 'p' ? 0 : 1}">${b.lab}</text>`; });
    // kapak olayları
    [[150, 'MK kapanır'], [200, 'AK açılır'], [450, 'AK kapanır'], [540, 'MK açılır']].forEach(([t, s], i) => { out += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 18}" stroke="${col.mut}" stroke-dasharray="3 4"/>`; if (!narrow) out += `<text x="${x(t) + (i % 2 ? 4 : -4)}" y="${H - 4}" font-size="11" fill="${col.mut}" text-anchor="${i % 2 ? 'start' : 'end'}">${s}</text>`; });
    if (cursor != null) out += `<line x1="${x(cursor)}" x2="${x(cursor)}" y1="0" y2="${H - 18}" stroke="${col.c}" stroke-width="3"/>`;
    svg.innerHTML = out;
  }

  const PV = {
    normal: { n: 'Normal', edv: 120, esv: 50, edp: 8, open: 80, peak: 122, esp: 100 },
    preload: { n: 'Önyük ↑ (sıvı yüklemesi)', edv: 150, esv: 55, edp: 14, open: 80, peak: 130, esp: 104, d: 'EDV artar → Frank–Starling ile atım hacmi artar; ESPVR aynı.' },
    afterload: { n: 'Ardyük ↑ (hipertansiyon)', edv: 125, esv: 70, edp: 10, open: 115, peak: 165, esp: 150, d: 'Aort basıncı yükselir; aynı kontraktilitede ESV artar, atım hacmi azalır.' },
    inotropy: { n: 'Kontraktilite ↑ (dobutamin)', edv: 115, esv: 30, edp: 7, open: 80, peak: 135, esp: 105, slope: 1.6, d: 'ESPVR eğimi artar (sola-yukarı); ESV azalır, EF artar.' },
    hfref: { n: 'HFrEF (sistolik)', edv: 220, esv: 165, edp: 24, open: 70, peak: 100, esp: 90, slope: .55, d: 'ESPVR eğimi azalır, halka sağa kayar; EF ≈ %25, yüksek dolum basıncı.' },
    hfpef: { n: 'HFpEF (diyastolik)', edv: 105, esv: 42, edp: 26, open: 85, peak: 140, esp: 125, stiff: 1, d: 'EDPVR dikleşir: küçük hacim artışında belirgin basınç artışı. EF korunur.' },
    as: { n: 'Aort darlığı', edv: 130, esv: 60, edp: 18, open: 80, peak: 200, esp: 180, d: 'LV sistolik basıncı aortu çok aşar (gradiyent). Zamanla hipertrofi → diyastolik disfonksiyon.' },
    ar: { n: 'Aort yetersizliği', edv: 210, esv: 90, edp: 15, open: 55, peak: 150, esp: 110, noIVR: 1, d: 'Gerçek izovolümetrik gevşeme yok (diyastolde aorttan geri dolum). Dev EDV, geniş nabız basıncı.' },
    mr: { n: 'Mitral yetersizliği', edv: 170, esv: 45, edp: 16, open: 75, peak: 110, esp: 90, noIVC: 1, d: 'Gerçek izovolümetrik kontraksiyon yok (sistolde LA’ya kaçış). Total atım hacmi büyük, ileri atım hacmi düşük.' },
    ms: { n: 'Mitral darlığı', edv: 85, esv: 40, edp: 4, open: 78, peak: 110, esp: 95, d: 'LV korunur ancak az dolar; düşük EDV ve atım hacmi. Basınç yükü LA ve pulmoner damarlarda.' }
  };
  function pvPath(p) {
    const minP = p.edp > 20 ? 6 : 4; const pts = [];
    const fill = p.stiff ? (u => Math.pow(u, 3.2)) : (u => Math.pow(u, 2.2));
    for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([p.esv + (p.edv - p.esv) * u, minP + (p.edp - minP) * fill(u)]); }
    if (p.noIVC) pts.push([p.edv - 22, p.open]); else pts.push([p.edv, p.open]);
    const sv = p.edv - p.esv;
    for (let i = 1; i <= 20; i++) { const u = i / 20; const v = (p.noIVC ? p.edv - 22 : p.edv) - (p.noIVC ? sv - 22 : sv) * u; const base = p.open + (p.esp - p.open) * u; pts.push([v, base + (p.peak - Math.max(p.open, p.esp) + 6) * Math.sin(Math.PI * Math.min(1, u * 1.15))]); }
    if (p.noIVR) pts.push([p.esv + 14, minP + 4]); else pts.push([p.esv, minP + 2]);
    pts.push([p.esv, minP]);
    return pts;
  }
  function drawPV(svg, key) {
    const W = svg.clientWidth || 420, H = svg.clientHeight || 340, L = 44, B = 34, R = 10, Tp = 10;
    const xs = v => L + v / 240 * (W - L - R), ys = p => H - B - p / 210 * (H - B - Tp);
    let o = '';
    for (let v = 0; v <= 240; v += 40) o += `<line x1="${xs(v)}" x2="${xs(v)}" y1="${Tp}" y2="${H - B}" stroke="var(--line)"/><text x="${xs(v)}" y="${H - B + 16}" font-size="11" fill="var(--mut)" text-anchor="middle">${v}</text>`;
    for (let p = 0; p <= 200; p += 50) o += `<line x1="${L}" x2="${W - R}" y1="${ys(p)}" y2="${ys(p)}" stroke="var(--line)"/><text x="${L - 6}" y="${ys(p) + 4}" font-size="11" fill="var(--mut)" text-anchor="end">${p}</text>`;
    o += `<text x="${(L + W) / 2}" y="${H - 4}" font-size="12" fill="var(--mut)" text-anchor="middle">LV hacmi (mL)</text><text x="12" y="${(H - B) / 2}" font-size="12" fill="var(--mut)" transform="rotate(-90 12 ${(H - B) / 2})" text-anchor="middle">LV basıncı (mmHg)</text>`;
    const pp = pts => pts.map((q, i) => (i ? 'L' : 'M') + xs(q[0]).toFixed(1) + ',' + ys(q[1]).toFixed(1)).join('') + 'Z';
    const P = PV[key], N = PV.normal;
    const esp = (p, s = 1) => { const v0 = p.esv - p.esp / (1.45 * (p.slope || 1)) * (p.slope ? 1 : 1); return `<line x1="${xs(Math.max(0, v0))}" y1="${ys(0)}" x2="${xs(v0 + 200 / (1.45 * (p.slope || 1)))}" y2="${ys(200)}" stroke="var(--cond)" stroke-width="${s}" stroke-dasharray="6 4"/>`; };
    o += esp(P, 2) + `<text x="${xs(P.esv - P.esp / (1.45 * (P.slope || 1)) + 160 / (1.45 * (P.slope || 1)))+6}" y="${ys(160)}" font-size="11" font-weight="700" fill="var(--cond)">ESPVR</text>`;
    if (key !== 'normal') o += `<path d="${pp(pvPath(N))}" fill="none" stroke="var(--mut)" stroke-width="2" stroke-dasharray="5 4"/>`;
    o += `<path d="${pp(pvPath(P))}" fill="color-mix(in srgb,var(--art) 14%,transparent)" stroke="var(--art)" stroke-width="3" stroke-linejoin="round"/>`;
    const lab = (v, p, s, a = 'start') => o += `<text x="${xs(v)}" y="${ys(p)}" font-size="11" font-weight="700" fill="var(--ink)" text-anchor="${a}" paint-order="stroke" stroke="var(--card)" stroke-width="4">${s}</text>`;
    lab(P.edv + 4, P.edp + 3, 'MK kapanır'); lab(P.edv + 4, P.open + 6, 'AK açılır'); lab(P.esv - 4, P.esp + 10, 'AK kapanır', 'end'); lab(P.esv - 4, 8, 'MK açılır', 'end');
    svg.innerHTML = o;
    const sv = P.edv - P.esv; return { sv, ef: Math.round(sv / P.edv * 100), d: P.d || 'Dört kenar: dolum (alt), izovolümetrik kontraksiyon (sağ dikey), ejeksiyon (üst), izovolümetrik gevşeme (sol dikey). Halka içindeki alan = atım işi.' };
  }
  KA.Cycle = { T, LVP, AOP, LAP, LVV, PHASES, phase, valves, drawWiggers, PV, drawPV };
})();
