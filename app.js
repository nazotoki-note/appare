(() => {
  'use strict';
  const Q = window.NAZO;
  const KEY = 'nazo9-v1';
  const $ = id => document.getElementById(id);
  const un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
  for (const q of Q) Object.assign(q, { secret: JSON.parse(un64(q.s)), last: q.id === 'final' });

  // 進み具合。done: 正解した / seen: 答えを見た / hints: 開いたヒントの数
  const blank = () => ({ done: {}, seen: {}, hints: {} });
  let st = blank();
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* 保存できない環境でも遊べる */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 同上 */ } };
  const opened = q => !!(st.done[q.id] || st.seen[q.id]);

  // 全角・半角、カタカナ・ひらがな、空白や記号の違いをそろえる
  const norm = s => s.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[-‐-―−─~〜]/g, 'ー')
    .replace(/[\s、。，．・,.!?「」『』'"]/g, '');

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const rich = (tag, text) => {
    const e = el(tag);
    // 「えす」のような短い言葉は、途中で改行しない
    const parts = t => t.split(/(「[^」]{1,7}」)/).map(w => w[0] === '「' ? el('span', 'word', w) : w);
    text.split('**').forEach((t, i) => {
      if (!t) return;
      if (i % 2) { const b = el('b'); b.append(...parts(t)); e.append(b); } else e.append(...parts(t));
    });
    return e;
  };
  const button = (cls, text, fn) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  // 取り消せない操作は、同じボタンを2回押してもらう
  const twice = (b, ask, fn) => {
    const text = b.textContent;
    b.onclick = () => {
      if (b.textContent === ask) { b.textContent = text; fn(); } else b.textContent = ask;
    };
    b.onblur = () => { b.textContent = text; };
  };

  // 何か進んでいるときだけ「最初からやり直す」を出す
  function progress() {
    $('reset').hidden = !Object.values(st).some(o => Object.keys(o).length);
  }

  // 問題（mondai）と解説（kaisetsu）の画像。画面の幅に合う大きさを読み込む
  function picture(dir, q, alt) {
    const img = el('img'), path = `images/${dir}/${q.id}`;
    img.width = 2000; img.height = 1418;
    img.decoding = 'async';
    img.sizes = '(max-width: 700px) 100vw, 940px';
    img.srcset = `${path}_s.webp 1200w, ${path}.webp 2000w`;
    img.src = `${path}.webp`;
    img.alt = alt;
    return img;
  }

  function build(q) {
    const box = el('section'), card = el('div', 'card'), sheet = el('div', 'sheet');
    box.id = q.id;
    box.style.setProperty('--q', q.color);
    box.style.setProperty('--d', q.deep);
    const ans = picture('kaisetsu', q, '');
    ans.className = 'kaisetsu';
    sheet.append(picture('mondai', q, (q.last ? q.name : q.name + 'の問題') + 'の画像'), ans);
    // ヒントは、解説の絵の一部だけを問題の絵に重ねる。q.h の1つが1段階
    ans.addEventListener('load', () => {
      sheet.querySelectorAll('.step').forEach(s => s.remove());
      q.h.forEach((rects, i) => sheet.insertAdjacentHTML('beforeend', `<svg class="step" viewBox="0 0 1000 709" aria-hidden="true"><clipPath id="${q.id}-${i}">${
        rects.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</clipPath><image href="${ans.currentSrc}" width="1000" height="709" clip-path="url(#${q.id}-${i})"/></svg>`));
      steps(q);
    });
    card.append(sheet, el('div', 'panel'));
    box.append(card);
    $('quiz').append(box);
    q.box = box;
    draw(q);
  }

  // q.view は今見ているもの。0 が問題、1〜 がヒント、END が解説
  const END = -1;
  const steps = q => q.box.querySelectorAll('.step').forEach((s, i) => s.classList.toggle('on', i < q.view));

  // 最終問題のヒント。解いた問題の答えを、同じ人のアイコンの下に縦に並べる。
  // ヒント2では「あんさーは」の5文字だけを赤くし、最後の4文字は自分で見つけてもらう
  const ORDER = ['risa', 'natsu', 'amu', 'rei', 'ami', 'rea', 'suzu', 'yume', 'mei'];
  function board(q) {
    const sheet = q.box.querySelector('.sheet');
    sheet.querySelector('.board')?.remove();
    sheet.insertAdjacentHTML('beforeend', '<svg class="board" viewBox="0 0 1000 709" aria-hidden="true">' + ORDER.map((id, i) => {
      const o = Q.find(p => p.id === id);
      return !opened(o) ? '' : [...o.secret.cells].map((c, k) => {
        // 5文字以上は、縦書きのように右から2列に分ける
        const two = o.secret.cells.length > 4, x = 100 + i * 100 + (two ? (k < 3 ? 21 : -21) : 0), y = 521 + (two ? k % 3 : k) * 46;
        return `<text x="${x}" y="${y}"${i < 5 ? ` class="${k === o.mark ? 'hit' : 'dim'}"` : ''}${c === 'ー' ? ` transform="rotate(90 ${x} ${y})"` : ''}>${c}</text>`;
      }).join('');
    }).join('') + '</svg>');
  }

  function solved(q) {
    q.view = END;
    save();
    draw(q);
    progress();
    draw(Q.find(o => o.last));
    paint();
    // 下を読んでいたときは、絵が見える所まで戻す（縦にだけ動かす）
    q.box.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // 解答欄とボタンはいつも同じ場所に置き、その下に解説を出す。ヒントは絵の中に入る
  function draw(q) {
    const sheet = q.box.querySelector('.sheet'), panel = q.box.querySelector('.panel');
    q.view ??= opened(q) ? END : st.hints[q.id] || 0;

    const form = el('form'), input = el('input');
    input.type = 'text';
    input.value = q.box.querySelector('input')?.value || '';
    input.placeholder = `${q.n}文字の答え`;
    input.setAttribute('aria-label', q.name + 'の答え');
    input.autocomplete = 'off'; input.autocapitalize = 'off'; input.spellcheck = false; input.enterKeyHint = 'done';
    form.append(input, el('button', 'btn', '答える'));

    const msg = el('p', 'msg'), exp = el('div', 'notes');
    msg.setAttribute('role', 'status');
    exp.append(...q.secret.exp.map(t => rich('p', t)));

    // 問題・ヒント1〜・解説を並べる。ヒントは順番に開き、開いたものにはいつでも戻れる
    const tabs = el('div', 'tabs');
    const tab = (text, view) => {
      const b = button('tab', text, () => {
        if (view === END) { if (q.view !== END) { st.seen[q.id] = 1; solved(q); } return; }
        q.view = view;
        if (view > (st.hints[q.id] || 0)) { st.hints[q.id] = view; save(); $('reset').hidden = false; }
        look();
      });
      b.view = view;
      tabs.append(b);
    };
    tab('問題', 0);
    q.h.forEach((_, i) => tab('ヒント' + (i + 1), i + 1));
    tab('解説', END);

    if (q.last) board(q);
    const look = () => {
      const end = q.view === END;
      if (q.last) {
        const b = sheet.querySelector('.board');
        b.classList.toggle('on', q.view > 0);
        b.classList.toggle('red', q.view > 1);
      }
      sheet.classList.toggle('open', end);
      steps(q);
      msg.className = end ? 'msg ok' : 'msg';
      msg.textContent = end ? (st.done[q.id] ? '正解！ ' : '') + `答えは「${q.secret.cells}」` : '';
      msg.hidden = exp.hidden = !end;
      if (q.last && q.view > 0 && !Q.every(o => o.last || opened(o))) {
        msg.textContent = '解いた問題の答えだけ並びます。';
        msg.hidden = false;
      }
      for (const b of tabs.children) {
        b.setAttribute('aria-pressed', b.view === q.view);
        b.disabled = b.view > (st.hints[q.id] || 0) + 1;
      }
    };

    form.onsubmit = e => {
      e.preventDefault();
      const v = norm(input.value);
      if (!v) { input.focus(); return; }
      if (q.secret.ok.map(norm).includes(v)) { st.done[q.id] = 1; input.blur(); solved(q); return; }
      const near = Object.entries(q.secret.near).find(([k]) => norm(k) === v);
      if (q.view === END) { q.view = st.hints[q.id] || 0; look(); }
      msg.textContent = near ? near[1] : 'ちがうようです。もう一度考えてみましょう。';
      msg.hidden = false;
      form.classList.remove('ng');
      void form.offsetWidth;
      if (!near) form.classList.add('ng');
      input.select();
    };

    panel.replaceChildren(form, tabs, msg, exp);
    look();

  }

  // 今見ている問題の色を、背景にする。最終問題は、解くとくもりが晴れる
  const bg = document.querySelectorAll('.bg i');
  let here = null, color = '', side = 0;
  function paint() {
    const q = here, c = !q ? '#ffffff' : !q.last ? q.color : opened(q) ? '#5cbdf2' : '#c5cfd8';
    $('prev').disabled = !q;
    $('next').disabled = !!q && q.last;
    for (const a of $('bar').children) a.toggleAttribute('aria-current', a.hash === '#' + (q ? q.id : 'top'));
    if (c === color) return;
    color = c;
    side = 1 - side;
    document.documentElement.style.background = c;
    bg[side].style.background = c;
    bg[side].classList.add('on');
    bg[1 - side].classList.remove('on');
    document.querySelector('meta[name=theme-color]').content = c;
  }
  const watch = new IntersectionObserver(list => {
    const hit = list.filter(e => e.isIntersecting).pop();
    if (!hit) return;
    here = Q.find(q => q.box === hit.target) || null;
    paint();
  }, { root: $('quiz'), rootMargin: '0px -50% 0px -50%' });

  // トップの枠。1周を9等分して、上の中央のれいから右回りに、顔の並びと同じ順
  const RIM = Q.filter(q => !q.last).map(q => q.color);
  new ResizeObserver(() => {
    const w = $('top').clientWidth, h = $('top').clientHeight, t = w > 480 ? 12 : 9, m = t / 2;
    const d = `M${w / 2},${m}H${w - m}V${h - m}H${m}V${m}Z`, part = (2 * (w - t) + 2 * (h - t)) / 9;
    $('frame').innerHTML = RIM.map((c, i) =>
      `<path d="${d}" stroke="${c}" stroke-width="${t}" stroke-dasharray="${part} ${part * 8}" stroke-dashoffset="${part * (0.5 - i)}"/>`).join('');
  }).observe($('top'));

  // 前・次。PCでは左右のキーでも動く
  const turn = d => $('quiz').scrollBy({ left: d * $('quiz').clientWidth, behavior: 'smooth' });
  $('prev').onclick = () => turn(-1);
  $('next').onclick = () => turn(1);
  addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d && !e.repeat && !e.target.matches('input')) { e.preventDefault(); turn(d); }
  });

  // 上に並べる11個。左から、はじめに・9人・最終問題
  const spot = (id, name, inner, c = '#43302f') => `<a href="#${id}" style="--q:${c}" aria-label="${name}">${inner}</a>`;
  $('bar').innerHTML = spot('top', 'はじめに', '<i class="fin"><svg viewBox="0 0 24 24"><path d="M4 11.5L12 5l8 6.5M6.5 10.5V19h11v-8.5"/></svg></i>')
    + Q.map(q => spot(q.id, q.name, q.last ? '<i class="fin">最終</i>' : `<img src="images/icon/${q.id}.webp" alt="" width="320" height="320">`, q.color)).join('');

  twice($('reset'), 'もう一度押すと消えます', () => {
    st = blank();
    save();
    for (const q of Q) { q.view = undefined; const i = q.box.querySelector('input'); if (i) i.value = ''; draw(q); }
    progress();
    $('quiz').scrollTo(0, 0);
  });

  Q.forEach(build);
  progress();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  paint();
  [$('top'), ...Q.map(q => q.box)].forEach(e => watch.observe(e));
})();
