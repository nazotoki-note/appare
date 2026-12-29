(() => {
  'use strict';
  const Q = window.NAZO;
  const KEY = 'nazo9-v1';
  const $ = id => document.getElementById(id);
  const un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
  for (const q of Q) Object.assign(q, { secret: JSON.parse(un64(q.s)), h: window.HINTS[q.id], last: q.id === 'final' });

  // 進み具合。done: 正解した / seen: 答えを見た / hints: 開いたヒントの数
  const blank = () => ({ done: {}, seen: {}, hints: {} });
  let st = blank();
  try { const o = JSON.parse(localStorage.getItem(KEY)); for (const k in st) st[k] = o?.[k] || {}; } catch (e) { /* 保存できない環境でも遊べる */ }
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
  // 解説の文。1文ごとに行を変え、折り返しは言葉の区切りだけにする（「」や（）の中と、「です」の前では折り返さない）
  // ==気づき== **入る言葉** !!答え!! ~~灰色~~ @@紫@@ %%黄色%%（めいのマスの色）
  const KIND = { '==': 'key', '**': 'in', '!!': 'ans', '~~': 'gray', '@@': 'pu', '%%': 'ye' };
  const splits = (a, b) => !!a && a + b !== 'り出' && (a === '、' ? true : a === '」' ? b === '「' : /[ぁ-ん]/.test(a) && !/[ぁ-んー、。！（）」]/.test(b));
  const rich = (tag, text) => {
    const e = el(tag);
    for (const line of text.match(/[^。]+。?/g)) {
      const row = el('span', 'line');
      let word = el('span', 'word'), kind = null, prev = '', depth = 0, b = null;
      row.append(word);
      for (let i = 0; i < line.length; i++) {
        const mark = KIND[line.slice(i, i + 2)];
        if (mark) { kind = kind ? null : mark; b = null; i++; continue; }
        const c = line[i];
        if (!depth && splits(prev, c)) {
          word = el('span', 'word');
          b = null;
          row.append('\u200b', word);
        }
        if (/[「（]/.test(c)) depth++;
        if (/[」）]/.test(c)) depth--;
        if (kind && !b) word.append(b = el('b', kind));
        (b || word).append(c);
        prev = c;
      }
      row.normalize();
      e.append(row);
    }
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
    let timer = 0;
    const back = () => { clearTimeout(timer); b.textContent = text; b.classList.remove('ask'); };
    b.onclick = () => {
      if (b.textContent === ask) { back(); fn(); } else { b.textContent = ask; b.classList.add('ask'); timer = setTimeout(back, 4000); }
    };
    b.onblur = back; // iPhone ではボタンの blur が起きないので、4秒でも戻す
  };

  // 何か進んでいるときだけ「最初からやり直す」を出す
  function progress() {
    $('reset').hidden = !Object.values(st).some(o => Object.keys(o).length);
  }

  const first = Q.some(q => '#' + q.id === location.hash) ? location.hash.slice(1) : 'rei', later = [];
  // 問題（mondai）と解説（kaisetsu）の画像。画面の幅に合う大きさを読み込む
  function picture(dir, q, alt) {
    const img = el('img'), path = `images/${dir}/${q.id}`;
    img.width = 2000; img.height = 1418;
    img.decoding = 'async';
    img.sizes = '(max-width: 700px) 100vw, 1160px';
    // 今見る問題の絵を先に読み込み、出てから残りを読み込む（later）
    const load = () => { img.srcset = `${path}_s.webp 1200w, ${path}.webp 2000w`; img.src = `${path}.webp`; };
    // 読み込みに失敗したら、間を置いて2回まで読み直す
    let tries = 0;
    img.addEventListener('error', () => { if (tries++ < 2) setTimeout(() => { img.srcset = ''; img.src = `${path}_s.webp?r=${tries}`; }, 1500 * tries); });
    if (q.id !== first) later.push(load);
    else if (dir === 'kaisetsu') later.unshift(load);
    else { img.onload = img.onerror = () => later.splice(0).forEach(f => f()); load(); }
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
    sheet.insertAdjacentHTML('beforeend', `<svg class="hint" viewBox="0 0 1000 709" aria-hidden="true">${q.h.map(g => `<g class="step">${g}</g>`).join('')}</svg>`);
    card.append(sheet, el('div', 'panel'));
    box.append(card);
    $('quiz').append(box);
    q.box = box;
    draw(q);
  }

  // q.view は今見ているもの。0 が問題、1〜 がヒント、END が解説
  const END = -1;
  // 絵の上に描いたヒント（hints.js）。動きは、ヒントのボタンを押すたびに流す
  // 大きくなる・回る動きの中心を、絵の中の座標で入れる。CSS の fill-box 任せだと、スマホのブラウザで中心がずれることがある
  const pin = q => q.box.querySelectorAll('.step :is(.pop, .grow, .spin, .flip)').forEach(e => {
    const b = e.getBBox();
    e.style.transformOrigin = e.dataset.o || `${b.x + b.width / 2}px ${b.y + b.height / 2}px`;
  });
  const steps = q => (pin(q), q.box.querySelectorAll('.step').forEach((s, i) => {
    s.classList.remove('new');
    if (q.fresh && i === q.view - 1) { void s.getBoundingClientRect(); s.classList.add('new'); }
    s.classList.toggle('on', i < q.view && (i === q.view - 1 || !s.querySelector('.only')));
    s.parentNode.classList.toggle('s' + (i + 1), i < q.view);
  }));

  // 最終問題のヒント。解いた問題の答えを、同じ人のアイコンの下に縦に並べる。
  // ヒント2では「あんさーは」の5文字だけを赤くし、最後の4文字は自分で見つけてもらう
  const ORDER = ['risa', 'natsu', 'amu', 'rei', 'ami', 'rea', 'suzu', 'yume', 'mei'];
  function board(q) {
    const sheet = q.box.querySelector('.sheet');
    // all は解説用。9人全員の答えを出し、使う文字を全部赤くする
    const words = all => ORDER.map((id, i) => {
      const o = Q.find(p => p.id === id);
      return !all && !opened(o) ? '' : [...o.secret.cells].map((c, k) => {
        const x = 100 + i * 100, y = 510 + k * Math.min(39, 150 / (o.n - 1)); // 5文字と6文字は、枠に当たらないように詰める
        return `<text x="${x}" y="${y}"${o.n > 5 ? ' style="font-size:29px"' : ''}${all || i < 5 ? ` class="${k === o.mark ? 'hit' : 'dim'}"` : ''}${c === 'ー' ? ` transform="rotate(90 ${x} ${y})"` : ''}>${c}</text>`;
      }).join('');
    }).join('');
    // 作り直すとふわっと出なくなるので、2回目からは中身だけ入れ替える
    const svg = (cls, inner) => {
      const old = sheet.querySelector('.' + cls);
      if (old) old.innerHTML = inner;
      else sheet.insertAdjacentHTML('beforeend', `<svg class="${cls}" viewBox="0 0 1000 709" aria-hidden="true">${inner}</svg>`);
    };
    // 解説の絵の「答え」は、9人の答えと重なるので隠し、上の空いている所に移す。切り替わる途中でも見えないよう、いつも隠しておく（問題の絵では白い所）
    svg('cover', '<rect x="350" y="548" width="300" height="84" fill="#fff"/>');
    svg('board', words(false));
    svg('answers', '<rect x="365" y="162" width="270" height="56" rx="28" fill="#fff" stroke="#E0284A" stroke-width="5"/>'
      + '<text class="hit" x="427" y="190" style="font-size:30px">答え</text><text class="hit" x="545" y="190" style="font-size:30px">せいてん</text>' + words(true));
  }

  function solved(q) {
    q.view = END;
    save();
    draw(q);
    progress();
    draw(Q.find(o => o.last));
    paint();
    // 下を読んでいたときは、絵が見える所まで戻す（縦にだけ動かす）
    q.box.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  }

  // 絵のすぐ下にボタン、その下に解答欄を置く。解説のときは、解答欄の代わりに文を出す。ヒントは絵の中に入る
  function draw(q) {
    const sheet = q.box.querySelector('.sheet'), panel = q.box.querySelector('.panel');
    q.view ??= opened(q) ? END : Math.min(st.hints[q.id] || 0, q.h.length);

    const form = el('form'), input = el('input');
    input.type = 'text';
    input.value = q.box.querySelector('input')?.value || '';
    input.placeholder = `${q.n}文字の答え`;
    input.setAttribute('aria-label', q.name + 'の答え');
    input.autocomplete = 'off'; input.autocapitalize = 'off'; input.spellcheck = false; input.enterKeyHint = 'done';
    // 変換を決めるEnterでは送らない
    input.onkeydown = e => { if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault(); };
    form.append(input, el('button', 'btn', '答える'));

    const msg = el('p', 'msg'), exp = el('div', 'notes');
    msg.setAttribute('role', 'status');
    exp.append(...q.secret.exp.map(t => rich('p', t)));
    if (q.secret.motif.length) {
      const m = el('p', 'motif');
      m.append(el('b', '', 'モチーフ'), ...q.secret.motif.map(t => el('span', '', t)));
      exp.append(m);
    }
    if (q.last) exp.append(button('intro', 'エンディングを見る', ending));

    // 問題・ヒント1〜・解説を並べる。ヒントは順番に開き、開いたものにはいつでも戻れる
    const tabs = el('div', 'tabs');
    const tab = (text, view) => {
      const b = button('tab', text, () => {
        if (view === END) { if (q.view !== END) { st.seen[q.id] = 1; solved(q); } return; }
        q.view = view;
        q.fresh = view > 0;
        if (view > (st.hints[q.id] || 0)) { st.hints[q.id] = view; save(); $('reset').hidden = false; }
        look();
      });
      b.view = view;
      tabs.append(b);
    };
    tab('問題', 0);
    q.h.forEach((_, i) => tab('ヒント' + (i + 1), i + 1));
    tab('解説', END);
    // 押しまちがいで答えが見えないよう、まだ開いていない解説は2回押してもらう
    if (!opened(q)) twice(tabs.lastChild, '見る？', tabs.lastChild.onclick);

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
      form.hidden = end; // 解説では入力欄を消して、文を上に詰める
      for (const b of tabs.children) {
        b.setAttribute('aria-pressed', b.view === q.view);
        b.disabled = b.view > (st.hints[q.id] || 0) + 1;
      }
    };

    form.onsubmit = e => {
      e.preventDefault();
      const v = norm(input.value);
      if (!v) { input.focus(); return; }
      if (q.secret.ok.map(norm).includes(v)) { st.done[q.id] = 1; input.blur(); solved(q); if (q.last) ending(); return; }
      const near = Object.entries(q.secret.near).find(([k]) => norm(k) === v);
      if (q.view === END) { q.view = st.hints[q.id] || 0; look(); }
      msg.textContent = near ? near[1] : 'ちがうようです。';
      msg.hidden = false;
      form.classList.remove('ng');
      void form.offsetWidth;
      if (!near) form.classList.add('ng');
      input.select();
    };

    panel.replaceChildren(tabs, form, msg, exp);
    look();
    reach();
  }

  // 最終問題に正解したあと。くもり空に9人が順に出て「あんさーは／せいてん」がそろい、空が晴れる
  function ending() {
    const end = $('end');
    $('end').querySelector('.nine').innerHTML = ORDER.map((id, i) =>
      `<span style="--i:${i};--q:${Q.find(q => q.id === id).color}"${i === 5 ? ' class="turn"' : ''}><img src="images/icon/${id}.webp" alt="" width="320" height="320"><b>${'あんさーはせいてん'[i]}</b></span>`).join('');
    end.classList.remove('skip');
    end.hidden = false;
    end.scrollTop = 0;
    for (const e of [$('bar'), $('quiz'), $('nav')]) e.inert = true;
    end.focus({ preventScroll: true });
  }
  function closeEnd() {
    if ($('end').hidden) return;
    $('end').hidden = true;
    for (const e of [$('bar'), $('quiz'), $('nav')]) e.inert = false;
  }
  $('close').onclick = closeEnd;
  // 待たずに見たいときは、画面を押すと最後の形になる
  $('end').addEventListener('click', () => $('end').classList.add('skip'));

  const icons = () => $('bar').querySelectorAll('a');

  // 今見ている問題の色を、背景にする。最終問題は、解くとくもりが晴れる
  const bg = document.querySelectorAll('.bg i');
  // 見えていない問題の欄へ、キーボードの「次へ」やTabで飛ばないようにする
  function reach() {
    // 入力したまま指でめくったら、キーボードを閉じる
    const on = document.activeElement;
    if (on?.matches('input') && !here?.box.contains(on)) on.blur();
    $('top').querySelectorAll('a, button').forEach(e => { e.tabIndex = here ? -1 : 0; });
    for (const q of Q) q.box?.querySelectorAll('input, button').forEach(e => { e.tabIndex = q === here ? 0 : -1; });
  }
  let here = null, color = '', side = 0, after = 0, moving = 0, trip = 0;
  function paint() {
    reach();
    const q = here, c = !q ? '#f5ece1' : !q.last ? q.color : opened(q) ? '#5cbdf2' : '#c5cfd8';
    $('prev').disabled = !q;
    $('next').disabled = !!q && q.last;
    for (const a of icons()) a.hash === '#' + (q ? q.id : 'top') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    // 解いた問題と、解説を見た問題にチェックを付ける
    icons().forEach((a, i) => a.classList.toggle('ok', i > 0 && opened(Q[i - 1])));
    $('mark').style.background = q ? q.color : '#43302f';
    if (c === color) return;
    color = c;
    side = 1 - side;
    // 画面全体の描き直しになるので、動き終わってから
    clearTimeout(after);
    after = setTimeout(() => {
      document.documentElement.style.background = c;
      document.querySelector('meta[name=theme-color]').content = c;
    }, 1050);
    bg[side].style.background = c;
    bg[side].classList.add('on');
    bg[1 - side].classList.remove('on');
  }
  // 今の問題をURLに残す。押して移ったときだけ、ブラウザの「戻る」で戻れるようにする
  function url(push) {
    const hash = '#' + (here ? here.id : 'top');
    if (hash !== (location.hash || '#top')) history[push ? 'pushState' : 'replaceState'](null, '', hash);
  }
  // 動き終わったら、実際に止まった所に合わせる（途中で指でめくったとき）
  function settle() {
    moving = 0;
    const q = Q[Math.round($('quiz').scrollLeft / wide()) - 1] || null;
    if (q !== here) { here = q; url(false); paint(); }
  }
  const watch = new IntersectionObserver(list => {
    const hit = list.filter(e => e.isIntersecting).pop();
    if (!hit || moving) return;
    here = Q.find(q => q.box === hit.target) || null;
    url(false);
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
  // 先に行き先へ移してから、元の位置から流れてくるように見せる（描き直しが起きず、なめらかに動く）
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // 1画面の幅。125%表示などでは半端な数になる。丸めると、止まる瞬間にずれる
  const wide = () => $('quiz').getBoundingClientRect().width;
  const shift = e => new DOMMatrix(getComputedStyle(e).transform).m41;
  const away = () => { if (document.activeElement?.matches('input')) document.activeElement.blur(); };
  function go(n) {
    away();
    const z = $('quiz'), w = wide(), pages = [...z.children], mark = $('mark');
    n = Math.min(Math.max(n, 0), pages.length - 1);
    const was = z.scrollLeft - shift(pages[0]), line = shift(mark), far = Math.abs(n - was / w);
    if (far < .01) return;
    const id = ++trip;
    moving = 1;
    goal = n;
    z.style.scrollSnapType = 'none';
    z.scrollLeft = n * w;
    slide();
    here = Q[n - 1] || null;
    url(true);
    paint();
    const run = (e, x) => {
      e.getAnimations().forEach(a => a instanceof CSSTransition || a.cancel());
      return e.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${e === mark ? shift(mark) : 0}px)` }],
        { duration: calm.matches ? 0 : far > 1.5 ? 1000 : 750, easing: 'cubic-bezier(.4, 0, .3, 1)' });
    };
    const last = pages.map(e => run(e, n * w - was)).pop();
    run(mark, line);
    last.onfinish = () => {
      if (id !== trip) return;
      z.style.scrollSnapType = '';
      settle();
    };
  }
  // アイコン・矢印・キーは、少し横へ動きながら消えて、次が同じ向きに動きながら出る。
  // 背景の色は動かさない（色が横に走ると、ちかちかするため）
  let goal = 0;
  function fade(n, push = true) {
    away();
    const z = $('quiz'), mark = $('mark'), now = moving ? goal : Math.round(z.scrollLeft / wide());
    n = Math.min(Math.max(n, 0), z.children.length - 1);
    if (n === now) return;
    const id = ++trip, seen = getComputedStyle(z).opacity, line = shift(mark), x = shift(z);
    const step = Math.sign(n - now) * Math.min(90, wide() * .14);
    moving = 1;
    goal = n;
    z.getAnimations().forEach(a => a.cancel());
    const out = z.animate({ opacity: [seen, 0], transform: [`translateX(${x}px)`, `translateX(${-step}px)`] }, { duration: calm.matches ? 0 : 200, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = () => {
      if (id !== trip) return;
      for (const e of [...z.children, mark]) e.getAnimations().forEach(a => a instanceof CSSTransition || a.cancel());
      z.style.scrollSnapType = '';
      z.scrollLeft = n * wide();
      z.children[n].scrollTop = 0;
      slide();
      here = Q[n - 1] || null;
      url(push);
      paint();
      mark.animate([{ transform: `translateX(${line}px)` }, { transform: `translateX(${shift(mark)}px)` }], { duration: calm.matches ? 0 : 380, easing: 'ease-out' });
      out.cancel();
      z.animate({ opacity: [0, 1], transform: [`translateX(${step}px)`, 'none'] }, { duration: calm.matches ? 0 : 380, easing: 'cubic-bezier(.2, .7, .3, 1)' }).onfinish = () => { if (id === trip) settle(); };
    };
  }
  // 流れている途中に指やホイールで触ったら、行き先に着いた状態にしてから渡す
  for (const t of ['touchstart', 'wheel']) $('quiz').addEventListener(t, () => {
    if (moving) for (const e of [$('quiz'), ...$('quiz').children, $('mark')]) e.getAnimations().forEach(a => a instanceof CSSTransition || a.finish());
  }, { passive: true });
  // 指での拡大を止める（iPhone用。ほかは style.css の touch-action）
  for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  // キーボードを閉じたあとなどに、画面全体がずれたままになるのを戻す
  window.visualViewport?.addEventListener('resize', () => {
    if ((scrollX || scrollY) && !document.activeElement?.matches('input')) scrollTo(0, 0);
  });
  const turn = d => fade((moving ? goal : Math.round($('quiz').scrollLeft / wide())) + d);
  $('prev').onclick = () => turn(-1);
  $('next').onclick = () => turn(1);
  addEventListener('keydown', e => {
    if (!$('end').hidden) { if (e.key === 'Escape') closeEnd(); return; }
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d && !e.repeat && !e.target.matches('input')) { e.preventDefault(); turn(d); }
  });

  // 上に並べる11個。左から、はじめに・9人・最終問題
  const spot = (id, name, inner, c = '#43302f') => `<a href="#${id}" style="--q:${c}" aria-label="${name}">${inner}</a>`;
  $('bar').innerHTML = spot('top', 'はじめに', '<i class="fin"><svg viewBox="0 0 24 24"><path d="M4 11.5L12 5l8 6.5M6.5 10.5V19h11v-8.5"/></svg></i>')
    + Q.map(q => spot(q.id, q.name, q.last ? '<i class="fin">最終</i>' : `<img src="images/icon/${q.id}.webp" alt="" width="320" height="320">`, q.color)).join('') + '<b id="mark"></b>';

  // アイコンの下の線。画面のめくれ具合に合わせて横に動く
  function slide() {
    const at = $('quiz').scrollLeft / wide(), a = icons(), i = Math.min(Math.max(Math.floor(at), 0), a.length - 1);
    const mid = e => e.offsetLeft + e.offsetWidth / 2, from = mid(a[i]), to = mid(a[Math.min(i + 1, a.length - 1)]);
    $('mark').style.transform = `translateX(${from + (to - from) * (at - i)}px)`;
  }
  $('quiz').addEventListener('scroll', slide, { passive: true });
  new ResizeObserver(slide).observe($('bar'));

  // 「はじめる」だけは横に流して、横にめくれることを伝える
  addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    (a.classList.contains('intro') ? go : fade)([...icons()].findIndex(o => o.hash === a.hash));
  });

  twice($('reset'), 'もう一度押すと消えます', () => {
    st = blank();
    save();
    for (const q of Q) { q.view = undefined; const i = q.box.querySelector('input'); if (i) i.value = ''; draw(q); }
    progress();
    for (const e of $('quiz').children) e.scrollTop = 0;
    $('quiz').scrollTo(0, 0);
    history.replaceState(null, '', location.pathname);
    paint();
  });

  Q.forEach(build);
  // 顔のアイコンと、ヒントの中の絵も、読み込みに失敗したら2回まで読み直す
  document.fonts.ready.then(() => Q.forEach(pin));
  for (const e of document.querySelectorAll('#bar img, .hint image')) {
    const k = e.localName === 'image' ? 'href' : 'src', path = e.getAttribute(k);
    let tries = 0;
    e.addEventListener('error', () => { if (tries++ < 2) setTimeout(() => e.setAttribute(k, `${path}?r=${tries}`), 1500 * tries); });
  }
  progress();
  const page = () => [...icons()].findIndex(a => a.hash === location.hash);
  if (page() > 0) { $('quiz').scrollLeft = page() * wide(); here = Q[page() - 1]; }
  addEventListener('popstate', () => { closeEnd(); fade(Math.max(page(), 0), false); });
  paint();
  [$('top'), ...Q.map(q => q.box)].forEach(e => watch.observe(e));
})();
