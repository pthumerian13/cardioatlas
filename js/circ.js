/* Sistemik + pulmoner dolaşım haritası (periferik damarlar) */
window.KA = window.KA || {};
(function () {
  let UID = 0;
  const A = '#d63a4d', AD = '#8f1225', V = '#5572c9', VD = '#28408f';
  const vessel = (k, d, w, col, dark) => `<g class="pick" data-k="${k}"><path d="${d}" fill="none" stroke="${dark}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const art = (k, d, w = 6) => vessel(k, d, w, A, AD), ven = (k, d, w = 6) => vessel(k, d, w, V, VD);
  function svg(P) {
    return `<svg class="circ" viewBox="0 0 420 720" role="img" aria-label="Dolaşım sistemi haritası">
<defs><filter id="${P}-gl"><feGaussianBlur stdDeviation="3"/></filter></defs>
<g fill="var(--card)" stroke="var(--line)" stroke-width="2">
 <ellipse cx="210" cy="58" rx="36" ry="44"/><rect x="190" y="96" width="40" height="30" rx="8"/>
 <path d="M128,128 C160,116 260,116 292,128 C312,136 318,160 316,190 L312,420 C300,440 120,440 108,420 L104,190 C102,160 108,136 128,128Z"/>
 <path d="M128,132 C100,150 92,200 86,260 C80,330 72,380 66,430 L84,436 C96,380 108,320 120,250Z"/><path d="M292,132 C320,150 328,200 334,260 C340,330 348,380 354,430 L336,436 C324,380 312,320 300,250Z"/>
 <path d="M116,420 C130,520 150,600 150,700 L196,700 C200,600 206,520 208,440Z"/><path d="M304,420 C290,520 270,600 270,700 L224,700 C220,600 214,520 212,440Z"/>
</g>
<g class="pick" data-k="lung"><ellipse cx="160" cy="205" rx="38" ry="64" fill="#f3c9cf" stroke="#d99aa4" stroke-width="2" opacity=".85"/><ellipse cx="262" cy="205" rx="36" ry="64" fill="#f3c9cf" stroke="#d99aa4" stroke-width="2" opacity=".85"/></g>
<g class="pick" data-k="kidney"><ellipse cx="170" cy="356" rx="13" ry="22" fill="#b5555c"/><ellipse cx="252" cy="356" rx="13" ry="22" fill="#b5555c"/></g>
<g class="L-v">
 ${ven('jugular', 'M196,168 L190,70')}${ven('jugular', 'M236,160 C228,160 214,164 204,168 M236,160 L238,70')}
 ${ven('svc', 'M200,168 L200,214', 10)}${ven('ivc', 'M200,240 L198,430', 10)}
 ${ven('renalv', 'M198,352 L182,356 M198,352 L240,356', 5)}
 ${ven('subclv', 'M196,168 C170,160 140,156 126,172 L104,262 L90,304 L82,404', 5)}${ven('subclv', 'M236,160 C262,154 290,158 300,172 L320,262 L332,304 L340,404', 5)}
 ${ven('iliacv', 'M198,430 L178,474 M198,430 L240,474', 7)}
 ${ven('femv', 'M178,474 L172,562', 7)}${ven('femv', 'M240,474 L250,562', 7)}
 ${ven('popv', 'M172,562 L170,614 L166,690', 6)}${ven('popv', 'M250,562 L254,614 L258,690', 6)}
 ${ven('saph', 'M180,480 C188,540 186,600 176,694', 3)}${ven('saph', 'M238,480 C232,540 236,600 248,694', 3)}
 ${ven('pa', 'M206,196 C190,186 176,190 160,200 M218,190 C236,182 250,188 262,198', 6)}
</g>
<g class="L-a">
 ${art('aorta', 'M214,214 C206,160 240,146 234,186 L230,300', 11)}${art('abdaorta', 'M230,300 L228,430', 10)}
 ${art('carotid', 'M214,160 L204,70', 6)}${art('carotid', 'M224,154 L226,70', 6)}
 ${art('subcl', 'M210,162 C180,152 150,150 134,168 L112,262 L98,304', 5)}${art('subcl', 'M232,158 C258,148 284,150 296,168 L312,262 L326,304', 5)}
 ${art('radial', 'M98,304 L86,404 M98,304 L98,404', 4)}${art('radial', 'M326,304 L334,404 M326,304 L322,404', 4)}
 ${art('mesent', 'M230,316 L250,312 M230,330 L250,340', 4)}
 ${art('renal', 'M229,356 L184,358 M229,356 L240,358', 5)}
 ${art('iliac', 'M228,430 L190,474 M228,430 L252,474', 7)}
 ${art('femoral', 'M190,474 L186,562', 7)}${art('femoral', 'M252,474 L260,562', 7)}
 ${art('popliteal', 'M186,562 L184,614', 6)}${art('popliteal', 'M260,562 L262,614', 6)}
 ${art('tibial', 'M184,614 L180,690 M184,614 L190,692', 4)}${art('tibial', 'M262,614 L268,690 M262,614 L256,692', 4)}
 ${art('pv', 'M168,222 C182,226 196,224 212,224 M256,222 C246,226 236,226 226,224', 4)}
</g>
<g class="pick" data-k="heart"><path d="M216,250 C196,236 186,226 186,214 C186,204 194,198 202,198 C208,198 213,202 216,206 C219,202 224,198 230,198 C238,198 246,204 246,214 C246,226 236,236 216,250Z" fill="#c86b69" stroke="#8f1225" stroke-width="2"/></g>
<g class="L-fx"></g>
<g class="L-lab" font-size="11" font-weight="700" pointer-events="none">
 <text x="250" y="88">A. karotis</text><text x="140" y="88" text-anchor="end">V. jugularis</text>
 <text x="316" y="148">A. subklavya</text><text x="40" y="300">A. brakiyalis</text><text x="352" y="400">A. radialis</text>
 <text x="262" y="296">Torasik aorta</text><text x="262" y="400">Abdominal aorta</text><text x="262" y="346">A. renalis</text><text x="92" y="358" text-anchor="start">Böbrek</text>
 <text x="276" y="500">A. iliaka</text><text x="276" y="540">A. femoralis</text><text x="276" y="612">A. poplitea</text><text x="278" y="672">Aa. tibiales</text>
 <text x="40" y="520">V. femoralis</text><text x="40" y="640">V. safena magna</text><text x="58" y="440">V. cava inf.</text><text x="300" y="232">Akciğer</text>
</g>
</svg>`;
  }
  const lab = (x, y, t, a = 'start') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="12" font-weight="800" fill="var(--ink)" paint-order="stroke" stroke="var(--bg2)" stroke-width="4">${t}</text>`;
  const clot = (x, y, r = 7) => `<ellipse cx="${x}" cy="${y}" rx="${r * .8}" ry="${r * 1.3}" fill="#3b0a12" stroke="#fff" stroke-width="1.5"/>`;
  const FX = {
    aaa: `<ellipse cx="228" cy="398" rx="20" ry="26" fill="${A}" stroke="${AD}" stroke-width="3"/><ellipse cx="228" cy="398" rx="11" ry="16" fill="#7a2030" opacity=".5"/>` + lab(120, 400, 'İnfrarenal AAA (>3 cm)', 'end'),
    dissection: `<path d="M210,206 C204,166 236,150 230,188 L228,420" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 3"/>` + lab(110, 180, 'Diseksiyon flebi', 'end'),
    'dissection-b': `<path d="M232,176 L229,420" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 3"/>` + lab(110, 180, 'Stanford B (LSA distali)', 'end'),
    pad: `<rect x="180" y="540" width="14" height="10" fill="#f4d35e" stroke="#8a6d00"/><rect x="256" y="592" width="12" height="9" fill="#f4d35e" stroke="#8a6d00"/><ellipse cx="190" cy="700" rx="22" ry="10" fill="#b9a6c9" opacity=".8"/>` + lab(120, 560, 'Femoropopliteal darlık', 'end') + lab(160, 716, 'Soluk, soğuk, nabızsız ayak', 'end'),
    dvt: `${clot(171, 600, 8)}${clot(174, 540, 6)}<path d="M150,560 C140,620 146,680 152,700 L198,700 C204,660 206,610 200,560Z" fill="#7c86d6" opacity=".25"/>` + lab(120, 600, 'Popliteal/femoral DVT', 'end') + lab(120, 616, 'tek taraflı ödem', 'end'),
    pe: `${clot(171, 600, 7)}${clot(180, 196, 7)}${clot(250, 196, 7)}<path d="M168,590 C140,450 150,300 192,218" fill="none" stroke="#9b4dff" stroke-width="3" stroke-dasharray="6 5"/>` + lab(110, 180, 'Emboli: DVT → pulmoner arter', 'end'),
    carotid: `<rect x="203" y="104" width="12" height="9" fill="#f4d35e" stroke="#8a6d00" transform="rotate(-8 209 108)"/>` + lab(160, 120, 'Karotis darlığı', 'end'),
    renal: `<rect x="196" y="352" width="10" height="9" fill="#f4d35e" stroke="#8a6d00"/>` + lab(110, 380, 'Renal arter darlığı', 'end'),
    coarct: `<path d="M226,176 l8,4 l-8,4z M242,176 l-8,4 l8,4z" fill="var(--card)"/><rect x="225" y="178" width="17" height="4" fill="${AD}"/>` + lab(320, 182, 'Koarktasyon') + lab(320, 198, 'Kol > bacak basıncı'),
    htn: `<g opacity=".9"><path d="M214,214 C206,160 240,146 234,186 L228,430" fill="none" stroke="#ffd23f" stroke-width="3"/></g>` + lab(110, 180, 'Sistemik vasküler direnç ↑', 'end') + lab(110, 196, 'hedef organ: kalp, böbrek, beyin, retina', 'end'),
    embol: `${clot(206, 90, 6)}<path d="M214,212 C210,170 208,130 206,98" fill="none" stroke="#9b4dff" stroke-width="3" stroke-dasharray="6 5"/>` + lab(160, 60, 'Kardiyoembolik inme', 'end'),
    edema: `<path d="M150,600 C146,660 148,690 150,700 L198,700 C200,680 202,640 200,600Z M270,600 C268,660 270,690 270,700 L224,700 C222,680 220,640 222,600Z" fill="#7c86d6" opacity=".3"/>` + lab(330, 700, 'Bilateral ödem', 'end') + `<circle cx="196" cy="120" r="7" fill="#ffd23f" opacity=".8"/>` + lab(140, 130, 'JVD ↑', 'end')
  };
  class Circ {
    constructor(host, opt = {}) { this.P = 'c' + (++UID); host.innerHTML = svg(this.P); this.svg = host.querySelector('svg'); this.opt = opt;
      this.svg.addEventListener('click', e => { const p = e.target.closest('.pick'); if (p && opt.onPick) opt.onPick(p.dataset.k, p); });
      this.svg.querySelectorAll('.pick').forEach(p => p.setAttribute('tabindex', '0'));
      this.svg.addEventListener('keydown', e => { if (e.key === 'Enter') { const p = e.target.closest('.pick'); if (p && opt.onPick) opt.onPick(p.dataset.k, p); } });
    }
    setEffects(list = []) { this.svg.querySelector('.L-fx').innerHTML = list.map(k => FX[k] || '').join(''); }
    highlight(keys = []) { this.svg.querySelectorAll('.hl').forEach(e => e.classList.remove('hl')); keys.forEach(k => this.svg.querySelectorAll(`[data-k="${k}"]`).forEach(e => e.classList.add('hl'))); }
    setLayers(o) { if ('lab' in o) this.svg.querySelector('.L-lab').style.display = o.lab ? '' : 'none'; }
  }
  KA.Circ = Circ; KA.CIRC_FX = Object.keys(FX);
})();
