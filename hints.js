// 1問ずつのヒント。問題の絵（幅1000・高さ709）の上に描く。配列の1つが1段階で、前の段階は残る。
// 考え方：絵や記号が何かが分かる → 例で決まりに気づく → 答えの段に使う。答えそのものは出さない。
// 動きは初めて開いたときに1回だけ。t は出るまでの秒数
(() => {
  const RED = '#E0284A';
  const at = (t, cls = 'pop', more = '') => `class="${cls}" style="--t:${t}s;${more}"`;
  // 文字。o.from があると、そこから飛んでくる
  const T = (s, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 44}" fill="${o.color || RED}" ${
    o.from ? at(o.t || 0, 'fly', `--x:${o.from[0] - x}px;--y:${o.from[1] - y}px`) : at(o.t || 0, 'pop ' + (o.cls || ''))}>${s}</text>`;
  // 元の番号を隠してから文字を入れる
  const dot = (s, x, y, r, o = {}) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${at(o.t || 0, 'fade')}/>` + T(s, x, y, o);
  const tile = (s, x, y, o = {}) => `<rect x="${x - 25}" y="${y - 25}" width="50" height="50" rx="8" fill="${o.bg}" ${at(o.t || 0, 'fade')}/>` + T(s, x, y, o);
  const ring = (x, y, r, t = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${RED}" stroke-width="5" ${at(t)}/>`;
  const box = (x, y, w, h, t = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="${RED}" stroke-width="5" ${more} ${at(t)}/>`;
  const line = (d, t = 0, more = '') => `<path d="${d}" fill="none" stroke="${RED}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ${more} ${at(t, 'fade')}/>`;
  const art = (x, y, inner, t = 0, cls = 'pop', more = '') => `<g transform="translate(${x} ${y})"><g ${at(t, cls, more)}>${inner}</g></g>`;
  const badge = (n, x, y, t) => `<g ${at(t)}><circle cx="${x}" cy="${y}" r="17" fill="${RED}"/><text x="${x}" y="${y}" font-size="25" fill="#fff">${n}</text></g>`;

  const HEART = '<path d="M0 46C-62 4-50-44-22-44-8-44 0-32 0-24 0-32 8-44 22-44 50-44 62 4 0 46Z" fill="#EE629E" stroke="#43302f" stroke-width="5" stroke-linejoin="round"/>';
  const FAN = '<path d="M0 34L-46-8A62 62 0 0 1 46-8Z" fill="#fff" stroke="#E0284A" stroke-width="4" stroke-linejoin="round"/><path d="M-19 16A26 26 0 0 1 19 16M0 34L-25-22M0 34V-28M0 34L25-22" fill="none" stroke="#E0284A" stroke-width="3" stroke-linecap="round"/>';
  const INK = '#43302f';

  // りさの丸の上に並べる文字。丸より広く並べて、細い線で丸とつなぐ
  const risa = (side, i) => side ? [530 + i * 38, 578 + i * 28.3] : [147 + i * 38, 181 + i * 28.3];
  const stem = (side, i, t) => { const [x, d] = risa(side, i); return line(`M${x} 176L${d} 205`, t, 'opacity=".45"'); };
  const slot = (side, i, t) => stem(side, i, t) + `<rect x="${risa(side, i)[0] - 16}" y="134" width="32" height="38" rx="6" fill="#fff" stroke="${RED}" stroke-width="3" stroke-dasharray="5 4" ${at(t, 'fade')}/>`;
  const word = (side, s, start, t, o = {}) => [...s].map((c, k) => (o.bare ? '' : stem(side, start + k, t)) + T(c, risa(side, start + k)[0], 153, { size: 36, t: t + k * .1, ...o })).join('');

  window.HINTS = {
    rei: [
      T('r', 596, 179, { size: 58, from: [601, 356] }) + T('e', 692, 179, { size: 58, from: [697, 356], t: .2 })
        + `<g class="flip">${T('!', 778, 183, { size: 52, from: [787, 356], t: .4 })}</g>`,
      ring(810, 158, 17) + T('れい', 298, 179, { size: 48, t: .8 }),
      [['p', 211, 304], ['a', 308, 202], ['r', 404, 601], ['a', 499, 509], ['p', 596, 406], ['e', 692, 697]]
        .map(([c, x, from], i) => T(c, c === 'p' && x > 500 ? x - 8 : x, 598, { size: 54, from: [from, 360], t: i * .15 })).join('') + ring(618, 580, 17, 1.4),
    ],
    yume: [
      T('い', 253, 306) + T('え', 337, 306, { t: .3 }) + tile('す', 400, 306, { bg: '#d6f3e9', t: .3 })
        + T('よ', 520, 306, { t: .6 }) + T('こ', 582, 306, { t: .6 }) + T('あ', 713, 306, { t: .9 }) + T('り', 774, 306, { t: .9 }),
      box(221, 270, 213, 72) + box(485, 270, 132, 72, .3) + box(677, 270, 134, 72, .6)
        + T('反対', 392, 388, { size: 40, t: 1 }) + T('反対', 618, 388, { size: 40, t: 1 }) + T('反対', 812, 388, { size: 40, t: 1 }),
      tile('の', 293, 460, { bg: '#d6f3e9' }) + tile('ー', 356, 460, { bg: '#d6f3e9', t: .2 })
        + tile('す', 108, 612, { bg: '#d6f3e9', from: [400, 306], t: .9 }) + tile('の', 175, 612, { bg: '#d6f3e9', from: [293, 460], t: 1.1 }) + tile('ー', 243, 612, { bg: '#d6f3e9', from: [356, 460], t: 1.3 }),
    ],
    mei: [
      T('ブーケ', 113, 288, { size: 46 }),
      T('北', 360, 144, { size: 50 }) + T('7', 360, 300, { size: 56, t: .4 }),
      `<g ${at(0)}><rect x="752" y="190" width="36" height="36" rx="8" fill="#E7DBFD" stroke="#9A70D6" stroke-width="4"/></g>` + T('日本語', 853, 208, { size: 36 })
        + `<g ${at(.4)}><rect x="752" y="246" width="36" height="36" rx="8" fill="#FFECB0" stroke="#E5B030" stroke-width="4"/></g>` + T('カタカナ語', 885, 264, { size: 34, t: .4 })
        + T('ー', 594, 218, { size: 54, t: .9 }) + T('す', 686, 218, { size: 54, t: 1.1 }),
      box(552, 336, 85, 85) + T('ぶ', 594, 378, { size: 54, t: .1 }) + box(552, 176, 85, 85, .6) + box(182, 497, 86, 85, 1.2) + T('け', 225, 540, { size: 54, t: 1.3 }),
    ],
    rea: [
      dot('お', 677, 172, 18, { size: 34 }) + dot('う', 721, 172, 18, { size: 34, t: .15 }) + dot('き', 643, 220, 18, { size: 34, t: .6 }),
      `<rect x="404" y="292" width="97" height="69" fill="#fff" ${at(0, 'fade')}/>` + art(453, 322, FAN, .2)
        + ['お', 'う', 'き'].map((c, i) => dot(c, 654.5 + i * 46.8, 414, 19, { size: 36, t: .8 + i * .15 }) + dot(c, 373 + i * 47, 515, 19, { size: 36, t: 1.3 + i * .15 })).join(''),
      `<g ${at(0)}><rect x="578" y="440" width="130" height="52" rx="26" fill="#fff" stroke="${RED}" stroke-width="4"/><text x="643" y="466" font-size="42" fill="${RED}">扇子</text></g>`,
    ],
    suzu: [
      ['あ', 'お', 'い', 'す', 'ず'].map((c, i) => T(c, 66 + i * 48.3, 548, { size: 46, t: i * .12 })).join(''),
      [['あ', 66, 66], ['い', 163, 163], ['す', 211, 211], ['す', 259, 211]].map(([c, x], i) => dot(c, x, 497, 18, { size: 34, t: i * .1 })).join('')
        + dot('い', 832, 342, 28, { from: [163, 497], t: .7 }) + dot('す', 905, 342, 28, { from: [211, 497], t: 1 })
        + dot('あ', 758, 466, 28, { from: [66, 497], t: 1.3 }) + dot('す', 832, 466, 28, { from: [211, 497], t: 1.6 }),
      T('大豆', 832, 262, { size: 58 }) + T('小豆', 832, 538, { size: 46, t: .5 }),
    ],
    ami: [
      art(117, 322, HEART, 0, 'spin', '--r:-90deg') + art(868, 322, `<g transform="rotate(180)">${HEART}</g>`, .5, 'spin', '--r:-90deg'),
      T('ハート', 117, 406, { size: 46 })
        + art(868, 322, '<path d="M0-44C-6-62-34-66-42-52-30-40-12-38 0-44ZM0-44C6-62 34-66 42-52 30-40 12-38 0-44Z" fill="#6DBE6B" stroke="#43302f" stroke-width="4" stroke-linejoin="round"/>', .5)
        + T('ピーチ', 868, 406, { size: 46, t: .5 }),
      art(497, 318, '<path d="M0-52L12-18 46-30 24 0 52 20 16 20 8 52-8 22-42 38-24 6-54-10-18-16Z" fill="#FFD84A" stroke="#43302f" stroke-width="5" stroke-linejoin="round"/>') + T('バチバチ', 497, 236, { size: 44, t: .3 }),
    ],
    amu: [
      `<g ${at(0)}><text x="797" y="326" font-size="42" fill="${INK}">ゆ<tspan class="cnt2">にこ</tspan>ーん</text></g><g ${at(.4)}><text x="792" y="502" font-size="42" fill="${INK}">と<tspan class="cnt3">ろっこ</tspan></text></g>`,
      T('1', 211, 290, { size: 42 }) + T('2', 290, 290, { size: 42, t: .4 }) + T('→ 2こ', 392, 290, { size: 44, t: 1 }),
      [153, 222, 293, 363, 433, 504].map((x, i) => T(i + 1, x, 483, { size: 42, t: i * .25 })).join('') + T('→ 6こ', 600, 483, { size: 44, t: 1.8 }),
    ],
    natsu: [
      art(674, 280, '<path d="M-20 14C-34 12-30-4-18-4-20-18 0-28 4-34 10-26 20-16 16-4 30-4 32 12 20 14Z" fill="#fff" stroke="#43302f" stroke-width="4" stroke-linejoin="round"/><path d="M-12 4C-4 8 8 6 12-2" fill="none" stroke="#b9b3b3" stroke-width="3" stroke-linecap="round"/>')
        + art(674, 442, '<g stroke="#43302f" stroke-width="3" stroke-linejoin="round"><path d="M-16-12C-6-24 10-18 12-6 20 2 8 12-2 8-16 12-26 0-16-12Z" fill="#FF6B5E"/><path d="M4 8C14 0 28 8 22 20 14 30-2 22 4 8Z" fill="#FFD23F"/><path d="M-22 14C-12 8-2 16-8 26-18 32-30 24-22 14Z" fill="#4FC3F7"/></g>', .5)
        + art(674, 606, '<g transform="rotate(-24)"><rect x="-32" y="-12" width="64" height="24" rx="12" fill="#F2B98A" stroke="#43302f" stroke-width="4"/><rect x="-11" y="-10" width="22" height="20" fill="#FFE3C8"/><path d="M-4-4h.1M4-4h.1M-4 4h.1M4 4h.1" stroke="#43302f" stroke-width="3.5" stroke-linecap="round"/></g>', 1),
      [['な', 191], ['ま', 258], ['り', 389], ['ー', 454], ['む', 519]].map(([c, x], i) => T(c, x, 271, { t: i * .12 })).join('') + T('え', 389, 432, { t: .9 }) + T('ぐ', 519, 432, { t: 1.05 }),
      [[258, 271], [389, 432], [519, 271], [519, 183]].map(([x, y], i) => ring(x, y, 34, i * .5) + badge(i + 1, x + 30, y - 26, i * .5)).join(''),
    ],
    risa: [
      word(0, 'リリ', 0, 0) + word(0, 'イベ', 4, .3) + [2, 3, 6, 7].map(i => slot(0, i, .8)).join(''),
      word(0, 'ース', 2, 0, { bare: 1 }) + word(0, 'ント', 6, .3, { bare: 1 })
        + [['ス', 3], ['ト', 7], ['ー', 2], ['ン', 6]].map(([c, i], k) => T(c, 211 + k * 47.5, 606, { size: 46, from: [risa(0, i)[0], 153], t: 1 + k * .25 })).join(''),
      [2, 5, 6, 7, 8, 9, 10].map((i, k) => slot(1, i, .8 + k * .1)).join('') + line('M894 543H952V153H934M944 143L932 153L944 163', .3) + box(550, 510, 342, 68),
      T('ー', risa(1, 2)[0], 153, { size: 36 }) + T('デ', risa(1, 5)[0], 153, { size: 36, t: .4 }) + T('ィ', risa(1, 6)[0], 153, { size: 36, t: .6 }),
    ],
    // 最終問題は、解いた答えを並べる（app.js の board）
    final: ['', ''],
  };
})();
