/* Kardiyo Atlas — uygulama */
(function () {
  KA.applyLang();
  const T = KA.t, LOC = KA.LANG === 'en' ? 'en' : 'tr';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ul = a => a && a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const sec = (t, body) => body ? `<div class="sec"><h4>${t}</h4>${body}</div>` : '';
  const D = KA.ECG.D;
  const VIEWS = ['anatomi', 'fizyoloji', 'hastaliklar', 'aritmiler', 'ekg', 'oskultasyon', 'tedavi', 'sinav'];
  const store = (() => { try { return JSON.parse(localStorage.getItem('ka-state') || '{}'); } catch (e) { return {}; } })();
  const S = Object.assign({ anat: 'lv', dis: 'stemi-ant', arr: 'af', drug: 'bb', pat: 'stemi-ant', snd: 'as', ekgTab: 'atlas', best: 0 }, store);
  const save = () => { try { localStorage.setItem('ka-state', JSON.stringify(S)); } catch (e) { } };
  const byId = (arr, id) => arr.find(x => x.id === id);
  const DRUG = id => byId(KA.DRUGS, id), PROC = id => byId(KA.PROCS, id);
  let toastT;
  function toast(msg) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 4200); }

  /* ---------- model bileşeni ---------- */
  const TOGN = { flow: 'Kan akışı', cor: 'Koroner arterler', cond: 'İleti sistemi', lab: 'Etiketler', beat: 'Atım' };
  function makeModel(host, { circ = true, toggles = ['flow', 'cor', 'cond', 'lab'], onPick, legend = true } = {}) {
    host.classList.add('model', 'plate');
    host.innerHTML = `<div class="bar">${circ ? `<div class="seg" role="group" aria-label="Görünüm"><button type="button" data-v="heart" class="on">Kalp</button><button type="button" data-v="circ">Dolaşım</button></div>` : ''}
      ${toggles.map(t => `<label class="tog"><input type="checkbox" data-l="${t}" ${t === 'lab' || t === 'beat' ? 'checked' : ''}>${TOGN[t]}</label>`).join('')}</div>
      <div class="mh"></div><div class="mc" hidden></div><div class="flash"></div>
      ${legend ? `<div class="legend"><span><i style="background:#d63a4d"></i>Oksijenli kan</span><span><i style="background:#5572c9"></i>Deoksijenize kan</span><span><i style="background:#ffd23f"></i>İleti sistemi</span><span><i style="background:#ff9f1c"></i>Darlık jeti</span><span><i style="background:#9b4dff"></i>Geri akım / şant</span></div>` : ''}`;
    const heart = new KA.Heart($('.mh', host), { onPick }); const c = circ ? new KA.Circ($('.mc', host), { onPick }) : null;
    const M = { heart, circ: c, view: 'heart', beat: true };
    const sync = () => $$('input[data-l]', host).forEach(i => { if (i.dataset.l in heart.layers) i.checked = heart.layers[i.dataset.l]; });
    host.addEventListener('change', e => { const l = e.target.dataset.l; if (!l) return; if (l === 'beat') M.beat = e.target.checked; else { heart.setLayers({ [l]: e.target.checked }); if (l === 'lab' && c) c.setLayers({ lab: e.target.checked }); } });
    host.addEventListener('click', e => { const b = e.target.closest('.seg button'); if (b) M.show(b.dataset.v); });
    M.show = v => { M.view = v; $('.mh', host).hidden = v !== 'heart'; if (c) $('.mc', host).hidden = v !== 'circ'; $$('.seg button', host).forEach(b => b.classList.toggle('on', b.dataset.v === v)); };
    M.set = (fx = [], cfx = [], hl = [], view) => { heart.setEffects(fx); heart.highlight(hl); if (c) { c.setEffects(cfx); c.highlight(hl); } if (view) M.show(view); sync(); };
    M.sync = sync; M.layers = o => { heart.setLayers(o); sync(); };
    return M;
  }
  /* basit atım oynatıcı */
  function beater(M, key = 'nsr') { const o = { rh: KA.ECG.build(key), t: 0, M }; o.tick = dt => { if (!M.beat) { M.heart.frame({}); return; } o.t += dt; M.heart.frame(KA.ECG.heartState(o.rh, o.t % D)); }; o.set = k => { o.rh = KA.ECG.build(k); }; return o; }

  /* ---------- kaliper ---------- */
  function calipers(wrap) {
    const ov = document.createElement('canvas'); ov.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; wrap.appendChild(ov);
    const box = document.createElement('div'); box.className = 'measure'; box.textContent = T('Kaliper: sürükleyerek ölçün', 'Calipers: drag to measure'); wrap.appendChild(box);
    let a = null;
    const pos = e => { const r = wrap.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const draw = (p, q) => {
      const cv = $('canvas', wrap); if (!cv._ecg) return; const mm = cv._ecg.mm; const dpr = Math.min(2, devicePixelRatio || 1);
      ov.width = wrap.clientWidth * dpr; ov.height = wrap.clientHeight * dpr; const x = ov.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.strokeStyle = '#1f6feb'; x.lineWidth = 1.5; x.setLineDash([5, 4]); x.beginPath(); [p[0], q[0]].forEach(X => { x.moveTo(X, 0); x.lineTo(X, wrap.clientHeight); }); x.stroke();
      x.setLineDash([]); x.strokeStyle = '#1f6feb'; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], p[1]); x.lineTo(q[0], q[1]); x.stroke();
      x.fillStyle = '#1f6feb'; [p, q].forEach(P => { x.beginPath(); x.arc(P[0], P[1], 4, 0, 7); x.fill(); });
      const dt = Math.abs(q[0] - p[0]) / mm * 40, dv = (p[1] - q[1]) / mm * .1;
      box.textContent = `Δt ${Math.round(dt)} ms · ${(dt / 40).toFixed(1)} ${T('küçük kare', 'small squares')} · ${dt > 120 ? Math.round(60000 / dt) + T('/dk', '/min') : '—'} · ΔV ${dv.toFixed(2)} mV (${(dv * 10).toFixed(1)} mm)`;
    };
    wrap.addEventListener('pointerdown', e => { a = pos(e); try { wrap.setPointerCapture(e.pointerId); } catch (_) { } draw(a, a); });
    wrap.addEventListener('pointermove', e => { if (a) draw(a, pos(e)); });
    wrap.addEventListener('pointerup', () => { a = null; });
  }

  /* ---------- yönlendirme ---------- */
  const inited = {}; let cur = null;
  function show(v) {
    if (!VIEWS.includes(v)) v = 'anatomi';
    cur = v; $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
    $$('#tabs a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + v));
    const on = $('#tabs a.on'); if (on) { const t = on.parentElement; t.scrollLeft = on.offsetLeft - t.clientWidth / 2 + on.clientWidth / 2; }
    if (!inited[v]) { INIT[v](); inited[v] = true; } else if (REFRESH[v]) REFRESH[v]();
    if (v !== 'oskultasyon') KA.Sound.stop();
  }
  function go(v, fn) { if (location.hash !== '#' + v) { location.hash = v; } else show(v); setTimeout(() => { fn && fn(); window.scrollTo({ top: 0 }); }, 0); }
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));

  /* bağlantı yardımcıları */
  const drugChips = ids => ids && ids.length ? `<div class="drugrow">${ids.map(id => { const d = DRUG(id); return d ? `<button type="button" data-drug="${id}">${esc(d.n.split(' (')[0])}</button>` : ''; }).join('')}</div>` : '';
  const procChips = ids => ids && ids.length ? `<div class="drugrow">${ids.map(id => { const d = PROC(id); return d ? `<button type="button" data-proc="${id}">${esc(d.n.split(' (')[0])}</button>` : ''; }).join('')}</div>` : '';
  const disChips = ids => ids && ids.length ? `<div class="drugrow">${ids.map(id => { const d = byId(KA.DISEASES, id) || byId(KA.ARR, id); return d ? `<button type="button" data-${byId(KA.DISEASES, id) ? 'dis' : 'arr'}="${id}">${esc(d.n)}</button>` : ''; }).join('')}</div>` : '';
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-drug],[data-proc],[data-dis],[data-arr],[data-pat]'); if (!b || b.closest('.index')) return;
    if (b.dataset.drug) go('tedavi', () => selDrug(b.dataset.drug));
    else if (b.dataset.proc) go('tedavi', () => selDrug('p:' + b.dataset.proc));
    else if (b.dataset.dis) go('hastaliklar', () => selDis(b.dataset.dis));
    else if (b.dataset.arr) go('aritmiler', () => selArr(b.dataset.arr));
    else if (b.dataset.pat) go('ekg', () => { S.ekgTab = 'atlas'; selPat(b.dataset.pat); });
  });
  function indexList(host, items, cats, sel, onSel, ph) {
    host.innerHTML = `<select class="index-sel" aria-label="Seç">${cats.map((c, i) => `<optgroup label="${esc(c)}">${items.filter(x => x.cat === i).map(x => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</optgroup>`).join('')}</select>
      <div class="index" role="listbox"><input type="search" placeholder="${ph}" aria-label="${ph}">${cats.map((c, i) => `<div class="cat">${esc(c)}</div>${items.filter(x => x.cat === i).map(x => `<button type="button" role="option" data-id="${x.id}" class="${x.id === sel ? 'on' : ''}">${esc(x.n)}</button>`).join('')}`).join('')}</div>`;
    host.addEventListener('click', e => { const b = e.target.closest('.index button'); if (b) onSel(b.dataset.id); });
    $('select', host).addEventListener('change', e => onSel(e.target.value));
    $('.index input', host).addEventListener('input', e => { const q = e.target.value.toLocaleLowerCase(LOC); $$('.index button', host).forEach(b => b.hidden = q && !b.textContent.toLocaleLowerCase(LOC).includes(q)); });
    return id => { $$('.index button', host).forEach(b => b.classList.toggle('on', b.dataset.id === id)); $('select', host).value = id; const on = $('.index button.on', host); if (on) { const L = $('.index', host); if (L.scrollHeight > L.clientHeight + 2) L.scrollTop += on.getBoundingClientRect().top - L.getBoundingClientRect().top - L.clientHeight / 3; else L.scrollLeft += on.getBoundingClientRect().left - L.getBoundingClientRect().left - 20; } };
  }
  function tabs(host, names, render, start = 0) {
    host.innerHTML = `<div class="dtabs" role="tablist">${names.map((n, i) => `<button type="button" role="tab" data-i="${i}" class="${i === start ? 'on' : ''}">${n}</button>`).join('')}</div><div class="dpane"></div>`;
    const pane = $('.dpane', host); const open = i => { $$('.dtabs button', host).forEach(b => b.classList.toggle('on', +b.dataset.i === i)); pane.innerHTML = ''; render(i, pane); };
    $('.dtabs', host).addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(+b.dataset.i); }); open(start); return open;
  }

  /* ================= ANATOMİ ================= */
  let MA, BA;
  const FLOW_PATH = ['svc', 'ra', 'trikuspit', 'rv', 'pulmonerkapak', 'pa', 'pv', 'la', 'mitral', 'lv', 'aortkapak', 'aorta'];
  function anatCard(k) {
    const a = KA.ANAT[k]; if (!a || !a.n) return '';
    return `<p class="mut small">${esc(a.lat || '')}</p><h2>${esc(a.n)}</h2><p class="lead">${esc(a.d)}</p>${sec('Klinik önem', ul(a.c))}${a.rel && a.rel.length ? sec('İlişkili hastalıklar', disChips(a.rel)) : ''}`;
  }
  function selAnat(k) { if (!KA.ANAT[k] || !KA.ANAT[k].n) return; S.anat = k; save(); $('#anat-card').innerHTML = anatCard(k); MA.heart.highlight([k]); if (MA.circ) MA.circ.highlight([k]); MA.sync(); $$('#anat-chips .chip').forEach(c => c.classList.toggle('on', c.dataset.k === k)); }
  INIT_anat = () => {
    $('#v-anatomi').innerHTML = `<div class="head"><div><h1>Kalbin anatomisi</h1><p>Boşluklar, kapaklar, büyük damarlar, koroner arterler ve ileti sistemi tek modelde. Bir yapıya dokunun; katmanları açıp kapatın, “Dolaşım” ile periferik damarlara geçin.</p></div></div>
    <div class="grid2"><div><div id="anat-model"></div><div class="row" style="margin-top:10px"><button class="btn" id="flow-go" type="button">Kanın yolunu adım adım izle</button><span class="mut small" id="flow-txt"></span></div></div>
    <div><div class="card"><div id="anat-card"></div></div>
    <div class="card" style="margin-top:16px"><h3>Tüm yapılar</h3><div class="chips" id="anat-chips">${Object.entries(KA.ANAT).filter(([k, a]) => a.n && !['heart', 'pa2'].includes(k)).map(([k, a]) => `<button type="button" class="chip" data-k="${k}">${esc(a.n)}</button>`).join('')}</div></div>
    <div class="card" style="margin-top:16px"><h3>Koroner dominans ve beslenme</h3><table class="stack"><thead><tr><th>Bölge</th><th>Arter</th></tr></thead><tbody>
    ${[['SA düğüm', 'RCA (%60), LCx (%40)'], ['AV düğüm', 'RCA (%80–90, dominant arter)'], ['Septum ön 2/3', 'LAD septal dalları'], ['Septum arka 1/3', 'PDA'], ['LV ön duvar ve apeks', 'LAD, diagonaller'], ['LV lateral', 'LCx (OM dalları)'], ['LV inferior', 'PDA (çoğunlukla RCA)'], ['Sağ ventrikül', 'RCA (akut marjinal), konus dalı'], ['Anterolateral papiller kas', 'LAD + LCx (çift)'], ['Posteromedial papiller kas', 'PDA (tek) → rüptüre yatkın']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div></div></div>`;
    MA = makeModel($('#anat-model'), { toggles: ['flow', 'cor', 'cond', 'lab', 'beat'], onPick: k => selAnat(k) });
    BA = beater(MA); TICK.anatomi = dt => BA.tick(dt);
    $('#anat-chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { MA.show(['lung', 'kidney', 'carotid', 'jugular', 'subcl', 'subclv', 'radial', 'abdaorta', 'mesent', 'renal', 'renalv', 'iliac', 'iliacv', 'femoral', 'femv', 'popliteal', 'popv', 'tibial', 'saph'].includes(c.dataset.k) ? 'circ' : 'heart'); selAnat(c.dataset.k); } });
    let fi = -1, ft;
    $('#flow-go').addEventListener('click', () => {
      clearInterval(ft); fi = -1; MA.show('heart'); MA.layers({ flow: true });
      ft = setInterval(() => { fi++; if (fi >= FLOW_PATH.length) { clearInterval(ft); $('#flow-txt').textContent = 'Tamamlandı: sistemik dolaşıma çıkış.'; return; } const k = FLOW_PATH[fi]; selAnat(k); $('#flow-txt').textContent = `${fi + 1}/${FLOW_PATH.length}: ${KA.ANAT[k].n}`; }, 1700);
    });
    selAnat(S.anat);
  };

  /* ================= FİZYOLOJİ ================= */
  let MF, FT = 0, FSPEED = .5, FPLAY = true, lastPhase = '';
  function initFiz() {
    $('#v-fizyoloji').innerHTML = `<div class="head"><div><h1>Kalp döngüsü</h1><p>Wiggers diyagramı modeldeki kasılma ve kapak hareketiyle eş zamanlı akar. Yavaşlatın, durdurun, evreler arasında gezinin.</p></div>
      <div class="row"><button class="btn" id="fz-play" type="button">Durdur</button><label class="field" style="flex-direction:row;align-items:center;gap:8px">Hız <input id="fz-speed" type="range" min="0.1" max="1" step="0.05" value="0.5" style="min-height:auto"></label></div></div>
    <div class="grid2"><div><div id="fz-model"></div><div class="card" style="margin-top:12px" id="fz-phase" aria-live="polite"></div></div>
    <div><div class="card"><h3>Wiggers diyagramı (sol kalp)</h3><div class="fig" style="min-height:520px"><svg id="wig" role="img" aria-label="Wiggers diyagramı"></svg></div>
      <div class="chips" id="fz-ph" style="margin-top:10px">${KA.Cycle.PHASES.map((p, i) => `<button class="chip" type="button" data-i="${i}">${p[2]}</button>`).join('')}</div></div></div></div>
    <div class="grid2" style="margin-top:22px"><div class="card"><h3>Basınç–hacim halkası</h3><div class="chips" id="pv-chips">${Object.entries(KA.Cycle.PV).map(([k, p]) => `<button class="chip ${k === 'normal' ? 'on' : ''}" type="button" data-k="${k}">${p.n}</button>`).join('')}</div>
      <div class="fig" style="min-height:340px;margin-top:10px"><svg id="pv" role="img" aria-label="Basınç-hacim halkası"></svg></div></div>
      <div class="card"><h3 id="pv-t">Normal</h3><dl class="kv" id="pv-kv"></dl><p id="pv-d" style="margin-top:10px"></p><p class="mut small">Kesikli gri halka normali, sarı kesikli çizgi uç-sistolik basınç–hacim ilişkisini (ESPVR, kontraktilite) gösterir.</p>
      <h4 style="margin-top:16px">Normal hemodinamik değerler</h4><table class="stack"><thead><tr><th>Ölçüm</th><th>Değer</th></tr></thead><tbody>
      ${[['Sağ atriyum (ortalama)', '0–8 mmHg'], ['Sağ ventrikül', '15–30 / 0–8 mmHg'], ['Pulmoner arter', '15–30 / 4–12 (ort. <20) mmHg'], ['PCWP (≈ LA)', '4–12 mmHg'], ['Sol ventrikül', '100–140 / 3–12 mmHg'], ['Aorta', '100–140 / 60–90 mmHg'], ['Kardiyak debi / indeks', '4–8 L/dk / 2,5–4 L/dk/m²'], ['SVR / PVR', '800–1200 / <240 dyn·s·cm⁻⁵ (PVR ≤2 WU)']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div></div>`;
    MF = makeModel($('#fz-model'), { circ: false, toggles: ['flow', 'cond', 'lab'] }); MF.layers({ cond: true });
    const wig = $('#wig'); const drawW = () => { KA.Cycle.drawWiggers(wig, null); const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.id = 'wcur'; l.setAttribute('stroke', 'var(--cond)'); l.setAttribute('stroke-width', '3'); l.setAttribute('y1', 0); l.setAttribute('y2', wig.clientHeight - 18); wig.appendChild(l); };
    new ResizeObserver(drawW).observe(wig);
    const pv = $('#pv'); let pvk = 'normal'; const drawPV = () => { const r = KA.Cycle.drawPV(pv, pvk); const P = KA.Cycle.PV[pvk]; $('#pv-t').textContent = P.n; $('#pv-d').textContent = r.d; $('#pv-kv').innerHTML = `<dt>EDV</dt><dd>${P.edv} mL</dd><dt>ESV</dt><dd>${P.esv} mL</dd><dt>Atım hacmi</dt><dd>${r.sv} mL</dd><dt>EF</dt><dd>%${r.ef}</dd><dt>LV tepe basıncı</dt><dd>${P.peak} mmHg</dd><dt>LVEDP</dt><dd>${P.edp} mmHg</dd>`; };
    new ResizeObserver(drawPV).observe(pv);
    $('#pv-chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; pvk = c.dataset.k; $$('#pv-chips .chip').forEach(x => x.classList.toggle('on', x === c)); drawPV(); });
    $('#fz-play').addEventListener('click', e => { FPLAY = !FPLAY; e.target.textContent = FPLAY ? 'Durdur' : 'Oynat'; });
    $('#fz-speed').addEventListener('input', e => FSPEED = +e.target.value);
    $('#fz-ph').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; const p = KA.Cycle.PHASES[+c.dataset.i]; FT = (p[0] + p[1]) / 2; FPLAY = false; $('#fz-play').textContent = 'Oynat'; });
    TICK.fizyoloji = dt => {
      if (FPLAY) FT = (FT + dt * FSPEED) % 800;
      const t = FT, env = (x, d) => x < 0 || x > d ? 0 : Math.sin(Math.PI * x / d);
      const v = KA.Cycle.valves(t);
      MF.heart.frame({ a: env(t - 30, 150), v: env(t - 160, 330), act: { sa: env(t, 40), ra: env(t, 90), la: env(t - 20, 90), av: t > 70 && t < 100 ? .8 : 0, his: env(t - 80, 40), bb: env(t - 92, 45), purk: env(t - 110, 50), rv: env(t - 100, 90), lv: env(t - 100, 90) } });
      [['tri', v.mit], ['mit', v.mit], ['aor', v.aor], ['pul', v.aor]].forEach(([k, o]) => MF.heart.svg.querySelector(`[data-v="${k}"]`).classList.toggle('hot', o));
      const w = $('#wcur'); if (w) { const W = wig.clientWidth, L = W < 520 ? 38 : 58; const x = L + t / 800 * (W - L - 12); w.setAttribute('x1', x); w.setAttribute('x2', x); }
      const ph = KA.Cycle.phase(t); if (ph[2] !== lastPhase) { lastPhase = ph[2]; $('#fz-phase').innerHTML = `<p class="mut small">Şu anki evre · ${ph[0]}–${ph[1]} ms</p><h3>${ph[2]}</h3><p>${ph[3]}</p><p class="small"><span class="tag ${v.mit ? 'g' : ''}">AV kapaklar ${v.mit ? 'açık' : 'kapalı'}</span> <span class="tag ${v.aor ? 'g' : ''}">Semilunar kapaklar ${v.aor ? 'açık' : 'kapalı'}</span></p>`; $$('#fz-ph .chip').forEach((c, i) => c.classList.toggle('on', KA.Cycle.PHASES[i] === ph)); }
    };
  }

  /* ================= HASTALIKLAR ================= */
  let MD, BD, disMark;
  function selDis(id, sub) {
    const d = byId(KA.DISEASES, id); if (!d) return; S.dis = id; save(); disMark(id);
    const a = sub != null && d.alt ? d.alt[sub] : null;
    MD.set(a ? a.fx : d.fx, d.cfx || [], d.hl || [], d.view === 'circ' ? 'circ' : 'heart');
    BD.set(d.rh || 'nsr');
    $('#dis-alt').innerHTML = d.alt ? `<div class="chips">${d.alt.map((x, i) => `<button class="chip ${(sub ?? 0) === i ? 'on' : ''}" type="button" data-i="${i}">${esc(x.n)}</button>`).join('')}</div>` : '';
    if (sub != null) return;
    const det = $('#dis-detail');
    det.innerHTML = `<p class="mut small">${esc(KA.DCATS[d.cat])}</p><h2>${esc(d.n)}</h2><p class="lead">${esc(d.ozet)}</p><div id="dis-tabs"></div>`;
    tabs($('#dis-tabs'), ['Patogenez', 'Klinik', 'Tanı', 'Tedavi', 'İncelikler'], (i, p) => {
      if (i === 0) p.innerHTML = sec('Etiyoloji ve risk faktörleri', ul(d.etiyo)) + sec('Patofizyoloji', `<p>${esc(d.pato)}</p>`) + `<p class="mut small">${(a ? a.fx : d.fx).length ? T('Modelde gösterilen: hastalığa özgü yapısal değişiklikler ve akım jetleri.', 'Shown on the model: disease-specific structural changes and flow jets.') : T('Modelde gösterilen: dolaşım haritasında ilgili damar.', 'Shown on the model: the affected vessel on the circulation map.')} ${T('Model üzerindeki yapılara dokunarak anatomiyi okuyun.', 'Tap structures on the model to read their anatomy.')}</p>`;
      if (i === 1) { p.innerHTML = sec('Semptomlar ve klinik seyir', ul(d.klinik)) + sec('Fizik muayene', ul(d.muayene)) + (d.snd ? `<div class="box v"><b>Oskültasyon:</b> ${esc(KA.SOUNDS[d.snd].n)} — ${esc(KA.SOUNDS[d.snd].d)}<div class="row" style="margin-top:8px"><button class="btn ven" type="button" id="dis-snd">Sesi dinle</button><span class="mut small">Kulaklık önerilir</span></div><div class="phono" style="margin-top:8px"><canvas id="dis-phono"></canvas></div></div>` : '');
        if (d.snd) { const cv = $('#dis-phono'); KA.Sound.drawPhono(cv, KA.SOUNDS[d.snd].spec); $('#dis-snd').addEventListener('click', e => { if (KA.Sound.playing()) { KA.Sound.stop(); e.target.textContent = 'Sesi dinle'; } else { if (!KA.Sound.play(KA.SOUNDS[d.snd].spec)) toast('Bu tarayıcıda ses çalınamıyor.'); e.target.textContent = 'Durdur'; } }); } }
      if (i === 2) { const P = d.ecg && byId(KA.PATTERNS, d.ecg); p.innerHTML = sec('Tanısal yaklaşım', ul(d.tani)) + (P ? `<h4>${T('Örnek EKG:', 'Example ECG:')} ${esc(P.name)}</h4><div class="ecgwrap"><canvas></canvas></div><div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-pat="${P.id}">EKG atlasında incele</button></div>` : ''); if (P) { const w = $('.ecgwrap', p); KA.ECG.draw12($('canvas', w), P); calipers(w); } }
      if (i === 3) p.innerHTML = sec('Akut tedavi', ul(d.tedavi.akut)) + sec('Uzun dönem', ul(d.tedavi.uzun)) + sec('Girişimsel / cerrahi', ul(d.tedavi.girisim)) + (d.ilac.length ? sec('İlaçlar (mekanizma için dokunun)', drugChips(d.ilac)) : '') + (d.gir.length ? sec('Girişimler', procChips(d.gir)) : '');
      if (i === 4) { const qs = KA.QUIZ.filter(q => q.ref === d.id); p.innerHTML = (d.inci || []).map(x => `<div class="box c">${esc(x)}</div>`).join('') + (qs.length ? `<button class="btn pri" type="button" id="dis-q">Bu konudan ${qs.length} soru çöz</button>` : ''); if (qs.length) $('#dis-q').addEventListener('click', () => go('sinav', () => startQuiz('ref:' + d.id))); }
    });
  }
  function initDis() {
    $('#v-hastaliklar').innerHTML = `<div class="head"><div><h1>Hastalıklar</h1><p>${KA.DISEASES.length} kardiyovasküler hastalık; her biri modelde yapısal değişiklik, akım jeti veya damar lezyonu olarak gösterilir, tedavisi ilaç ve girişim düzeyinde açıklanır.</p></div></div>
    <div class="grid3"><nav id="dis-index" aria-label="Hastalık listesi"></nav><div class="sticky"><div id="dis-model"></div><div id="dis-alt" style="margin-top:8px"></div></div><div class="card detail col-r" id="dis-detail"></div></div>`;
    disMark = indexList($('#dis-index'), KA.DISEASES, KA.DCATS, S.dis, id => selDis(id), 'Hastalık ara');
    MD = makeModel($('#dis-model'), { toggles: ['flow', 'cor', 'cond', 'lab', 'beat'], onPick: k => { const a = KA.ANAT[k]; if (a && a.n) toast(`${a.n}: ${a.d.split('. ')[0]}.`); } });
    BD = beater(MD); TICK.hastaliklar = dt => BD.tick(dt);
    $('#dis-alt').addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; selDis(S.dis, +c.dataset.i); });
    selDis(S.dis);
  }

  /* ================= ARİTMİLER ================= */
  let MR, MON, arrMark, arrCur;
  function selArr(id) {
    const r = byId(KA.ARR, id); if (!r) return; S.arr = id; save(); arrMark(id); arrCur = r;
    MON.segs = []; MON.T = 0; const rh = MON.set(r.rh);
    MR.set([...(r.fx || []), ...rh.fx, 'conduct'], [], r.hl || []); MR.layers({ cond: true });
    $('#mon-lbl').textContent = T('DII · ', 'II · ') + r.n;
    const det = $('#arr-detail');
    det.innerHTML = `<p class="mut small">${esc(KA.ACATS[r.cat])}</p><h2>${esc(r.n)}</h2><p class="lead">${esc(r.mech)}</p>
      ${r.sim.length ? `<div class="sec"><h4>Tedaviyi uygula ve monitörde izle</h4><div class="txbtns">${r.sim.map((s, i) => `<button type="button" class="k-${s.k}" data-i="${i}"><b>${esc(s.l)}</b>${esc(s.d || '')}</button>`).join('')}<button type="button" data-reset="1"><b>Başa al</b>Ritmi sıfırla</button></div></div>` : ''}
      <div id="arr-tabs"></div>`;
    tabs($('#arr-tabs'), ['EKG', 'Tedavi', 'İncelikler'], (i, p) => {
      if (i === 0) { p.innerHTML = sec('EKG bulguları', ul(r.ekg)) + sec('Klinik', ul(r.klinik)) + `<h4>Kağıt şerit (DII, 25 mm/s) — kaliper ile ölçün</h4><div class="ecgwrap"><canvas></canvas></div>`; const w = $('.ecgwrap', p); KA.ECG.drawStrip($('canvas', w), KA.ECG.build(r.rh), 'II', { t0: r.rh === 'avnrt' ? 1500 : 600 }); calipers(w); }
      if (i === 1) p.innerHTML = sec('Akut yaklaşım', ul(r.tx.akut)) + sec('Uzun dönem', ul(r.tx.uzun)) + (r.ilac.length ? sec('İlaçlar', drugChips(r.ilac)) : '') + (r.gir.length ? sec('Girişimler', procChips(r.gir)) : '');
      if (i === 2) { const qs = KA.QUIZ.filter(q => q.ref === r.id); p.innerHTML = (r.inci || []).map(x => `<div class="box c">${esc(x)}</div>`).join('') + (qs.length ? `<button class="btn pri" type="button" id="arr-q">Bu konudan soru çöz</button>` : ''); if (qs.length) $('#arr-q').addEventListener('click', () => go('sinav', () => startQuiz('ref:' + r.id))); }
    });
  }
  function applySim(s) {
    if (s.k === 'sok') { MR.heart.shock(); MON.shockArt(); }
    const rh = MON.set(s.to, s.pause ? { key: 'asys', dur: s.pause } : null);
    setTimeout(() => { MR.heart.setEffects([...rh.fx, 'conduct'], true); MR.heart.highlight(arrCur.hl || []); MR.sync(); }, s.pause || 120);
    $('#mon-lbl').textContent = T('DII · ', 'II · ') + (byId(KA.ARR, s.to === 'afs' ? 'af' : s.to === 'aflut4' ? 'aflut' : s.to === 'vpaced' ? 'paced' : s.to) || { n: s.to }).n + (s.to === 'afs' ? T(' (hız kontrollü)', ' (rate-controlled)') : s.to === 'aflut4' ? ' (4:1)' : '');
    toast(s.msg);
  }
  function initArr() {
    $('#v-aritmiler').innerHTML = `<div class="head"><div><h1>Aritmiler</h1><p>Monitördeki ritim ile kalpteki iletim aynı saatle çalışır: P dalgasında atriyumlar, QRS’te ventriküller parlar; reentry devreleri pembe nokta olarak döner. Tedaviyi uygulayın, sonucu izleyin.</p></div></div>
    <div class="grid3"><nav id="arr-index" aria-label="Aritmi listesi"></nav><div class="sticky"><div id="arr-model"></div>
      <div class="monitor" style="margin-top:10px"><span class="lbl" id="mon-lbl">DII</span><div class="hr"><span id="mon-hr">--</span><small>/dk</small></div><canvas id="mon"></canvas></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="mon-pause">Durdur</button><button class="btn sm" type="button" id="mon-slow">Yavaş çekim</button><span class="mut small">Pembe nokta: dönen uyarı (reentry/flutter dalgası)</span></div></div>
      <div class="card detail col-r" id="arr-detail"></div></div>`;
    arrMark = indexList($('#arr-index'), KA.ARR, KA.ACATS, S.arr, id => selArr(id), 'Aritmi ara');
    MR = makeModel($('#arr-model'), { circ: false, toggles: ['flow', 'cor', 'cond', 'lab'], legend: false });
    MON = new KA.ECG.Monitor($('#mon'), { h: 150 });
    new ResizeObserver(() => MON.resize()).observe($('#mon'));
    $('#mon-pause').addEventListener('click', e => { MON.paused = !MON.paused; e.target.textContent = MON.paused ? 'Devam' : 'Durdur'; });
    $('#mon-slow').addEventListener('click', e => { MON.speed = MON.speed === 1 ? .35 : 1; e.target.classList.toggle('on', MON.speed !== 1); });
    $('#arr-detail').addEventListener('click', e => { const b = e.target.closest('.txbtns button'); if (!b) return; if (b.dataset.reset) { selArr(arrCur.id); return; } applySim(arrCur.sim[+b.dataset.i]); });
    let hrT = 0;
    TICK.aritmiler = dt => { MON.tick(dt); MR.heart.frame(MON.state()); hrT += dt; if (hrT > 500) { hrT = 0; $('#mon-hr').textContent = MON.hr(); } };
    selArr(S.arr);
  }

  /* ================= EKG ================= */
  let patMark, ME;
  function selPat(id) {
    const P = byId(KA.PATTERNS, id); if (!P) return; S.pat = id; save();
    if (S.ekgTab !== 'atlas') return ekgTab('atlas');
    patMark && patMark(id);
    const w = $('#pat-ecg'); KA.ECG.draw12($('canvas', w), P);
    const ax = KA.ECG.axisOf(P);
    $('#pat-info').innerHTML = `<p class="mut small">${esc(P.cat)}</p><h2>${esc(P.name)}</h2><div class="box g"><b>Yorum:</b> ${esc(P.dx)}</div>${sec('Bulgular', ul(P.find))}<p class="small mut">${T('Bu kayıttan hesaplanan QRS aksı:', 'QRS axis calculated from this tracing:')} <b>${ax}°</b> (${axisClass(ax)})</p>`;
    if (ME) ME.set(P.heart || [], [], [], 'heart');
  }
  function axisClass(a) { if (a >= -30 && a <= 90) return 'normal'; if (a < -30 && a >= -90) return T('sol aks sapması', 'left axis deviation'); if (a > 90 && a <= 180) return T('sağ aks sapması', 'right axis deviation'); return T('aşırı sağ / kuzeybatı aks', 'extreme right / north-west axis'); }
  function ekgTab(t) {
    S.ekgTab = t; save(); $$('#ekg-sub button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    const h = $('#ekg-body'); ME = null; patMark = null;
    if (t === 'atlas') {
      const cats = [...new Set(KA.PATTERNS.map(p => p.cat))]; const items = KA.PATTERNS.map(p => ({ id: p.id, n: p.name, cat: cats.indexOf(p.cat) }));
      h.innerHTML = `<div class="grid3 g-ekg"><nav id="pat-index"></nav><div><div class="ecgwrap" id="pat-ecg"><canvas></canvas></div>
        <div class="grid2" style="margin-top:16px"><div class="card" id="pat-info"></div><div id="pat-model"></div></div></div></div>`;
      patMark = indexList($('#pat-index'), items, cats, S.pat, id => selPat(id), 'Desen ara');
      calipers($('#pat-ecg')); ME = makeModel($('#pat-model'), { circ: false, toggles: ['cor', 'cond'], legend: false });
      selPat(S.pat);
    }
    if (t === 'okuma') {
      h.innerHTML = `<div class="grid2"><div class="card"><h2>Dokuz adımda sistematik okuma</h2><p class="mut">Her adıma dokunarak ayrıntıyı açın. Her EKG’de aynı sırayı izlemek bulgu kaçırmayı önler.</p><div class="steps">${KA.ECG_STEPS.map((s, i) => `<div class="step ${i === 0 ? 'on' : ''}" tabindex="0"><div><b>${esc(s.t)}</b><p>${esc(s.s)}</p><div class="more">${esc(s.m)}</div></div></div>`).join('')}</div></div>
        <div><div class="card"><h3>Derivasyon → duvar → arter</h3><p class="mut small">Bir bölgeye dokunun; modelde ilgili arter tıkanıklığı ve infarkt alanı görünsün.</p>
        <div class="terr" id="terr">${[['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']].flat().map(l => { const T = KA.TERRITORY[KA.LEAD_TERR[l]]; return `<div data-t="${KA.LEAD_TERR[l]}" style="background:${T.col}22;color:${T.col}" tabindex="0">${l}<small>${T.wall}</small></div>`; }).join('')}</div>
        <div id="terr-info" class="box" style="margin-top:10px">Bir derivasyon seçin.</div><div id="terr-model" style="margin-top:10px"></div></div>
        <div class="card" style="margin-top:16px"><h3>Normal değerler</h3><table class="stack"><thead><tr><th>Parametre</th><th>Normal</th><th>Anlamı</th></tr></thead><tbody>${KA.NORMALS.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div></div></div>`;
      $$('.step', h).forEach(s => s.addEventListener('click', () => { $$('.step', h).forEach(x => x.classList.toggle('on', x === s)); }));
      ME = makeModel($('#terr-model'), { circ: false, toggles: ['cor'], legend: false });
      $('#terr').addEventListener('click', e => { const c = e.target.closest('[data-t]'); if (!c) return; const T = KA.TERRITORY[+c.dataset.t]; $$('#terr [data-t]').forEach(x => x.classList.toggle('on', x.dataset.t === c.dataset.t)); $('#terr-info').innerHTML = `<b>${T.wall}</b> · ${T.leads.join(', ')} · ${KA.t('Sorumlu arter:', 'Culprit artery:')} <b>${T.art}</b>`; ME.set(T.fx, [], []); });
    }
    if (t === 'araclar') {
      h.innerHTML = `<div class="calc"><div class="card"><h3>QRS aksı (hekzaksiyel sistem)</h3><p class="mut small">I ve aVF’deki net QRS genliğini (R − S, mm) girin.</p>
        <label class="field">DI net QRS: <span id="ax-i-v">6</span> mm<input type="range" id="ax-i" min="-10" max="10" value="6" step="1"></label>
        <label class="field" style="margin-top:8px">aVF net QRS: <span id="ax-f-v">6</span> mm<input type="range" id="ax-f" min="-10" max="10" value="6" step="1"></label>
        <svg id="hex" viewBox="-130 -130 260 260" style="width:100%;max-width:320px;display:block;margin:10px auto"></svg><p class="out" id="ax-out"></p><p id="ax-c"></p></div>
      <div class="card"><h3>QTc hesaplayıcı</h3><label class="field">QT (ms)<input type="number" id="qt" value="440" inputmode="numeric"></label><label class="field" style="margin-top:8px">Kalp hızı (/dk)<input type="number" id="qthr" value="88" inputmode="numeric"></label>
        <dl class="kv" style="margin-top:12px" id="qt-out"></dl><p class="mut small" style="margin-top:8px">Bazett taşikardide QTc’yi olduğundan uzun, bradikardide kısa hesaplar; hız &gt;90 veya &lt;60 ise Fridericia tercih edilir.</p></div>
      <div class="card"><h3>Hız hesaplayıcı</h3><label class="field">RR aralığı (küçük kare, 1 mm)<input type="number" id="rr" value="20" step="0.5" inputmode="decimal"></label><p class="out" id="rr-out" style="margin-top:10px"></p>
        <table style="margin-top:10px"><thead><tr><th>Büyük kare</th><th>Hız</th></tr></thead><tbody>${[1, 2, 3, 4, 5, 6].map(n => `<tr><td>${n}</td><td>${Math.round(300 / n)}/dk</td></tr>`).join('')}</tbody></table></div>
      <div class="card"><h3>Sol ventrikül hipertrofisi</h3><label class="field">S dalgası V1 (mm)<input type="number" id="sv1" value="22" inputmode="decimal"></label><label class="field" style="margin-top:8px">R dalgası V5 veya V6 (mm)<input type="number" id="rv5" value="26" inputmode="decimal"></label>
        <label class="field" style="margin-top:8px">R aVL (mm)<input type="number" id="ravl" value="10" inputmode="decimal"></label><label class="field" style="margin-top:8px">S V3 (mm)<input type="number" id="sv3" value="16" inputmode="decimal"></label><label class="field" style="margin-top:8px">Cinsiyet<select id="sex"><option value="e">Erkek</option><option value="k">Kadın</option></select></label><dl class="kv" id="lvh-out" style="margin-top:12px"></dl></div></div>`;
      const hex = $('#hex');
      const LS = [['I', 0], ['II', 60], ['III', 120], ['aVF', 90], ['aVL', -30], ['aVR', -150]];
      const sector = (a1, a2, col) => { const p = a => [110 * Math.cos(a * Math.PI / 180), 110 * Math.sin(a * Math.PI / 180)]; const [x1, y1] = p(a1), [x2, y2] = p(a2); return `<path d="M0,0 L${x1},${y1} A110,110 0 ${Math.abs(a2 - a1) > 180 ? 1 : 0},1 ${x2},${y2} Z" fill="${col}" opacity=".18"/>`; };
      const updAx = () => {
        const I = +$('#ax-i').value, F = +$('#ax-f').value; $('#ax-i-v').textContent = I; $('#ax-f-v').textContent = F;
        const a = Math.round(Math.atan2(F, I) * 180 / Math.PI); const r = Math.min(105, 12 * Math.hypot(I, F));
        hex.innerHTML = sector(-30, 90, '#11804a') + sector(-90, -30, '#d39a00') + sector(90, 180, '#2856c4') + sector(-180, -90, '#b3122e') + LS.map(([n, d]) => { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); return `<line x1="${-110 * c}" y1="${-110 * s}" x2="${110 * c}" y2="${110 * s}" stroke="var(--mut)" stroke-width="1"/><text x="${122 * c}" y="${122 * s + 4}" font-size="11" text-anchor="middle" fill="var(--ink)" font-weight="700">${n}</text>`; }).join('') + `<circle r="110" fill="none" stroke="var(--line)"/>` + (I || F ? `<line x1="0" y1="0" x2="${r * Math.cos(a * Math.PI / 180)}" y2="${r * Math.sin(a * Math.PI / 180)}" stroke="var(--art)" stroke-width="5" stroke-linecap="round"/><circle cx="${r * Math.cos(a * Math.PI / 180)}" cy="${r * Math.sin(a * Math.PI / 180)}" r="6" fill="var(--art)"/>` : '');
        $('#ax-out').textContent = (I || F) ? `${a}°` : '—'; $('#ax-c').innerHTML = (I || F) ? `<b>${axisClass(a)}</b>. ${a < -30 && a >= -90 ? T('Nedenler: LAFB, inferior MI, LVH, WPW, pacing.', 'Causes: LAFB, inferior MI, LVH, WPW, pacing.') : a > 90 && a <= 180 ? T('Nedenler: RVH, LPFB, lateral MI, akut PE, KOAH, dekstrokardi, normal çocuk.', 'Causes: RVH, LPFB, lateral MI, acute PE, COPD, dextrocardia, normal child.') : a < -90 ? T('VT, ters takılmış elektrot, ciddi hiperkalemi düşün.', 'Think of VT, reversed leads, severe hyperkalaemia.') : T('Normal aralık: −30° ile +90°.', 'Normal range: −30° to +90°.')}` : '';
      };
      $('#ax-i').addEventListener('input', updAx); $('#ax-f').addEventListener('input', updAx); updAx();
      const updQT = () => { const qt = +$('#qt').value, hr = +$('#qthr').value; if (!qt || !hr) return; const rr = 60 / hr; const b = qt / Math.sqrt(rr), f = qt / Math.cbrt(rr), fr = qt + 154 * (1 - rr); const cls = v => v > 500 ? '<span class="tag a">yüksek risk</span>' : v > 460 ? '<span class="tag c">uzun</span>' : v < 340 ? '<span class="tag v">kısa</span>' : '<span class="tag g">normal</span>'; $('#qt-out').innerHTML = `<dt>RR</dt><dd>${Math.round(rr * 1000)} ms</dd><dt>Bazett</dt><dd>${Math.round(b)} ms ${cls(b)}</dd><dt>Fridericia</dt><dd>${Math.round(f)} ms ${cls(f)}</dd><dt>Framingham</dt><dd>${Math.round(fr)} ms ${cls(fr)}</dd>`; };
      ['#qt', '#qthr'].forEach(s => $(s).addEventListener('input', updQT)); updQT();
      const updRR = () => { const n = +$('#rr').value; $('#rr-out').textContent = n > 0 ? `${Math.round(1500 / n)}${T('/dk', '/min')}  (RR ${n * 40} ms)` : '—'; }; $('#rr').addEventListener('input', updRR); updRR();
      const updL = () => { const sl = +$('#sv1').value + +$('#rv5').value, cor = +$('#ravl').value + +$('#sv3').value, lim = $('#sex').value === 'e' ? 28 : 20; $('#lvh-out').innerHTML = `<dt>Sokolow–Lyon</dt><dd>${sl} mm ${sl >= 35 ? '<span class="tag a">LVH</span>' : '<span class="tag g">negatif</span>'}</dd><dt>Cornell voltaj</dt><dd>${cor} mm ${cor > lim ? '<span class="tag a">LVH</span>' : '<span class="tag g">negatif</span>'}</dd>`; };
      ['#sv1', '#rv5', '#ravl', '#sv3', '#sex'].forEach(s => $(s).addEventListener('input', updL)); updL();
    }
    if (t === 'vaka') {
      h.innerHTML = `<div class="card qcard" style="max-width:none"><div class="row" style="justify-content:space-between"><h2 style="margin:0">EKG vaka çalışması</h2><span class="score" id="ev-score"></span></div><p class="mut">EKG’yi sistematik okuyun, kaliperle ölçün, sonra tanıyı seçin.</p><div class="ecgwrap" id="ev-ecg"><canvas></canvas></div><div class="opts" id="ev-opts"></div><div id="ev-exp"></div></div>`;
      calipers($('#ev-ecg')); let sc = { ok: 0, n: 0 };
      const next = () => {
        const P = KA.PATTERNS[Math.floor(Math.random() * KA.PATTERNS.length)];
        const others = KA.PATTERNS.filter(x => x.id !== P.id).sort(() => Math.random() - .5).slice(0, 3);
        const opts = [P, ...others].sort(() => Math.random() - .5);
        KA.ECG.draw12($('#ev-ecg canvas'), P);
        $('#ev-opts').innerHTML = opts.map(o => `<button type="button" data-id="${o.id}">${esc(o.name)}</button>`).join(''); $('#ev-exp').innerHTML = '';
        $('#ev-opts').onclick = e => { const b = e.target.closest('button'); if (!b || $('#ev-opts').dataset.done === '1') return; $('#ev-opts').dataset.done = '1'; sc.n++; const ok = b.dataset.id === P.id; if (ok) sc.ok++; $$('#ev-opts button').forEach(x => x.classList.add(x.dataset.id === P.id ? 'ok' : x === b ? 'no' : 'x')); $('#ev-score').textContent = `${sc.ok}/${sc.n} ${T('doğru', 'correct')}`; $('#ev-exp').innerHTML = `<div class="box ${ok ? 'g' : ''}"><b>${ok ? 'Doğru.' : 'Yanlış.'}</b> ${esc(P.dx)}</div>${ul(P.find)}<button class="btn pri" type="button" id="ev-next">Sonraki EKG</button>`; $('#ev-next').onclick = () => { $('#ev-opts').dataset.done = ''; next(); }; };
      };
      next();
    }
  }
  function initEkg() {
    $('#v-ekg').innerHTML = `<div class="head"><div><h1>EKG okuma</h1><p>Sentetik ama gerçekçi 12 derivasyonlu kayıtlar: ${KA.PATTERNS.length} desen, kaliper ile milimetrik ölçüm, aks ve QTc araçları, vaka çalışması.</p></div></div>
      <div class="dtabs" id="ekg-sub" role="tablist">${[['atlas', '12 derivasyon atlası'], ['okuma', 'Sistematik okuma'], ['araclar', 'Hesaplayıcılar'], ['vaka', 'Vaka çalışması']].map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`).join('')}</div><div id="ekg-body"></div>`;
    $('#ekg-sub').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ekgTab(b.dataset.t); });
    ekgTab(S.ekgTab || 'atlas');
  }

  /* ================= OSKÜLTASYON ================= */
  let sndCur = null, sndPoint = null;
  function chestSVG() {
    return `<svg viewBox="0 0 380 330" class="chest" role="img" aria-label="Göğüs ön yüzü ve oskültasyon odakları">
      <path d="M40,320 C30,200 40,90 90,52 C130,28 250,28 290,52 C340,90 350,200 340,320Z" fill="var(--card)" stroke="var(--line)" stroke-width="2"/>
      <path d="M100,62 C140,74 160,78 180,80 M280,62 C240,74 220,78 200,80" stroke="var(--mut)" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="176" y="80" width="28" height="160" rx="10" fill="var(--bg2)" stroke="var(--mut)"/>
      ${[110, 148, 186, 224, 262].map((y, i) => `<path d="M176,${y} C140,${y + 4} 100,${y + 12} 70,${y + 26} M204,${y} C240,${y + 4} 280,${y + 12} 310,${y + 26}" stroke="var(--line)" stroke-width="5" fill="none" stroke-linecap="round"/><text x="60" y="${y + 30}" font-size="10" fill="var(--mut)" text-anchor="end">${i + 2}. İKA</text>`).join('')}
      <path d="M196,248 C150,226 150,170 178,150 C196,140 214,136 236,142 C268,152 282,190 270,224 C262,246 240,258 220,262Z" fill="#c86b69" opacity=".35" stroke="#a8504f"/>
      <line x1="250" y1="60" x2="250" y2="300" stroke="var(--mut)" stroke-dasharray="4 5"/><text x="254" y="300" font-size="10" fill="var(--mut)">midklaviküler hat</text>
      ${KA.AUSC.map(p => `<g class="pt" data-k="${p.k}" tabindex="0"><circle cx="${p.x}" cy="${p.y}" r="15" fill="var(--art)" opacity=".18"/><circle cx="${p.x}" cy="${p.y}" r="7" fill="var(--art)"/><text x="${p.x + (p.x < 180 ? -20 : 20)}" y="${p.y + 4}" font-size="12" font-weight="700" fill="var(--ink)" text-anchor="${p.x < 180 ? 'end' : 'start'}" paint-order="stroke" stroke="var(--card)" stroke-width="4">${p.n.split(' ')[0]}</text></g>`).join('')}
    </svg>`;
  }
  function selSnd(k) {
    const s = KA.SOUNDS[k]; if (!s) return; sndCur = k; S.snd = k; save(); KA.Sound.stop(); $('#snd-play').textContent = 'Dinle';
    $$('#snd-list .chip').forEach(c => c.classList.toggle('on', c.dataset.k === k));
    $('#snd-info').innerHTML = `<h2>${esc(s.n)}</h2><p class="lead">${esc(s.d)}</p><p class="small mut">${T('En iyi duyulduğu odak:', 'Best heard at:')} ${s.site.map(x => KA.AUSC.find(a => a.k === x).n).join(', ')}</p>`;
    const rel = KA.DISEASES.filter(d => d.snd === k).map(d => d.id); $('#snd-rel').innerHTML = rel.length ? sec('İlgili hastalıklar', disChips(rel)) : '';
    KA.Sound.drawPhono($('#phono'), s.spec);
  }
  function initSnd() {
    $('#v-oskultasyon').innerHTML = `<div class="head"><div><h1>Oskültasyon</h1><p>Sentezlenmiş kalp sesleri ve üfürümler, fonokardiyogram üzerinde zamanlamasıyla. Göğüsteki odaklara dokunarak orada duyulan sesleri süzün. Kulaklık önerilir.</p></div></div>
    <div class="grid2"><div class="card"><h3>Oskültasyon odakları</h3>${chestSVG()}<div id="pt-info" class="box v" style="margin-top:8px">Bir odak seçin ya da sağdan bir ses seçin.</div>
      <h3 style="margin-top:18px">Dinamik manevralar</h3><div class="scroll"><table class="stack"><thead><tr><th>Manevra</th><th>Hemodinamik etki</th><th>Üfürüme etkisi</th></tr></thead><tbody>${KA.MANEUVERS.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div></div>
    <div><div class="card"><div class="chips" id="snd-list">${Object.entries(KA.SOUNDS).map(([k, s]) => `<button class="chip" type="button" data-k="${k}">${esc(s.n)}</button>`).join('')}</div>
      <div id="snd-info" style="margin-top:14px"></div><div class="row"><button class="btn pri" type="button" id="snd-play">Dinle</button><span class="mut small">Çalma 72/dk döngüde tekrar eder</span></div>
      <div class="phono" style="margin-top:12px"><canvas id="phono" style="height:160px"></canvas></div><div id="snd-rel" style="margin-top:12px"></div></div>
      <div class="card" style="margin-top:16px"><h3>Üfürüm derecelendirmesi (Levine)</h3><table><tbody>${[['1/6', 'Çok hafif, dikkatle duyulur'], ['2/6', 'Hafif ama hemen duyulur'], ['3/6', 'Orta şiddette, tril yok'], ['4/6', 'Yüksek sesli + palpabl tril'], ['5/6', 'Steteskop kenarı göğse değince duyulur'], ['6/6', 'Steteskop göğse değmeden duyulur']].map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}</tbody></table><p class="small mut" style="margin-top:8px">Diyastolik üfürümler ve ≥3/6 sistolik üfürümler genellikle organiktir ve ekokardiyografi gerektirir.</p></div></div></div>`;
    $('#snd-list').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) selSnd(c.dataset.k); });
    $('.chest').addEventListener('click', e => { const p = e.target.closest('.pt'); if (!p) return; const A = KA.AUSC.find(a => a.k === p.dataset.k); sndPoint = A.k; $('#pt-info').innerHTML = `<b>${A.n}</b> — ${A.w}. ${T('Burada en iyi duyulanlar:', 'Best heard here:')} ${Object.entries(KA.SOUNDS).filter(([, s]) => s.site.includes(A.k)).map(([k, s]) => `<button class="chip" type="button" data-sk="${k}" style="margin:2px">${esc(s.n)}</button>`).join('')}`; $$('.chest .pt circle:first-child').forEach(c => c.setAttribute('opacity', c.parentElement === p ? '.5' : '.18')); });
    $('#pt-info').addEventListener('click', e => { const c = e.target.closest('[data-sk]'); if (c) selSnd(c.dataset.sk); });
    $('#snd-play').addEventListener('click', e => { if (KA.Sound.playing()) { KA.Sound.stop(); e.target.textContent = 'Dinle'; } else { if (KA.Sound.play(KA.SOUNDS[sndCur].spec)) e.target.textContent = 'Durdur'; else toast('Bu tarayıcıda ses çalınamıyor.'); } });
    new ResizeObserver(() => sndCur && KA.Sound.drawPhono($('#phono'), KA.SOUNDS[sndCur].spec, -1)).observe($('#phono'));
    TICK.oskultasyon = () => { if (KA.Sound.playing() && sndCur) { const p = KA.Sound.pos(); KA.Sound.drawPhono($('#phono'), KA.SOUNDS[sndCur].spec, p >= 0 ? p : -1); } };
    selSnd(S.snd);
  }

  /* ================= TEDAVİ ================= */
  let MT, drugMark;
  function selDrug(id) {
    S.drug = id; save(); drugMark(id);
    const isP = id.startsWith('p:'); const d = isP ? PROC(id.slice(2)) : DRUG(id); if (!d) return;
    const hl = d.hl || []; MT.set(d.fx || [], hl.includes('kidney') ? ['renal'] : [], hl, hl.length && hl.every(k => ['kidney'].includes(k)) ? 'circ' : 'heart');
    const usedD = KA.DISEASES.filter(x => (isP ? x.gir : x.ilac).includes(isP ? id.slice(2) : id)).map(x => x.id);
    const usedA = KA.ARR.filter(x => (isP ? x.gir : x.ilac).includes(isP ? id.slice(2) : id)).map(x => x.id);
    $('#drug-detail').innerHTML = isP
      ? `<p class="mut small">Girişimsel / cerrahi tedavi</p><h2>${esc(d.n)}</h2><p class="lead">${esc(d.what)}</p>${sec('Endikasyonlar', ul(d.ind))}${sec('Komplikasyonlar', ul(d.comp))}${d.after ? `<div class="box v">${esc(d.after)}</div>` : ''}${sec('Kullanıldığı durumlar', disChips([...usedD, ...usedA]))}`
      : `<p class="mut small">${esc(KA.DGROUPS[d.g])}</p><h2>${esc(d.n)}</h2><div class="box"><b>Etki mekanizması.</b> ${esc(d.mek)}</div>${sec('Endikasyonlar', ul(d.end))}${d.doz ? sec('Doz (özet)', `<p>${esc(d.doz)}</p>`) : ''}${sec('Yan etkiler', ul(d.yan))}${sec('Kontrendikasyonlar / dikkat', ul(d.kont))}${(d.not || []).map(x => `<div class="box c">${esc(x)}</div>`).join('')}${sec('Kullanıldığı hastalıklar ve aritmiler', disChips([...usedD, ...usedA]))}`;
  }
  function initTx() {
    const items = [...KA.DRUGS.map(d => ({ id: d.id, n: d.n.split(' (')[0], cat: d.g })), ...KA.PROCS.map(p => ({ id: 'p:' + p.id, n: p.n.split(' (')[0], cat: KA.DGROUPS.length }))];
    $('#v-tedavi').innerHTML = `<div class="head"><div><h1>İlaçlar ve girişimler</h1><p>${KA.DRUGS.length} ilaç/ilaç sınıfı ve ${KA.PROCS.length} girişim: mekanizma, endikasyon, doz, yan etki ve kontrendikasyon. Modelde ilacın etki ettiği yer vurgulanır.</p></div></div>
    <div class="grid3"><nav id="drug-index"></nav><div class="sticky"><div id="drug-model"></div></div><div class="card detail col-r" id="drug-detail"></div></div>`;
    drugMark = indexList($('#drug-index'), items, [...KA.DGROUPS, 'Girişimler ve cerrahi'], S.drug, id => selDrug(id), 'İlaç veya girişim ara');
    MT = makeModel($('#drug-model'), { toggles: ['cor', 'cond', 'lab', 'beat'] });
    const BT = beater(MT); TICK.tedavi = dt => BT.tick(dt);
    selDrug(S.drug);
  }

  /* ================= SINAV ================= */
  let Q = { list: [], i: 0, ok: 0, mode: 'karisik', answered: false };
  function startQuiz(mode) {
    Q = { list: [], i: 0, ok: 0, mode, answered: false };
    const sh = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    if (mode === 'karisik') Q.list = sh(KA.QUIZ).slice(0, 15).map(q => ({ type: 'mcq', q }));
    else if (mode.startsWith('ref:')) Q.list = KA.QUIZ.filter(q => q.ref === mode.slice(4)).map(q => ({ type: 'mcq', q }));
    else if (mode.startsWith('t:')) Q.list = sh(KA.QUIZ.filter(q => q.t === mode.slice(2))).map(q => ({ type: 'mcq', q }));
    else if (mode === 'ekg') Q.list = sh(KA.PATTERNS).slice(0, 10).map(p => ({ type: 'ekg', p }));
    else if (mode === 'ritim') Q.list = sh(KA.ARR.filter(r => !['sa', 'pea'].includes(r.id))).slice(0, 10).map(r => ({ type: 'rit', r }));
    $$('#qz-modes .chip').forEach(c => c.classList.toggle('on', c.dataset.m === mode));
    renderQ();
  }
  function renderQ() {
    const host = $('#qz-card'); const it = Q.list[Q.i]; Q.answered = false;
    if (!it) { const pct = Q.list.length ? Math.round(Q.ok / Q.list.length * 100) : 0; S.best = Math.max(S.best || 0, pct); save(); host.innerHTML = `<h2>Sonuç: ${Q.ok}/${Q.list.length} (%${pct})</h2><div class="meter"><i style="width:${pct}%"></i></div><p style="margin-top:12px">${pct >= 80 ? 'Çok iyi. Daha zor bir modu deneyin.' : pct >= 50 ? 'İyi gidiyor; yanlışların açıklamalarındaki bağlantılardan konuyu tekrar edin.' : 'Konu anlatımlarına dönüp tekrar deneyin.'}</p><button class="btn pri" type="button" id="qz-again">Yeniden başla</button>`; $('#qz-again').onclick = () => startQuiz(Q.mode); return; }
    let stem = '', opts = [], correct = 0, exp = '', media = '';
    const pick = (all, right, key) => { const o = [right, ...all.filter(x => x[key] !== right[key]).sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5); return o; };
    if (it.type === 'mcq') { stem = it.q.q; opts = it.q.o; correct = it.q.a; exp = it.q.e + (it.q.ref ? `<div style="margin-top:8px">${disChips([it.q.ref])}</div>` : ''); }
    if (it.type === 'ekg') { const o = pick(KA.PATTERNS, it.p, 'id'); stem = 'Bu 12 derivasyonlu EKG’nin yorumu nedir?'; opts = o.map(x => x.name); correct = o.indexOf(it.p); exp = `<b>${esc(it.p.dx)}</b>${ul(it.p.find)}`; media = '<div class="ecgwrap" id="qz-ecg"><canvas></canvas></div>'; }
    if (it.type === 'rit') { const o = pick(KA.ARR.filter(r => !['sa', 'pea'].includes(r.id)), it.r, 'id'); stem = 'DII ritim şeridindeki ritim hangisidir?'; opts = o.map(x => x.n); correct = o.indexOf(it.r); exp = ul(it.r.ekg) + `<div>${disChips([it.r.id])}</div>`; media = '<div class="ecgwrap" id="qz-ecg"><canvas></canvas></div>'; }
    host.innerHTML = `<div class="row" style="justify-content:space-between"><span class="score">Soru ${Q.i + 1}/${Q.list.length} · ${Q.ok} doğru</span><span class="tag">${it.type === 'mcq' ? esc(it.q.t) : it.type === 'ekg' ? 'EKG' : 'Ritim'}</span></div><div class="meter" style="margin:8px 0 14px"><i style="width:${Q.i / Q.list.length * 100}%"></i></div>
      <h3 style="font-family:var(--sans);font-weight:600;font-size:18px;line-height:1.45">${esc(stem)}</h3>${media}<div class="opts">${opts.map((o, i) => `<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="qz-exp"></div>`;
    if (it.type === 'ekg') { const w = $('#qz-ecg'); KA.ECG.draw12($('canvas', w), it.p); calipers(w); }
    if (it.type === 'rit') { const w = $('#qz-ecg'); KA.ECG.drawStrip($('canvas', w), KA.ECG.build(it.r.rh), 'II', { t0: it.r.rh === 'avnrt' ? 2200 : it.r.rh === 'tdp' ? 3500 : 600 }); calipers(w); }
    $('.opts', host).onclick = e => { const b = e.target.closest('button'); if (!b || Q.answered) return; Q.answered = true; const ok = +b.dataset.i === correct; if (ok) Q.ok++; $$('.opts button', host).forEach((x, i) => { if (i === correct) x.classList.add('ok'); else if (x === b) x.classList.add('no'); }); $('#qz-exp').innerHTML = `<div class="box ${ok ? 'g' : ''}"><b>${ok ? 'Doğru.' : 'Yanlış.'}</b> ${it.type === 'mcq' ? esc(it.q.e) : ''}</div>${it.type === 'mcq' ? (it.q.ref ? disChips([it.q.ref]) : '') : exp}<button class="btn pri" type="button" id="qz-next" style="margin-top:10px">${Q.i + 1 < Q.list.length ? 'Sonraki soru' : 'Sonucu gör'}</button>`; $('#qz-next').onclick = () => { Q.i++; renderQ(); }; $('#qz-next').focus(); };
  }
  function initQuiz() {
    const topics = [...new Set(KA.QUIZ.map(q => q.t))];
    $('#v-sinav').innerHTML = `<div class="head"><div><h1>Kendini sına</h1><p>${KA.QUIZ.length} klinik vaka sorusu, ${KA.PATTERNS.length} EKG deseni ve ${KA.ARR.length} ritim. Her yanıtın açıklaması ilgili konuya bağlanır.</p></div><span class="score">En iyi skor: %${S.best || 0}</span></div>
      <div class="chips" id="qz-modes" style="margin-bottom:16px"><button class="chip" type="button" data-m="karisik">Karışık 15 soru</button><button class="chip" type="button" data-m="ekg">EKG tanıma</button><button class="chip" type="button" data-m="ritim">Ritim tanıma</button>${topics.map(t => `<button class="chip" type="button" data-m="t:${t}">${t}</button>`).join('')}</div>
      <div class="card qcard" id="qz-card"></div>`;
    $('#qz-modes').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) startQuiz(c.dataset.m); });
    if (!Q.list.length) startQuiz('karisik');
  }

  /* ---------- arama ---------- */
  function initSearch() {
    const idx = [
      ...KA.DISEASES.map(d => ({ l: d.n, s: T('Hastalık · ', 'Disease · ') + KA.DCATS[d.cat], f: () => go('hastaliklar', () => selDis(d.id)) })),
      ...KA.ARR.map(d => ({ l: d.n, s: T('Aritmi', 'Arrhythmia'), f: () => go('aritmiler', () => selArr(d.id)) })),
      ...KA.DRUGS.map(d => ({ l: d.n, s: T('İlaç · ', 'Drug · ') + KA.DGROUPS[d.g], f: () => go('tedavi', () => selDrug(d.id)) })),
      ...KA.PROCS.map(d => ({ l: d.n, s: T('Girişim', 'Procedure'), f: () => go('tedavi', () => selDrug('p:' + d.id)) })),
      ...KA.PATTERNS.map(d => ({ l: d.name, s: T('EKG deseni', 'ECG pattern'), f: () => go('ekg', () => { S.ekgTab = 'atlas'; ekgTab('atlas'); selPat(d.id); }) })),
      ...Object.entries(KA.ANAT).filter(([k, a]) => a.n && k !== 'pa2').map(([k, a]) => ({ l: a.n, s: T('Anatomi', 'Anatomy'), f: () => go('anatomi', () => selAnat(k)) })),
      ...Object.entries(KA.SOUNDS).map(([k, s]) => ({ l: s.n, s: T('Kalp sesi', 'Heart sound'), f: () => go('oskultasyon', () => selSnd(k)) }))
    ];
    const q = $('#q'), res = $('#qres'); let hits = [];
    const norm = s => s.toLocaleLowerCase(LOC);
    q.addEventListener('input', () => { const v = norm(q.value.trim()); if (v.length < 2) { res.hidden = true; return; } hits = idx.filter(x => norm(x.l + ' ' + x.s).includes(v)).slice(0, 12); res.innerHTML = hits.length ? hits.map((h, i) => `<button type="button" data-i="${i}">${esc(h.l)}<small>${esc(h.s)}</small></button>`).join('') : '<p class="mut" style="padding:10px">Sonuç yok</p>'; res.hidden = false; });
    res.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; hits[+b.dataset.i].f(); res.hidden = true; q.value = ''; });
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && hits[0]) { hits[0].f(); res.hidden = true; q.value = ''; } if (e.key === 'Escape') res.hidden = true; });
    document.addEventListener('click', e => { if (!e.target.closest('.search')) res.hidden = true; });
  }

  /* ---------- döngü ---------- */
  var INIT_anat;
  const TICK = {};
  const INIT = { anatomi: () => INIT_anat(), fizyoloji: initFiz, hastaliklar: initDis, aritmiler: initArr, ekg: initEkg, oskultasyon: initSnd, tedavi: initTx, sinav: initQuiz };
  const REFRESH = { ekg: () => { if (S.ekgTab === 'atlas' && $('#pat-ecg')) selPat(S.pat); } };
  let last = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(now) { const dt = Math.min(64, now - last); last = now; try { if (cur && TICK[cur] && !document.hidden) TICK[cur](reduce && cur !== 'aritmiler' ? dt * .5 : dt); } catch (e) { console.error(e); } requestAnimationFrame(loop); }
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (cur === 'ekg' && S.ekgTab === 'atlas') selPat(S.pat); }, 200); });
  $('#loading').remove();
  const lb = $('#lang'); if (lb) { lb.textContent = KA.LANG === 'en' ? 'TR' : 'EN'; lb.title = KA.LANG === 'en' ? 'Türkçe' : 'English'; lb.addEventListener('click', () => KA.setLang(KA.LANG === 'en' ? 'tr' : 'en')); }
  initSearch();
  show(location.hash.slice(1) || 'anatomi');
  requestAnimationFrame(loop);
})();
