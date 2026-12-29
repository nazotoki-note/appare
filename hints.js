// 1問ずつのヒント。問題の絵（幅1000・高さ709）の上に描く。配列の1つが1段階で、前の段階は残る（only を付けた段階だけは、次へ進むと消える）。
// 考え方：絵や記号が何かが分かる → 例で決まりに気づく → 答えの段に使う。答えそのものは出さない。
// 文字を入れると番号が隠れるので、答えの段の同じ番号にも同じ文字を入れる。
// 動きはヒントのボタンを押すたびに流れる。t は出るまでの秒数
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

  const HEART = '<path d="M0 46C-62 4-50-44-22-44-8-44 0-32 0-24 0-32 8-44 22-44 50-44 62 4 0 46Z" fill="#EE629E" stroke="#43302f" stroke-width="5" stroke-linejoin="round"/>';
  const INK = '#43302f';
  const PINK = '#EE629E', GRAY = '#8C8C96';
  const cross = (x, y, t = 0, r = 17) => `<path d="M${x - r} ${y - r}l${2 * r} ${2 * r}m0-${2 * r}l-${2 * r} ${2 * r}" fill="none" stroke="${RED}" stroke-width="9" stroke-linecap="round" ${at(t)}/>`;
  const bad = (x, y, t) => `<rect x="${x - 43}" y="${y - 43}" width="86" height="86" rx="16" fill="${RED}" fill-opacity=".12" stroke="${RED}" stroke-width="5" ${at(t, 'fade')}/>`;
  const cutline = (x, a, b, t) => `<path d="M${x} ${a}V${b}" fill="none" stroke="${RED}" stroke-width="5" stroke-linecap="round" ${at(t, 'grow')}/>`;
  // 絵の丸にぴったり重ねる丸。x・y・r は絵から測った値。NUDGE は、字の形のかたよりを直して真ん中に見せる分（字の大きさに対する割合）
  const NUDGE = { 'ハ': [0, -.05], 'ト': [-.065, -.055], 'チ': [0, -.03] };
  const chip = (s, x, y, c, t = 0, r = 27) => {
    const f = Math.round(r * 1.44), [a, b] = NUDGE[s];
    return `<g ${at(t)}><circle cx="${x}" cy="${y}" r="${r + .4}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r - 4}" fill="#fff"/><text x="${x + a * f}" y="${y + b * f}" font-size="${f}" fill="${RED}">${s}</text></g>`;
  };

  // りさの丸の上に並べる文字。丸より広く並べて、細い線で丸とつなぐ
  const risa = (side, i) => side ? [530 + i * 38, 578 + i * 28.3] : [147 + i * 38, 181 + i * 28.3];
  const stem = (side, i, t) => { const [x, d] = risa(side, i); return line(`M${x} 176L${d} 205`, t, 'opacity=".45"'); };
  const slot = (side, i, t) => stem(side, i, t) + `<rect x="${risa(side, i)[0] - 17.5}" y="131" width="35" height="43" rx="6" fill="#ffe1e6" ${at(t, 'fade')}/>`;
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
        + T('よ', 520, 306, { t: .6 }) + T('こ', 582, 306, { t: .6 }) + T('あ', 713, 306, { t: .9 }) + T('り', 774, 306, { t: .9 })
        // 同じ①なので、下の段にも「す」を入れる
        + tile('す', 108, 612, { bg: '#d6f3e9', from: [400, 306], t: 1.4 }),
      ['の', 'ー'].map((c, i) => tile(c, 175.5 + i * 67.5, 612, { bg: '#d6f3e9', t: i * .2 })).join('')
        + tile('の', 293, 460, { bg: '#d6f3e9', from: [175, 612], t: .7 }) + tile('ー', 356, 460, { bg: '#d6f3e9', from: [243, 612], t: .9 }),
    ],
    mei: [
      // 名前を当てはめても、「し」と最後のマスが合わない。ヒント2からは消える（only）
      '<g class="only">' + bad(315, 540, 1) + bad(777, 540, 1.3)
        + [['あ', 594, 218], ['む', 686, 218], ['れ', 594, 378], ['あ', 686, 378], ['ふ', 225, 540], ['み', 406, 540], ['や', 498, 540]]
          .map(([c, x, y], i) => T(c, x, y, { size: 52, color: '#8b8399', t: i * .12 })).join('')
        + cross(315, 463, 1) + cross(777, 540, 1.3) + T('名前は入らない', 330, 636, { size: 48, t: 1.7 }) + '</g>',
      // ブーケの上に読みを出し、その1文字ずつがマスへ飛ぶ
      ['ぶ', 'ー', 'け'].map((c, i) => T(c, 71 + i * 42, 292, { size: 42, t: i * .12 })).join('')
        + box(552, 336, 85, 85, .7) + T('ぶ', 594, 378, { size: 54, from: [71, 292], t: .8 }) + box(552, 176, 85, 85, 1.2) + T('ー', 594, 218, { size: 54, from: [113, 292], t: 1.3 })
        + box(182, 497, 86, 85, 1.7) + T('け', 225, 540, { size: 54, from: [155, 292], t: 1.8 }),
      // 先に仕切りの線、そのあとで「す」「ょ」
      [[456, 158, 278], [456, 318, 438], [547, 480, 600]].map(([x, a, b], i) => cutline(x, a, b, .1 + i * .3)).join('')
        + box(644, 176, 85, 85, 1.2) + T('す', 686, 218, { size: 54, t: 1.3 }) + box(364, 497, 85, 85, 1.8) + T('ょ', 406, 540, { size: 54, t: 1.9 }),
    ],
    rea: [
      // 扇は、解説画像にある本物のロゴの形をそのまま使う
      `<rect x="400" y="288" width="105" height="82" fill="#fff" ${at(0, 'fade')}/><g ${at(.2)}><svg x="400" y="288" width="105" height="82" viewBox="400 288 105 82"><image href="images/kaisetsu/rea_s.webp" width="1000" height="709"/></svg></g>` + box(400, 290, 105, 78, .6),
      ['お', 'う', 'き'].map((c, i) => dot(c, 654.5 + i * 46.8, 414, 19, { size: 36, t: i * .15 })).join('')
        + dot('お', 677, 172, 18, { size: 34, t: .7 }) + dot('う', 721, 172, 18, { size: 34, t: .85 }) + dot('き', 643, 220, 18, { size: 34, t: 1 })
        + ['お', 'う', 'き'].map((c, i) => dot(c, 373 + i * 47, 515, 19, { size: 36, t: 1.3 + i * .15 })).join('') + dot('う', 551, 622, 20, { size: 36, t: 2 }),
    ],
    suzu: [
      [['あ', 66, 66], ['い', 163, 163], ['す', 211, 211], ['す', 259, 211]].map(([c, x], i) => dot(c, x, 497, 18, { size: 34, t: i * .1 })).join('')
        + dot('い', 832, 342, 28, { from: [163, 497], t: .7 }) + dot('す', 905, 342, 28, { from: [211, 497], t: 1 })
        + dot('あ', 758, 466, 28, { from: [66, 497], t: 1.3 }) + dot('す', 832, 466, 28, { from: [211, 497], t: 1.6 })
        + dot('い', 582, 627, 28, { t: 2.2 }) + dot('す', 652, 627, 28, { t: 2.4 }),
      // 大きい豆と小さい豆を、文字ぴったりの枠で囲んで大きさを見比べさせる
      box(384, 105, 232, 217) + box(481, 443, 38, 36, .7),
    ],
    ami: [
      art(117, 322, HEART, 0, 'spin', '--r:90deg') + chip('ハ', 117.5, 198.7, PINK, .9, 26) + chip('ト', 216.5, 198.7, PINK, 1.1, 26) + chip('ハ', 198.5, 538, PINK, 1.6) + chip('ハ', 319.5, 538, PINK, 1.8)
        + chip('ハ', 465.8, 633.2, PINK, 2.2, 32) + chip('ト', 579.8, 633.2, PINK, 2.4, 32) + chip('ト', 774.8, 633.2, PINK, 2.6, 32),
      chip('チ', 259.5, 538, GRAY) + chip('チ', 381.5, 538, GRAY, .25) + chip('チ', 854.8, 196.8, GRAY, .8, 26),
    ],
    amu: [
      `<g ${at(0)}><text x="797" y="326" font-size="42" fill="${INK}">ゆにこーん</text></g><g ${at(.4)}><text x="792" y="502" font-size="42" fill="${INK}">とろっこ</text></g>`,
      [211, 290].map((x, i) => T(i + 1, x, 290, { size: 42, t: i * .25 })).join('') + [153, 222, 293, 363, 433, 504].map((x, i) => T(i + 1, x, 483, { size: 42, t: .8 + i * .25 })).join(''),
    ],
    natsu: [
      T('ま', 258, 271) + T('え', 389, 432, { t: .4 }) + T('む', 519, 271, { t: .8 }) + ring(519, 183, 34, 1.2),
      box(768, 208, 86, 442) + T('MV', 811, 150, { size: 50, t: .4 }),
    ],
    risa: [
      word(0, 'リリ', 0, 0) + word(0, 'イベ', 4, .3) + [2, 3, 6, 7].map(i => slot(0, i, .8)).join(''),
      word(0, 'ース', 2, 0, { bare: 1 }) + word(0, 'ント', 6, .3, { bare: 1 })
        + [['ス', 3], ['ト', 7], ['ー', 2], ['ン', 6]].map(([c, i], k) => T(c, 211 + k * 47.5, 606, { size: 46, from: [risa(0, i)[0], 153], t: 1 + k * .25 })).join(''),
      // 下の「ディナーショー」の文字が、上の白い丸の所へ戻る
      [['ー', 2, 720], ['デ', 5, 585], ['ィ', 6, 625], ['シ', 7, 770], ['ョ', 8, 815], ['ナ', 9, 670], ['ー', 10, 858]]
        .map(([c, i, x], k) => slot(1, i, k * .08) + T(c, risa(1, i)[0], 153, { size: 36, from: [x, 543], t: .7 + k * .2 })).join(''),
    ],
    // 最終問題は、解いた答えを並べる（app.js の board）
    final: ['', ''],
  };
})();
