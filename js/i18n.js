/* Dil desteği / language support (TR · EN) */
window.KA = window.KA || {};
(function () {
  let L = 'tr';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    L = q || localStorage.getItem('ka-lang') || ((navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en');
  } catch (e) { }
  if (L !== 'en') L = 'tr';
  KA.LANG = L;
  KA.EN = KA.EN || {};
  document.documentElement.lang = L;
  /* kısa yol: KA.t('Türkçe', 'English') */
  KA.t = (tr, en) => (L === 'en' && en != null ? en : tr);
  KA.setLang = l => { try { localStorage.setItem('ka-lang', l); } catch (e) { } location.reload(); };

  /* İngilizce içerik dosyaları yalnızca gerektiğinde yüklenir */
  if (L === 'en') ['anatomy', 'diseases', 'arrhythmias', 'drugs', 'ecg', 'quiz', 'ui'].forEach(f => document.write(`<script src="js/en/${f}.js"><\/script>`));

  /* id/anahtar ile eşleşen metin alanlarını birleştir */
  function merge(dst, src) {
    if (!src || !dst) return;
    for (const k in src) {
      const s = src[k], d = dst[k];
      if (Array.isArray(s) && Array.isArray(d) && s.length && typeof s[0] === 'object' && s[0] && !Array.isArray(s[0])) s.forEach((x, i) => merge(d[i], x));
      else if (s && typeof s === 'object' && !Array.isArray(s) && d && typeof d === 'object' && !Array.isArray(d)) merge(d, s);
      else dst[k] = s;
    }
  }
  function mergeList(list, map) { if (list && map) list.forEach(x => map[x.id] && merge(x, map[x.id])); }
  KA.applyLang = function () {
    if (L !== 'en') return;
    const E = KA.EN;
    if (E.ANAT) for (const k in E.ANAT) if (KA.ANAT[k]) merge(KA.ANAT[k], E.ANAT[k]);
    ['DCATS', 'ACATS', 'DGROUPS', 'ECG_STEPS', 'NORMALS', 'MANEUVERS', 'QUIZ'].forEach(k => { if (E[k]) KA[k] = E[k]; });
    mergeList(KA.DISEASES, E.DISEASES); mergeList(KA.ARR, E.ARR); mergeList(KA.DRUGS, E.DRUGS); mergeList(KA.PROCS, E.PROCS); mergeList(KA.PATTERNS, E.PATTERNS);
    if (E.SOUNDS) for (const k in E.SOUNDS) if (KA.SOUNDS[k]) merge(KA.SOUNDS[k], E.SOUNDS[k]);
    if (E.AUSC) KA.AUSC.forEach(a => E.AUSC[a.k] && merge(a, E.AUSC[a.k]));
    if (E.TERRITORY) KA.TERRITORY.forEach((t, i) => E.TERRITORY[i] && merge(t, E.TERRITORY[i]));
    if (E.PHASES && KA.Cycle) KA.Cycle.PHASES.forEach((p, i) => { if (E.PHASES[i]) { p[2] = E.PHASES[i][0]; p[3] = E.PHASES[i][1]; } });
    if (E.PV && KA.Cycle) for (const k in E.PV) if (KA.Cycle.PV[k]) merge(KA.Cycle.PV[k], E.PV[k]);
    startDomTranslator();
  };

  /* Arayüz metinleri: sabit Türkçe metinler sözlükle (KA.EN.UI) çevrilir. Sayılar '#' ile eşleşir. */
  function startDomTranslator() {
    const UI = KA.EN.UI || {}; if (!Object.keys(UI).length) return;
    const DICT = new Map(); for (const k in UI) DICT.set(k.replace(/\s+/g, ' ').trim(), UI[k]);
    const tr1 = raw => {
      const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0], core = raw.trim().replace(/\s+/g, ' ');
      if (!core || core.length > 400) return null;
      let hit = DICT.get(core);
      if (hit != null) return lead + hit + tail;
      const nums = core.match(/\d+(?:[.,]\d+)?/g); if (!nums) return null;
      hit = DICT.get(core.replace(/\d+(?:[.,]\d+)?/g, '#')); if (hit == null) return null;
      let i = 0; return lead + hit.replace(/#/g, () => (nums[i++] || '').replace(',', '.')) + tail;
    };
    const ATTR = ['placeholder', 'aria-label', 'title'];
    const doNode = n => {
      if (n.nodeType === 3) { const p = n.parentNode; if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return; const r = tr1(n.nodeValue); if (r != null && r !== n.nodeValue) n.nodeValue = r; return; }
      if (n.nodeType !== 1) return;
      ATTR.forEach(a => { const v = n.getAttribute(a); if (v) { const r = tr1(v); if (r != null && r !== v) n.setAttribute(a, r); } });
      if (n.nodeName === 'OPTGROUP') { const v = n.getAttribute('label'); const r = v && tr1(v); if (r) n.setAttribute('label', r); }
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let c; while ((c = w.nextNode())) { if (c.nodeType === 3) doNode(c); else { ATTR.forEach(a => { const v = c.getAttribute(a); if (v) { const r = tr1(v); if (r != null && r !== v) c.setAttribute(a, r); } }); if (c.nodeName === 'OPTGROUP') { const v = c.getAttribute('label'); const r = v && tr1(v); if (r) c.setAttribute('label', r); } } }
    };
    KA.tr = s => { const r = tr1(s); return r == null ? s : r; };
    doNode(document.body); document.title = KA.tr(document.title);
    new MutationObserver(ms => ms.forEach(m => {
      if (m.type === 'characterData') doNode(m.target);
      else m.addedNodes.forEach(doNode);
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  KA.tr = s => s;
})();
