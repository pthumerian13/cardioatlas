/* Kardiyo Atlas — etkileşimli kalp modeli (SVG). Ön (anterior) kesit görünüm: hastanın sağı ekranın solunda. */
window.KA = window.KA || {};
(function () {
  let UID = 0;
  const C = {
    myo: '#b5473f', myoD: '#7a2420', myoL: '#dc8577',
    a: '#d63a4d', aD: '#8f1225', aL: '#ef7d88',
    v: '#5572c9', vD: '#28408f', vL: '#8ea4e6',
    cond: '#ffd23f', jetS: '#ff9f1c', jetR: '#9b4dff', clot: '#3b0a12', plaque: '#f4d35e'
  };
  const tube = (k, d, w, o, i, extra = '', hi = '#fff') =>
    `<g class="pick ${extra}" data-k="${k}"><path d="${d}" fill="none" stroke="${o}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${i}" stroke-width="${w - 6}" stroke-linecap="round" class="inner"/><path d="${d}" fill="none" stroke="${hi}" stroke-opacity=".16" stroke-width="${w * .42}" stroke-linecap="round" transform="translate(-${w / 9},-${w / 14})"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="${Math.max(1.6, w / 11)}" stroke-linecap="round" transform="translate(-${w / 4.5},-${w / 9})"/></g>`;

  /* ---- geometri (atlas tarzı ön kesit; işaret noktaları sabit) ---- */
  const G = {
    peri: 'M100,186 C62,240 64,335 98,405 C126,485 205,565 300,603 C360,628 410,642 442,632 C505,604 550,505 550,400 C553,330 566,258 548,200 C522,156 462,168 400,172 C300,178 150,152 100,186Z',
    body: 'M150,186 C114,194 90,228 87,278 C84,322 96,350 112,370 C104,420 116,476 160,522 C222,576 322,614 410,630 C434,636 456,630 470,614 C524,552 550,468 540,392 C536,360 542,330 546,300 C552,260 546,214 518,194 C488,174 440,174 404,182 C384,168 360,172 358,188 C334,192 300,198 284,210 C266,194 236,184 200,182 Z',
    ra: 'M152,188 C116,196 92,232 90,280 C88,326 104,356 132,374 L228,374 C252,358 266,332 268,302 C270,272 264,248 252,228 C268,220 288,222 300,232 C302,216 286,200 266,194 C244,186 214,185 192,188 Z',
    rac: 'M158,204 C128,212 108,240 106,280 C104,318 118,344 140,360 L220,360 C238,346 250,326 252,300 C254,270 246,242 230,222 C214,207 190,201 158,204 Z',
    la: 'M394,212 C402,190 438,180 478,184 C516,188 542,212 544,250 C546,288 526,314 494,326 L416,326 C394,318 378,298 376,270 C374,246 382,226 394,212 Z',
    lac: 'M400,222 C410,203 440,197 476,199 C508,203 528,222 530,252 C532,282 516,304 490,312 L422,312 C404,306 392,290 390,268 C389,250 392,234 400,222 Z',
    laa: 'M398,216 C386,208 372,200 362,190 C354,182 358,171 368,174 C372,165 383,165 387,172 C395,169 403,176 405,186 C411,194 413,205 409,214 Z',
    rv: 'M114,372 C150,362 240,358 274,364 C282,372 286,380 286,386 L318,386 C320,374 328,362 342,358 C348,450 374,540 420,618 C340,612 228,578 164,520 C118,474 104,420 114,372 Z',
    rvc: 'M138,386 C176,377 234,375 262,379 C272,384 280,392 284,398 L314,398 C318,390 320,382 320,378 C326,452 346,522 378,578 C316,568 230,538 186,496 C152,462 134,424 138,386 Z',
    lv: 'M330,330 C390,312 490,312 524,372 C554,432 536,532 472,608 C454,630 424,632 410,612 C372,548 340,452 330,330 Z',
    lvc: 'M336,350 C364,342 416,336 468,344 C494,354 504,376 502,400 C514,454 494,524 448,578 C438,590 428,589 422,579 C390,524 366,448 358,372 C350,362 342,356 336,350 Z',
    sept: 'M318,378 C325,452 345,522 377,577 L422,579 C390,524 366,448 358,372 C348,362 340,356 332,352 C326,360 320,368 318,378 Z',
    svc: 'M170,14 L170,214', ivc: 'M90,656 C88,540 92,430 116,346',
    ao: 'M335,346 C325,282 305,200 315,124 C330,48 472,32 532,92 C562,122 568,172 568,226 L568,656',
    aoAsc: 'M335,346 C325,282 305,200 315,124', aoDesc: 'M560,140 C566,170 568,200 568,226 L568,656',
    bca: 'M372,64 C366,40 362,24 360,4', lcca: 'M424,46 C426,30 428,18 430,4', lsa: 'M474,50 C484,32 494,18 504,4',
    pt: 'M300,390 C304,322 334,244 386,196', lpa: 'M380,198 C432,170 500,160 616,166', rpa: 'M388,196 C330,170 250,162 24,170',
    pv1: 'M516,214 L624,188', pv2: 'M530,252 L630,250', pv3: 'M522,290 L626,316', pv4: 'M492,198 C520,170 560,150 600,128'
  };

  function svg(P) {
    const id = s => `${P}-${s}`, u = s => `url(#${P}-${s})`;
    const wall = (k, d, extra = '') => `<path d="${d}" fill="${u('gm')}" stroke="${C.myoD}" stroke-width="1.6"/><path d="${d}" fill="${u('fib')}"/>${extra}`;
    const trab = (d, w = 5) => `<path d="${d}" fill="none" stroke="${C.myoD}" stroke-width="${w + 2}" stroke-linecap="round" opacity=".75"/><path d="${d}" fill="none" stroke="${C.myo}" stroke-width="${w}" stroke-linecap="round"/>`;
    const papil = (d) => `<path d="${d}" fill="${u('gp')}" stroke="${C.myoD}" stroke-width="1.4"/>`;
    const chords = d => `<path d="${d}" fill="none" stroke="#fbf1ea" stroke-width="1.1" opacity=".95"/>`;
    return `<svg class="heart" viewBox="0 0 640 660" role="img" aria-label="Kalbin ön kesit modeli">
<defs>
 <radialGradient id="${id('ga')}" cx="42%" cy="32%" r="78%"><stop offset="0" stop-color="${C.aL}"/><stop offset=".55" stop-color="${C.a}"/><stop offset="1" stop-color="${C.aD}"/></radialGradient>
 <radialGradient id="${id('gv')}" cx="42%" cy="32%" r="78%"><stop offset="0" stop-color="${C.vL}"/><stop offset=".55" stop-color="${C.v}"/><stop offset="1" stop-color="${C.vD}"/></radialGradient>
 <radialGradient id="${id('gm')}" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="${C.myoL}"/><stop offset=".5" stop-color="${C.myo}"/><stop offset="1" stop-color="${C.myoD}"/></radialGradient>
 <linearGradient id="${id('gp')}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.myoD}"/><stop offset=".45" stop-color="${C.myoL}"/><stop offset="1" stop-color="${C.myoD}"/></linearGradient>
 <radialGradient id="${id('sh')}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#3a0d12" stop-opacity=".28"/><stop offset="1" stop-color="#3a0d12" stop-opacity="0"/></radialGradient>
 <pattern id="${id('fib')}" width="18" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)"><path d="M0,3 C5,1 13,5 18,3 M0,9 C5,7 13,11 18,9" fill="none" stroke="#4a0d10" stroke-opacity=".13" stroke-width="1.1"/><path d="M0,5 C6,3 12,7 18,5" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="1"/></pattern>
 <pattern id="${id('hatch')}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#3d1a3a" opacity=".55"/><line x1="0" y1="0" x2="0" y2="8" stroke="#140510" stroke-width="3" opacity=".6"/></pattern>
 <pattern id="${id('speck')}" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.6" fill="#f3e3b0" opacity=".85"/><circle cx="8" cy="7" r="1.2" fill="#f3e3b0" opacity=".7"/></pattern>
 <marker id="${id('arS')}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10z" fill="${C.jetS}"/></marker>
 <marker id="${id('arR')}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10z" fill="${C.jetR}"/></marker>
 <marker id="${id('arW')}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="#fff"/></marker>
 <marker id="${id('arK')}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="#222"/></marker>
 <filter id="${id('glow')}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <path id="${id('tp-ao')}" d="M318,300 C310,240 302,190 312,140"/><path id="${id('tp-pt')}" d="M306,366 C314,316 336,262 374,214"/>
 <path id="${id('tp-svc')}" d="M176,30 L176,170"/><path id="${id('tp-ivc')}" d="M96,640 C94,560 96,480 104,420"/>
 <path id="${id('tp-rpa')}" d="M40,166 C120,163 200,160 270,163"/><path id="${id('tp-lpa')}" d="M470,160 C520,158 560,160 612,162"/>
 <path id="${id('tp-dao')}" d="M574,330 L574,640"/>
</defs>
<g class="L-peri">
 <ellipse cx="330" cy="420" rx="270" ry="235" fill="${u('sh')}"/>
 <path class="pick peri" data-k="perikard" data-p="peri" d="${G.peri}" fill="#f6e3da" fill-opacity=".75" stroke="#dcb9ac" stroke-width="3"/>
</g>
<g class="L-back">
 ${tube('aorta', G.aoDesc, 38, C.aD, C.a, 'ao')}
 ${tube('pa', G.rpa, 26, C.vD, C.v, 'ptx')}
 ${tube('pv', G.pv1, 20, C.aD, C.a)}${tube('pv', G.pv2, 20, C.aD, C.a)}${tube('pv', G.pv3, 20, C.aD, C.a)}${tube('pv', G.pv4, 18, C.aD, C.a)}
 ${tube('ivc', G.ivc, 42, C.vD, C.v)}
 <path d="${G.body}" fill="${u('gm')}" stroke="${C.myoD}" stroke-width="2"/><path d="${G.body}" fill="${u('fib')}"/>
</g>
<g class="L-ch">
 <g class="pick part" data-k="rv" data-p="rv">${wall('rv', G.rv)}
  <g class="cav" data-p="rvc"><path d="${G.rvc}" fill="${u('gv')}" stroke="#f3cfc6" stroke-width="2" stroke-opacity=".7"/>
   ${trab('M170,470 C188,488 206,500 228,508')}${trab('M192,512 C230,530 262,540 300,552', 4)}${trab('M254,552 C290,562 326,568 360,566', 4)}${trab('M150,430 C158,448 166,460 178,468', 3.5)}
   ${trab('M332,470 C300,474 262,474 222,470', 7)}
   ${papil('M198,514 C196,480 202,456 212,444 C224,456 230,484 232,512 Z')}
   ${chords('M164,410 L208,448 M176,410 L210,446 M188,410 L214,446 M198,408 L216,448')}
  </g></g>
 <g class="pick part" data-k="lv" data-p="lv">${wall('lv', G.lv)}
  <g class="cav" data-p="lvc"><path d="${G.lvc}" fill="${u('ga')}" stroke="#f6d4ca" stroke-width="2" stroke-opacity=".7"/>
   ${trab('M440,560 C452,540 468,520 476,498', 4)}${trab('M424,548 C412,520 404,500 400,478', 4)}${trab('M458,570 C474,552 488,530 494,508', 3.5)}${trab('M430,574 C436,560 442,552 452,548', 3)}
   <g class="pick" data-k="papiller">${papil('M410,548 C406,506 414,470 430,448 C446,464 452,506 454,538 Z')}${papil('M484,528 C478,490 480,458 492,438 C506,452 514,492 516,524 Z')}</g>
   <path class="chord ch1" d="M444,374 L430,450 M436,370 L428,452" stroke="#fbf1ea" stroke-width="1.2" fill="none"/><path class="chord ch2" d="M468,374 L490,440 M476,370 L494,440" stroke="#fbf1ea" stroke-width="1.2" fill="none"/>${chords('M455,374 L432,450 M455,374 L490,442')}
  </g></g>
 <path class="pick" data-k="septum" d="${G.sept}" fill="${C.myo}" opacity=".001"/>
 <g class="fat" pointer-events="none"><ellipse cx="104" cy="372" rx="15" ry="8"/><ellipse cx="126" cy="380" rx="10" ry="6"/><ellipse cx="92" cy="360" rx="8" ry="6"/><ellipse cx="540" cy="330" rx="10" ry="7"/><ellipse cx="532" cy="344" rx="8" ry="5"/></g>
 <g class="pick part" data-k="ra" data-p="ra">${wall('ra', G.ra)}
  <g class="cav" data-p="rac"><path d="${G.rac}" fill="${u('gv')}" stroke="#f3cfc6" stroke-width="2" stroke-opacity=".7"/>
   <path d="M110,246 l20,8 M107,266 l22,5 M106,286 l22,1 M108,306 l21,-3 M114,326 l19,-6 M126,226 l16,10" stroke="${C.myo}" stroke-width="4.5" stroke-linecap="round" opacity=".8"/>
   <path d="M156,208 C134,240 128,292 138,344" fill="none" stroke="${C.myoD}" stroke-width="3" opacity=".45"/>
   <ellipse class="fossa" cx="206" cy="300" rx="16" ry="21" fill="#1d2f72" fill-opacity=".28" stroke="#c9d4ff" stroke-opacity=".55" stroke-width="2"/>
   <ellipse cx="128" cy="344" rx="16" ry="9" fill="${C.vD}" opacity=".85"/><path d="M114,338 C124,330 140,330 146,338" fill="none" stroke="#f3cfc6" stroke-width="2" opacity=".7"/>
   <ellipse cx="196" cy="348" rx="7" ry="5" fill="${C.vD}" opacity=".85"/>
  </g></g>
 <g class="pick part" data-k="la" data-p="la">${wall('la', G.la)}
  <path class="pick" data-k="laa" d="${G.laa}" fill="${u('gm')}" stroke="${C.myoD}" stroke-width="1.5"/><path d="M368,180 l8,4 M376,174 l4,8 M388,180 l2,8" stroke="${C.myoD}" stroke-width="1.2" opacity=".6"/>
  <g class="cav" data-p="lac"><path d="${G.lac}" fill="${u('ga')}" stroke="#f6d4ca" stroke-width="2" stroke-opacity=".7"/>
   <g fill="${C.aD}" opacity=".7"><ellipse cx="521" cy="222" rx="6" ry="9"/><ellipse cx="527" cy="252" rx="6" ry="9"/><ellipse cx="520" cy="286" rx="6" ry="9"/><ellipse cx="494" cy="208" rx="8" ry="5"/></g>
  </g></g>
</g>
<g class="L-front">
 ${tube('aorta', G.aoAsc + ' C330,48 472,32 532,92 C552,112 560,130 562,150', 38, C.aD, C.a, 'ao')}
 <g class="pick ao" data-k="aorta"><path d="M312,344 C304,320 310,298 322,292 C330,300 340,300 348,292 C362,298 364,322 356,344 Z" fill="${C.a}" stroke="${C.aD}" stroke-width="3"/><path d="M318,330 C316,316 320,304 326,300" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/></g>
 ${tube('aorta', G.bca, 18, C.aD, C.a, 'ao')}${tube('aorta', G.lcca, 15, C.aD, C.a, 'ao')}${tube('aorta', G.lsa, 15, C.aD, C.a, 'ao')}
 ${tube('svc', G.svc, 40, C.vD, C.v)}
 ${tube('pa', G.lpa, 26, C.vD, C.v, 'ptx')}
 ${tube('pa', G.pt, 36, C.vD, C.v, 'ptx')}
</g>
<g class="L-valves">
 <g class="pick valve" data-k="trikuspit" data-v="tri"><path class="ann" d="M138,370 L220,370" stroke="#f2d9cc" stroke-width="5" stroke-linecap="round"/><path d="M140,370 C146,388 156,402 166,412 C172,398 176,384 178,372 Z M218,370 C210,388 198,402 188,412 C182,398 180,384 180,372 Z" fill="#fbeee6" fill-opacity=".32"/><path class="lf" d="M140,370 C148,388 156,402 166,412" fill="none" stroke="#fff4ec" stroke-width="3.5" stroke-linecap="round"/><path class="lf" d="M218,370 C208,388 198,402 188,412" fill="none" stroke="#fff4ec" stroke-width="3.5" stroke-linecap="round"/><g class="calc"><circle cx="150" cy="380" r="3"/><circle cx="205" cy="382" r="3"/></g></g>
 <g class="pick valve" data-k="mitral" data-v="mit"><path class="ann" d="M416,324 L494,324" stroke="#f2d9cc" stroke-width="5" stroke-linecap="round"/><path d="M420,324 C428,346 438,362 446,376 C452,360 452,340 448,326 Z M490,324 C484,342 474,360 466,374 C462,358 462,340 466,326 Z" fill="#fbeee6" fill-opacity=".32"/><path class="lf lfa" d="M420,324 C430,346 440,362 446,376" fill="none" stroke="#fff4ec" stroke-width="3.5" stroke-linecap="round"/><path class="lf lfp" d="M490,324 C482,344 472,360 466,374" fill="none" stroke="#fff4ec" stroke-width="3.5" stroke-linecap="round"/><g class="calc"><circle cx="428" cy="338" r="3.4"/><circle cx="483" cy="340" r="3.4"/><circle cx="440" cy="358" r="2.6"/></g></g>
 <g class="pick valve" data-k="aortkapak" data-v="aor"><path class="ann" d="M314,346 L356,346" stroke="#f2d9cc" stroke-width="5" stroke-linecap="round"/><path d="M316,345 Q322,328 330,345 Z M330,345 Q336,326 342,345 Z M342,345 Q348,328 354,345 Z" fill="#fbeee6" fill-opacity=".5"/><path class="lf" d="M316,345 Q322,328 330,345 Q336,326 342,345 Q348,328 354,345" fill="none" stroke="#fff4ec" stroke-width="3"/><g class="calc"><circle cx="326" cy="338" r="3.4"/><circle cx="344" cy="338" r="3.4"/></g></g>
 <g class="pick valve" data-k="pulmonerkapak" data-v="pul"><path class="ann" d="M282,388 L318,388" stroke="#f2d9cc" stroke-width="5" stroke-linecap="round"/><path d="M284,387 Q290,372 296,387 Z M296,387 Q301,370 306,387 Z M306,387 Q311,372 316,387 Z" fill="#fbeee6" fill-opacity=".5"/><path class="lf" d="M284,387 Q290,372 296,387 Q301,370 306,387 Q311,372 316,387" fill="none" stroke="#fff4ec" stroke-width="3"/><g class="calc"><circle cx="292" cy="380" r="3"/><circle cx="308" cy="380" r="3"/></g></g>
</g>
<g class="L-act" pointer-events="none">
 <path data-a="ra" d="${G.ra}" fill="${C.cond}" opacity="0"/>
 <path data-a="la" d="${G.la}" fill="${C.cond}" opacity="0"/>
 <path data-a="rv" d="${G.rv}" fill="${C.cond}" opacity="0"/><path data-a="lv" d="${G.lv}" fill="${C.cond}" opacity="0"/>
 <g class="flick"></g>
</g>
<g class="L-cor" style="display:none">
 <g class="pick cor" data-k="lmca"><path d="M352,330 C362,322 372,316 386,314" /></g>
 <g class="pick cor" data-k="lad"><path class="lad" d="M386,314 C366,338 346,362 344,402 C346,472 376,542 420,614"/><path class="lad d" d="M347,420 C380,430 420,442 462,472"/><path class="lad d" d="M358,494 C390,504 420,518 452,544"/></g>
 <g class="pick cor" data-k="lcx"><path class="lcx" d="M386,314 C430,318 480,320 520,340 C546,362 550,402 542,444"/><path class="lcx d" d="M528,354 C512,400 506,440 500,482"/><path class="lcx d" d="M543,420 C532,462 516,502 496,532"/></g>
 <g class="pick cor" data-k="rca"><path class="rca" d="M322,348 C300,364 250,371 200,372 C150,372 118,382 104,422 C98,472 140,532 232,576"/><path class="rca d" d="M116,440 C160,470 202,500 242,522"/><path class="rca" d="M232,576 C292,602 352,614 412,618"/></g>
 <g class="cortxt"></g>
</g>
<g class="L-cond" style="display:none">
 <path class="cpath bach" d="M196,180 C262,158 342,168 402,206"/>
 <path class="cpath inod" d="M190,190 C218,238 238,300 260,346"/><path class="cpath inod" d="M182,192 C176,260 210,320 256,350"/><path class="cpath inod" d="M198,188 C250,220 262,300 264,344"/>
 <path class="cpath his" d="M262,352 C292,360 320,368 340,382"/>
 <path class="cpath rbb" d="M336,384 C326,432 318,482 320,532"/>
 <path class="cpath lbb" d="M342,384 C354,424 364,472 382,522"/><path class="cpath lbb" d="M350,410 C382,430 422,450 472,470"/><path class="cpath lbb" d="M360,452 C390,500 420,540 440,576"/>
 <path class="cpath purk" d="M382,522 C396,562 420,592 442,602 M320,532 C290,544 242,532 200,502 M472,470 C500,480 512,510 505,540 M440,576 C460,590 470,598 478,590 M320,532 C340,560 370,580 400,596"/>
 <ellipse class="node pick" data-k="sa" cx="190" cy="186" rx="12" ry="7"/><ellipse class="node pick" data-k="av" cx="262" cy="350" rx="11" ry="7"/>
</g>
<g class="L-extra">
 <path class="kent" d="M502,318 L522,340" stroke="#ff4fd8" stroke-width="7" stroke-linecap="round" style="display:none"/>
 <g class="pacer" style="display:none"><path d="M120,4 C140,30 158,40 164,70 L166,206 C170,300 186,360 222,420 C262,480 322,540 372,566" fill="none" stroke="#2f2f2f" stroke-width="4"/><circle cx="372" cy="566" r="6" fill="#bbb" stroke="#222" stroke-width="2"/><rect x="62" y="-6" width="64" height="40" rx="12" fill="#b9bec7" stroke="#555" stroke-width="2"/></g>
</g>
<g class="L-fx"></g>
<g class="L-flow" style="display:none" fill="none" stroke-linecap="round">
 <path class="flowdash" d="M170,30 L170,230" stroke="#dfe7ff" stroke-width="5"/><path class="flowdash" d="M90,640 C88,540 94,430 120,330" stroke="#dfe7ff" stroke-width="5"/>
 <path class="flowdash" d="M176,300 L176,430 C200,480 250,480 285,440 C300,410 302,390 306,360 C316,300 336,250 380,204" stroke="#dfe7ff" stroke-width="5"/>
 <path class="flowdash" d="M380,200 C330,174 250,164 40,170 M392,196 C440,172 500,162 610,166" stroke="#dfe7ff" stroke-width="4"/>
 <path class="flowdash" d="M620,190 L500,236 M626,252 L520,254 M622,314 L510,280" stroke="#ffe0e4" stroke-width="4"/>
 <path class="flowdash" d="M455,270 L455,420 C440,500 420,540 405,520 C380,460 360,400 340,350 C328,290 310,200 316,130 C330,58 470,40 530,94 C562,126 568,180 568,250 L568,640" stroke="#ffe0e4" stroke-width="5"/>
</g>
<g class="L-dots" pointer-events="none"></g>
<g class="L-lab" pointer-events="none" font-size="13" font-weight="700">
 <text class="lab-in" x="168" y="252" text-anchor="middle">Sağ atriyum</text><text class="lab-in" x="232" y="462" text-anchor="middle">Sağ ventrikül</text>
 <text class="lab-in" x="462" y="262" text-anchor="middle">Sol atriyum</text><text class="lab-in" x="440" y="430" text-anchor="middle">Sol ventrikül</text>
 <text class="lab-tp" font-size="12"><textPath href="#${id('tp-ao')}">Aorta</textPath></text>
 <text class="lab-tp" font-size="11.5"><textPath href="#${id('tp-pt')}">Pulmoner trunkus</textPath></text>
 <text class="lab-tp" font-size="11"><textPath href="#${id('tp-svc')}">V. cava superior</textPath></text>
 <text class="lab-tp" font-size="11"><textPath href="#${id('tp-ivc')}">V. cava inferior</textPath></text>
 <text class="lab-tp" font-size="10.5"><textPath href="#${id('tp-rpa')}">Sağ pulmoner arter</textPath></text>
 <text class="lab-tp" font-size="10.5"><textPath href="#${id('tp-lpa')}">Sol pulm. arter</textPath></text>
 <text class="lab-tp" font-size="11"><textPath href="#${id('tp-dao')}">Desendan aorta</textPath></text>
 <text class="lab-out" x="596" y="346" text-anchor="middle" font-size="11">Pulmoner</text><text class="lab-out" x="596" y="360" text-anchor="middle" font-size="11">venler</text>
 <text class="lab-out" x="420" y="22" font-size="11">Arkus aorta</text>
 <text class="lab-sm" x="178" y="400" text-anchor="middle">Triküspit</text><text class="lab-sm" x="455" y="398" text-anchor="middle">Mitral</text>
 <text class="lab-sm" x="362" y="368">Aort k.</text><text class="lab-sm" x="276" y="404" text-anchor="end">Pulmoner k.</text>
 <text class="lab-sm" x="358" y="540" transform="rotate(-62 358 540)" text-anchor="middle">Septum</text>
 <text class="lab-out" x="78" y="610" font-size="11" text-anchor="end"></text>
</g>
<g class="L-lab2" pointer-events="none" font-size="11.5" font-weight="700"></g>
</svg>`;
  }

  const CSS = `
.heart .lab-in{fill:#fff;paint-order:stroke;stroke:rgba(40,0,10,.45);stroke-width:3px}
.heart .lab-tp{fill:#fff;letter-spacing:.3px}
.heart .lab-out{fill:var(--ink);paint-order:stroke;stroke:var(--bg2);stroke-width:4px}
.heart .lab-sm{fill:#fff;font-size:11px;paint-order:stroke;stroke:rgba(20,0,10,.55);stroke-width:3px}
.heart .L-cor path{fill:none;stroke:#e01e37;stroke-width:6;stroke-linecap:round;paint-order:stroke}
.heart .L-cor path.d{stroke-width:4}
.heart .L-cor .cor{filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 1.5px #fff)}
.heart .L-cor .cor.dim path{stroke:#8a7a7d;stroke-dasharray:6 5}
.heart .L-cor .cor.dim path.keep{stroke:#e01e37;stroke-dasharray:none}
.heart .cpath{fill:none;stroke:${C.cond};stroke-width:4.5;stroke-linecap:round;filter:drop-shadow(0 0 2px rgba(0,0,0,.45))}
.heart .cpath.inod,.heart .cpath.bach{stroke-width:2.5;stroke-dasharray:5 4}
.heart .cpath.purk{stroke-width:2.2}
.heart .node{fill:${C.cond};stroke:#7a5800;stroke-width:2}
.heart .valve .calc{fill:#fff6c9;stroke:#8c7a30;stroke-width:1;display:none}
.heart .valve.sten .calc{display:inline}
.heart .valve.sten .lf{stroke:#ffd08a;stroke-width:7}
.heart .valve.regurg .ann{stroke:#c9a0ff}
.heart .valve.hot .ann{stroke:${C.cond};filter:drop-shadow(0 0 4px ${C.cond})}
.heart.fx-tga .ao .inner{stroke:${C.v}}.heart.fx-tga .ptx .inner{stroke:${C.a}}
.heart .L-lab2 text{fill:var(--ink);paint-order:stroke;stroke:var(--bg2);stroke-width:4px}
.heart .fxlab{font:700 12px var(--sans);fill:var(--ink);paint-order:stroke;stroke:var(--bg2);stroke-width:4px}
.heart .fat ellipse{fill:#e8cf96;stroke:#b8914a;stroke-width:1;opacity:.85}
.heart .part,.heart .cav{transform-box:fill-box;transform-origin:center}
`;
  if (!document.getElementById('heart-css')) { const s = document.createElement('style'); s.id = 'heart-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---- hastalık efektleri ---- */
  // sc: ölçek ayarları (myo / kavite). svg: üst katman çizimi. on: açılacak katmanlar. v: kapak durumları
  function FX(P) {
    const m = s => `url(#${P}-${s})`;
    const jetS = (d, w = 7) => `<path d="${d}" fill="none" stroke="${C.jetS}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="10 5" marker-end="${m('arS')}"><animate attributeName="stroke-dashoffset" from="30" to="0" dur=".6s" repeatCount="indefinite"/></path>`;
    const jetR = (d, w = 7) => `<path d="${d}" fill="none" stroke="${C.jetR}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="10 5" marker-end="${m('arR')}"><animate attributeName="stroke-dashoffset" from="30" to="0" dur=".6s" repeatCount="indefinite"/></path>`;
    const lab = (x, y, t, a = 'start') => `<text class="fxlab" x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
    const clot = (x, y, r = 9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.clot}" stroke="#fff" stroke-width="1.5"/><path d="M${x - 6},${y - 6} l12,12 M${x + 6},${y - 6} l-12,12" stroke="#fff" stroke-width="2"/>`;
    const blob = (x, y, r, f, s = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="1.5"/>`;
    const plaque = (x, y, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4.5" fill="${C.plaque}" stroke="#8a6d00" stroke-width="1.4" transform="rotate(${rot} ${x} ${y})"/>`;
    const inf = d => `<path d="${d}" fill="${m('hatch')}" stroke="#2a0a20" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    return {
      lvh: { sc: { lvc: .78, lv: 1.03 } }, rvh: { sc: { rvc: .8 } },
      'lv-dilate': { sc: { lv: 1.1, lvc: 1.2 } }, 'rv-dilate': { sc: { rv: 1.08, rvc: 1.17 } },
      'la-dilate': { sc: { la: 1.18, lac: 1.22 } }, 'ra-dilate': { sc: { ra: 1.13, rac: 1.17 } },
      as: { v: { aor: 'sten' }, svg: jetS('M335,336 C330,300 324,262 320,226') + lab(250, 230, 'Darlık jeti', 'end') },
      ar: { v: { aor: 'regurg' }, svg: jetR('M338,352 C362,392 382,432 398,482') + lab(404, 500, 'Diyastolik geri akım') },
      ms: { v: { mit: 'sten' }, svg: jetS('M455,300 L455,392') + lab(470, 300, 'Balık ağzı orifis') },
      mr: { v: { mit: 'regurg' }, svg: jetR('M455,348 C452,306 444,276 426,246') + lab(500, 214, 'Sistolik geri akım') },
      tr: { v: { tri: 'regurg' }, svg: jetR('M178,384 C176,340 172,300 162,262') + lab(96, 238, 'TY jeti') },
      ps: { v: { pul: 'sten' }, svg: jetS('M300,372 C306,330 324,292 350,254') },
      mvp: { v: { mit: 'regurg' }, svg: `<path d="M455,322 C468,292 492,296 492,322" fill="none" stroke="#fff3ea" stroke-width="5"/>` + jetR('M470,330 C480,300 490,284 500,268', 5) + lab(512, 296, 'Arka yaprakçık prolapsusu') },
      hcm: { sc: { lvc: .72 }, svg: `<path d="M326,368 C364,352 392,380 392,420 C390,462 364,486 346,474 C334,440 328,402 326,368Z" fill="${C.myo}" stroke="${C.myoD}" stroke-width="2"/>` + jetS('M380,372 C366,362 352,356 340,350', 6) + jetR('M446,352 C440,318 432,292 420,268', 5) + lab(398, 410, 'Asimetrik septal hipertrofi') + lab(472, 290, 'SAM + MY') },
      vsd: { svg: `<ellipse cx="350" cy="440" rx="12" ry="10" fill="#7c3e86" stroke="#fff" stroke-width="2"/>` + jetR('M388,440 L306,440', 6) + lab(300, 424, 'VSD: sol→sağ şant', 'end') },
      asd: { svg: `<path d="M392,288 C340,312 270,316 222,302" fill="none" stroke="${C.jetR}" stroke-width="6" stroke-dasharray="8 5" marker-end="${m('arR')}"><animate attributeName="stroke-dashoffset" from="26" to="0" dur=".7s" repeatCount="indefinite"/></path>` + `<ellipse cx="206" cy="300" rx="12" ry="16" fill="#2a0a20" stroke="#fff" stroke-width="2"/><ellipse cx="392" cy="288" rx="6" ry="11" fill="#7c3e86" stroke="#fff" stroke-width="2"/>` + lab(300, 340, 'ASD (fossa ovalis): LA→RA şant', 'middle') },
      pda: { svg: `<path d="M486,96 C488,120 488,140 486,156" stroke="#8a5aa8" stroke-width="14" fill="none" stroke-linecap="round"/>` + jetR('M486,98 L486,152', 5) + lab(498, 128, 'PDA (aorta→PA)') },
      coarct: { svg: `<path d="M538,96 l14,14 l-18,4z M582,118 l-16,10 l16,10z" fill="var(--bg2)"/><rect x="546" y="112" width="20" height="6" fill="${C.aD}"/>` + lab(600, 100, 'Koarktasyon', 'end') + lab(520, 640, 'Alt ekstremite nabızları zayıf', 'end') },
      tof: { sc: { rvc: .8 }, svg: `<ellipse cx="350" cy="410" rx="12" ry="11" fill="#7c3e86" stroke="#fff" stroke-width="2"/>` + jetR('M250,450 C300,420 324,388 332,340', 6) + lab(200, 520, '1) Pulmoner stenoz  2) VSD', 'start') + lab(200, 538, '3) Ata binen aorta  4) RVH', 'start') },
      tga: { cls: 'fx-tga', svg: lab(320, 640, 'Aorta RV’den, pulmoner arter LV’den çıkar: paralel dolaşım', 'middle') },
      dissection: { svg: `<path d="M330,334 C320,268 304,196 318,130 C336,62 462,46 526,100 C554,126 562,170 562,226 L562,600" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 4"/><path d="M328,310 C318,250 306,190 318,140" fill="none" stroke="#5a0a18" stroke-width="10" opacity=".55"/>` + `<circle cx="326" cy="296" r="7" fill="#fff" stroke="#5a0a18" stroke-width="2"/>` + lab(250, 300, 'İntimal yırtık', 'end') + lab(600, 400, 'Yalancı lümen', 'end') },
      'root-dilate': { svg: `<ellipse cx="332" cy="300" rx="30" ry="36" fill="${C.a}" stroke="${C.aD}" stroke-width="4"/>` + lab(270, 290, 'Aort kökü dilatasyonu', 'end') },
      'pa-dilate': { svg: `<path d="${G.pt}" stroke="${C.vD}" stroke-width="52" fill="none" stroke-linecap="round" opacity=".9"/><path d="${G.pt}" stroke="${C.v}" stroke-width="44" fill="none" stroke-linecap="round" opacity=".9"/>` + lab(400, 300, 'Dilate pulmoner arter') },
      pe: { svg: clot(120, 168, 11) + clot(392, 196, 13) + clot(560, 164, 10) + lab(392, 160, 'Pulmoner emboli (eyer/saddle)', 'middle') },
      'pulm-edema': { svg: jetR('M520,250 L612,246', 5) + jetR('M512,220 L606,196', 5) + lab(620, 330, 'Pulmoner konjesyon', 'end') + `<g fill="#9ec7ff" opacity=".85"><circle cx="604" cy="214" r="4"/><circle cx="616" cy="236" r="3"/><circle cx="596" cy="300" r="4"/><circle cx="612" cy="286" r="3"/></g>` },
      effusion: { peri: 'eff', svg: lab(80, 560, 'Perikardiyal sıvı', 'middle') },
      tamponade: { peri: 'tamp', sc: { ra: .86, rac: .7, rv: .92, rvc: .72 }, svg: lab(80, 560, 'Tamponad: RA/RV diyastolik kollaps', 'start') },
      constrictive: { peri: 'cons', sc: { lvc: .9, rvc: .9 }, svg: lab(86, 590, 'Kalınlaşmış, kalsifik perikard', 'start') },
      pericarditis: { peri: 'inf', svg: lab(78, 560, 'İnflame perikard (sürtünme)', 'start') },
      'veg-mit': { v: { mit: 'regurg' }, svg: blob(440, 352, 8, '#e8d9a8', '#7a5d00') + blob(450, 362, 5, '#e8d9a8', '#7a5d00') + jetR('M455,350 C452,306 444,276 426,246', 5) + lab(500, 214, 'Vejetasyon + MY') },
      'veg-tri': { v: { tri: 'regurg' }, svg: blob(160, 392, 8, '#e8d9a8', '#7a5d00') + blob(190, 396, 6, '#e8d9a8', '#7a5d00') + lab(108, 420, 'Triküspit vejetasyonu', 'end') + jetR('M300,300 C330,240 360,210 380,200', 4) + lab(210, 230, 'Septik pulmoner emboli', 'end') },
      'veg-aor': { v: { aor: 'regurg' }, svg: blob(326, 332, 7, '#e8d9a8', '#7a5d00') + blob(346, 334, 5, '#e8d9a8', '#7a5d00') + lab(260, 330, 'Aortik vejetasyon', 'end') },
      'thrombus-la': { svg: blob(396, 198, 9, C.clot) + lab(384, 180, 'LAA trombüsü', 'end') },
      'thrombus-lv': { svg: blob(432, 562, 11, C.clot) + lab(470, 600, 'Apikal LV trombüsü') },
      'lv-aneurysm': { svg: `<path d="M404,600 C398,646 460,656 472,598" fill="${C.myoL}" stroke="${C.myoD}" stroke-width="2"/><path d="M412,598 C410,632 452,640 462,596" fill="${C.a}" opacity=".85"/>` + lab(480, 640, 'İnce duvarlı anevrizma') },
      takotsubo: { svg: `<path d="M380,520 C360,600 420,660 470,610 C510,560 500,520 480,500" fill="${C.a}" stroke="${C.myoD}" stroke-width="3" opacity=".92"/>` + lab(520, 640, 'Apikal balonlaşma, bazal hiperkinezi', 'end') },
      'pap-rupture': { v: { mit: 'regurg' }, hide: '.ch2', svg: `<path d="M490,322 C500,300 494,286 478,280" fill="none" stroke="#fff3ea" stroke-width="5"/><path d="M484,430 L478,412" stroke="#f6e1d6" stroke-width="2"/>` + jetR('M462,350 C456,306 446,278 428,250', 8) + lab(520, 300, 'Kopuk korda → flail yaprakçık') },
      vsr: { svg: `<ellipse cx="380" cy="530" rx="10" ry="9" fill="#2a0a20" stroke="#fff" stroke-width="2"/>` + jetR('M412,530 L330,520', 6) + lab(300, 560, 'Septal rüptür', 'end') },
      myocarditis: { svg: [[480, 430], [500, 380], [410, 600], [360, 400], [150, 420], [460, 330], [130, 470], [510, 500]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ff7a00" opacity=".7"><animate attributeName="opacity" values=".3;.85;.3" dur="1.8s" repeatCount="indefinite"/></circle>`).join('') + lab(520, 640, 'Yamalı inflamasyon / nekroz', 'end') },
      arvc: { sc: { rv: 1.06, rvc: 1.15 }, svg: [[130, 430], [160, 500], [220, 545], [290, 580], [124, 390]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="8" fill="#f2e29b" stroke="#a48b2c"/>`).join('') + lab(110, 600, 'RV serbest duvar fibro-yağlı infiltrasyon', 'start') },
      amyloid: { sc: { lvc: .8, rvc: .85, la: 1.14, ra: 1.1 }, svg: `<path d="${G.lv}" fill="${m('speck')}"/><path d="${G.rv}" fill="${m('speck')}"/>` + lab(520, 640, 'Kalın, benekli (granüler) duvar', 'end') },
      'isch-sub': { svg: `<path d="${G.lvc}" fill="none" stroke="#3d1a3a" stroke-width="10" opacity=".6"/>` + lab(520, 640, 'Subendokardiyal iskemi', 'end') },
      'inf-ant': { on: ['cor'], svg: inf('M340,360 C344,446 368,526 414,612 C432,626 452,608 470,582 C440,526 412,446 404,352 Z') + lab(330, 640, 'Anterior / septal / apikal infarkt', 'middle') },
      'inf-lat': { on: ['cor'], svg: inf('M492,330 C528,350 546,420 532,492 C520,530 508,540 500,530 C510,470 510,400 484,338Z') + lab(620, 470, 'Lateral infarkt', 'end') },
      'inf-inf': { on: ['cor'], svg: inf('M290,566 C350,596 404,620 452,614 C472,604 480,586 470,574 C430,590 380,584 330,556Z') + lab(330, 650, 'İnferior infarkt', 'middle') },
      'inf-rv': { on: ['cor'], svg: inf('M120,380 C108,420 124,470 168,516 C200,546 240,566 280,580 C240,540 180,500 150,460 C136,430 134,404 140,386Z') + lab(60, 470, 'RV infarktı', 'middle') },
      'occ-lad': { on: ['cor'], dim: 'lad', svg: clot(362, 336) + lab(290, 316, 'LAD proksimal tıkanıklık', 'end') },
      'occ-rca': { on: ['cor'], dim: 'rca', svg: clot(236, 371) + lab(236, 350, 'RCA tıkanıklığı', 'middle') },
      'occ-lcx': { on: ['cor'], dim: 'lcx', svg: clot(452, 318) + lab(510, 300, 'LCx tıkanıklığı') },
      'plaque-lad': { on: ['cor'], svg: plaque(352, 352, -60) + plaque(346, 420, -90) + lab(290, 330, 'Stabil plak (%70+ darlık)', 'end') },
      'plaque-all': { on: ['cor'], svg: plaque(352, 352, -60) + plaque(468, 320, 0) + plaque(210, 372, 0) + plaque(110, 430, 70) },
      'thromb-lad': { on: ['cor'], svg: plaque(352, 352, -60) + blob(356, 352, 5, '#7a1020') + lab(290, 330, 'Plak rüptürü + kısmi trombüs', 'end') },
      'spasm-rca': { on: ['cor'], svg: `<path d="M224,366 l10,10 l10,-10 l10,10" stroke="#fff" stroke-width="3" fill="none"/>` + lab(240, 350, 'Koroner vazospazm', 'middle') },
      kent: { show: '.kent', svg: lab(534, 352, 'Aksesuar yol (Kent)') },
      pacer: { show: '.pacer' },
      'conduct': { on: ['cond'] },
      'scar-lv': { svg: `<ellipse cx="470" cy="500" rx="22" ry="16" fill="${m('hatch')}" stroke="#2a0a20"/>` }
    };
  }

  class Heart {
    constructor(host, opt = {}) {
      this.P = 'h' + (++UID);
      this.host = host; host.innerHTML = svg(this.P);
      this.svg = host.querySelector('svg');
      this.fxlib = FX(this.P);
      this.base = {}; this.beat = { a: 0, v: 0 };
      this.opt = opt; this.layers = { flow: false, cor: false, cond: false, lab: true };
      this.parts = {}; this.svg.querySelectorAll('[data-p]').forEach(e => this.parts[e.dataset.p] = e);
      this.act = {}; this.svg.querySelectorAll('[data-a]').forEach(e => this.act[e.dataset.a] = e);
      this.dots = this.svg.querySelector('.L-dots'); this.flickG = this.svg.querySelector('.flick');
      this.svg.addEventListener('click', e => { const p = e.target.closest('.pick'); if (p && opt.onPick) opt.onPick(p.dataset.k, p); });
      this.svg.addEventListener('keydown', e => { if (e.key === 'Enter') { const p = e.target.closest('.pick'); if (p && opt.onPick) opt.onPick(p.dataset.k, p); } });
      this.svg.querySelectorAll('.pick').forEach(p => { p.setAttribute('tabindex', '0'); });
      this.corLabels();
    }
    corLabels() {
      const t = [[372, 304, 'LMCA'], [318, 404, 'LAD'], [470, 482, 'D'], [528, 316, 'LCx'], [512, 508, 'OM'], [236, 362, 'RCA'], [82, 468, 'RCA'], [300, 632, 'PDA'], [228, 534, 'AM']];
      this.svg.querySelector('.cortxt').innerHTML = t.map(([x, y, s]) => `<text x="${x}" y="${y}" font-size="11.5" font-weight="800" fill="#fff" stroke="#7a0016" stroke-width="3" paint-order="stroke">${s}</text>`).join('');
      const c = [[206, 176, 'SA düğüm'], [234, 342, 'AV düğüm'], [318, 402, 'His'], [276, 512, 'Sağ dal'], [390, 512, 'Sol dal'], [452, 618, 'Purkinje'], [292, 160, 'Bachmann']];
      this.condLab = c.map(([x, y, s]) => `<text x="${x}" y="${y}" font-size="11.5" font-weight="800" fill="#4d3600" stroke="#fff6cf" stroke-width="3.5" paint-order="stroke">${s}</text>`).join('');
      const g = this.svg.querySelector('.L-cond'); g.insertAdjacentHTML('beforeend', this.condLab);
    }
    setLayers(o) {
      Object.assign(this.layers, o);
      const s = (sel, on) => { const e = this.svg.querySelector(sel); if (e) e.style.display = on ? '' : 'none'; };
      s('.L-flow', this.layers.flow); s('.L-cor', this.layers.cor); s('.L-cond', this.layers.cond); s('.L-lab', this.layers.lab);
    }
    highlight(keys = []) {
      this.svg.querySelectorAll('.hl').forEach(e => e.classList.remove('hl'));
      keys.forEach(k => this.svg.querySelectorAll(`[data-k="${k}"]`).forEach(e => e.classList.add('hl')));
      if (keys.some(k => ['lmca', 'lad', 'lcx', 'rca'].includes(k))) this.setLayers({ cor: true });
      if (keys.some(k => ['sa', 'av'].includes(k))) this.setLayers({ cond: true });
    }
    setEffects(list = [], keepLayers = false) {
      const fx = this.fxlib; this.base = {};
      const L = this.svg.querySelector('.L-fx'); let html = '';
      this.svg.classList.remove('fx-tga');
      this.svg.querySelectorAll('.valve').forEach(v => v.classList.remove('sten', 'regurg'));
      this.svg.querySelectorAll('.kent,.pacer').forEach(e => e.style.display = 'none');
      this.svg.querySelectorAll('.chord').forEach(e => e.style.display = '');
      this.svg.querySelectorAll('.L-cor .cor').forEach(e => e.classList.remove('dim'));
      const peri = this.parts.peri; peri.setAttribute('fill', '#f7e4dc'); peri.setAttribute('stroke', '#d9b6aa'); peri.setAttribute('stroke-width', '3'); peri.style.transform = ''; peri.style.filter = '';
      const on = {};
      list.forEach(k => {
        const f = fx[k]; if (!f) return;
        if (f.sc) for (const p in f.sc) this.base[p] = (this.base[p] || 1) * f.sc[p];
        if (f.v) for (const v in f.v) this.svg.querySelector(`[data-v="${v}"]`).classList.add(f.v[v]);
        if (f.svg) html += f.svg;
        if (f.cls) this.svg.classList.add(f.cls);
        if (f.show) this.svg.querySelectorAll(f.show).forEach(e => e.style.display = '');
        if (f.hide) this.svg.querySelectorAll(f.hide).forEach(e => e.style.display = 'none');
        if (f.on) f.on.forEach(x => on[x] = true);
        if (f.dim) { const c = this.svg.querySelector(`.L-cor [data-k="${f.dim}"]`); if (c) c.classList.add('dim'); }
        if (f.peri) {
          peri.style.transformBox = 'fill-box'; peri.style.transformOrigin = 'center';
          if (f.peri === 'eff') { peri.setAttribute('fill', '#f2d27a'); peri.style.transform = 'scale(1.06)'; }
          if (f.peri === 'tamp') { peri.setAttribute('fill', '#f0c44e'); peri.style.transform = 'scale(1.1)'; }
          if (f.peri === 'cons') { peri.setAttribute('stroke', '#7d7468'); peri.setAttribute('stroke-width', '16'); peri.setAttribute('fill', '#d9cfc4'); }
          if (f.peri === 'inf') { peri.setAttribute('stroke', '#ff3b3b'); peri.setAttribute('stroke-width', '8'); peri.style.filter = 'drop-shadow(0 0 6px #ff3b3b)'; }
        }
      });
      L.innerHTML = html;
      if (!keepLayers) this.setLayers({ cor: !!on.cor, cond: !!on.cond });
      else { if (on.cor) this.setLayers({ cor: true }); if (on.cond) this.setLayers({ cond: true }); }
      this.applyScale();
    }
    applyScale() {
      const a = 1 - .045 * this.beat.a, v = 1 - .06 * this.beat.v;
      const set = (p, s) => { const e = this.parts[p]; if (e) e.style.transform = `scale(${s})`; };
      const b = p => this.base[p] || 1;
      set('ra', b('ra') * a); set('la', b('la') * a); set('rac', b('rac')); set('lac', b('lac'));
      set('rv', b('rv') * v); set('lv', b('lv') * v); set('rvc', b('rvc') * (1 - .1 * this.beat.v)); set('lvc', b('lvc') * (1 - .12 * this.beat.v));
    }
    /* s: {a,v contraction 0..1, act:{ra,la,rv,lv,sa,av,his,bb,kent,pacer,block}, dots:[[x,y,col]], flick:{atria,vent,amt}} */
    frame(s) {
      this.beat.a = s.a || 0; this.beat.v = s.v || 0; this.applyScale();
      const A = s.act || {};
      for (const k of ['ra', 'la', 'rv', 'lv']) this.act[k].setAttribute('opacity', ((A[k] || 0) * .55).toFixed(3));
      const cond = this.svg.querySelector('.L-cond');
      if (this.layers.cond) {
        const glow = (sel, v, col) => cond.querySelectorAll(sel).forEach(e => { e.style.stroke = v > .05 ? (col || '#fff7c2') : ''; e.style.strokeWidth = v > .05 ? '' : ''; e.style.filter = v > .05 ? `drop-shadow(0 0 ${4 + 6 * v}px ${col || '#ffe14a'})` : ''; });
        glow('.inod,.bach', A.ra || 0); glow('.his', A.his || 0); glow('.lbb,.rbb', A.bb || 0); glow('.purk', A.purk || 0);
        const sa = cond.querySelector('[data-k="sa"]'), av = cond.querySelector('[data-k="av"]');
        sa.style.fill = (A.sa || 0) > .05 ? '#fff' : ''; sa.style.filter = (A.sa || 0) > .05 ? 'drop-shadow(0 0 8px #ffe14a)' : '';
        av.style.fill = A.block > .05 ? '#ff3355' : (A.av || 0) > .05 ? '#fff' : ''; av.style.filter = A.block > .05 ? 'drop-shadow(0 0 8px #ff3355)' : (A.av || 0) > .05 ? 'drop-shadow(0 0 8px #ffe14a)' : '';
      }
      const kent = this.svg.querySelector('.kent'); if (kent.style.display !== 'none') kent.style.filter = (A.kent || 0) > .05 ? 'drop-shadow(0 0 8px #ff4fd8)' : '';
      const pac = this.svg.querySelector('.pacer circle'); if (pac) pac.setAttribute('fill', (A.pacer || 0) > .05 ? '#fff' : '#bbb');
      // reentry/odak noktaları
      const d = s.dots || [];
      this.dots.innerHTML = d.map(([x, y, c, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r || 7}" fill="${c || '#fff'}" filter="url(#${this.P}-glow)"/>`).join('');
      // fibrilasyon titreşimi
      const f = s.flick;
      if (f && (f.atria || f.vent)) {
        let h = '';
        const n = 14, rnd = Math.random;
        if (f.atria) for (let i = 0; i < n; i++) { const left = rnd() < .5; const cx = left ? 170 + (rnd() - .5) * 130 : 455 + (rnd() - .5) * 120; const cy = left ? 270 + (rnd() - .5) * 150 : 252 + (rnd() - .5) * 90; h += `<circle cx="${cx}" cy="${cy}" r="${4 + rnd() * 10}" fill="#ffe14a" opacity="${(.25 + rnd() * .6).toFixed(2)}"/>`; }
        if (f.vent) for (let i = 0; i < n + 6; i++) { const left = rnd() < .4; const cx = left ? 230 + (rnd() - .5) * 150 : 440 + (rnd() - .5) * 130; const cy = left ? 470 + (rnd() - .5) * 140 : 470 + (rnd() - .5) * 220; h += `<circle cx="${cx}" cy="${cy}" r="${5 + rnd() * 12}" fill="#ffe14a" opacity="${(.2 + rnd() * .6).toFixed(2)}"/>`; }
        this.flickG.innerHTML = h;
      } else if (this.flickG.innerHTML) this.flickG.innerHTML = '';
    }
    shock() { const f = this.host.querySelector('.flash') || this.host.parentElement.querySelector('.flash'); if (f) { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); } }
  }
  KA.Heart = Heart; KA.HC = C;
})();
