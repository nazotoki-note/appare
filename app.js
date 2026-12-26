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
    text.split('**').forEach((t, i) => t && e.append(i % 2 ? el('b', '', t) : t));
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

  // トップの9人。解いた問題は、名前のかわりに答えを出す
  function members() {
    $('members').replaceChildren(...Q.filter(q => !q.last).map(q => {
      const li = el('li'), a = el('a'), img = el('img');
      a.href = '#' + q.id;
      img.src = `images/icon/${q.id}.webp`;
      img.alt = '';
      img.width = img.height = 320;
      const label = el('span', opened(q) ? 'done' : '', opened(q) ? q.secret.cells : q.name);
      label.style.setProperty('--d', q.deep);
      if (opened(q)) a.setAttribute('aria-label', `${q.name} 答えは${q.secret.cells}`);
      a.append(img, label);
      li.append(a);
      return li;
    }));
    const f = Q.find(q => q.last);
    $('last').textContent = opened(f) ? f.secret.cells : f.name;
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
      sheet.querySelectorAll('svg').forEach(s => s.remove());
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

  const steps = q => q.box.querySelectorAll('.step').forEach((s, i) => s.classList.toggle('on', !q.view && i < (st.hints[q.id] || 0)));

  function solved(q) {
    q.view = true;
    save();
    draw(q);
    members();
    draw(Q.find(o => o.last));
    paint();
    // 絵が画面からはみ出しているときだけ、見える所まで動かす
    q.box.querySelector('.sheet').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // 解答欄とボタンはいつも同じ場所に置き、その下に解説を出す。ヒントは絵の中に入る（q.view が true なら解説）
  function draw(q) {
    const sheet = q.box.querySelector('.sheet'), panel = q.box.querySelector('.panel');
    q.view = opened(q) && q.view !== false;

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

    const show = button('text show', '', () => {
      if (q.view) { q.view = false; look(); } else { st.seen[q.id] = 1; solved(q); }
    });
    const more = button('text', '', () => {
      const n = st.hints[q.id] || 0;
      if (!q.view || !n) st.hints[q.id] = Math.min(n + 1, q.h.length);
      q.view = false;
      save();
      look();
      $('reset').hidden = false;
    });

    const look = () => {
      const n = Math.min(st.hints[q.id] || 0, q.h.length);
      sheet.classList.toggle('open', q.view);
      msg.className = q.view ? 'msg ok' : 'msg';
      msg.textContent = q.view ? (st.done[q.id] ? '正解！ ' : '') + `答えは「${q.secret.cells}」` : '';
      msg.hidden = !q.view;
      exp.hidden = !q.view;
      steps(q);
      more.textContent = n && !q.view ? '次のヒントを見る' : 'ヒントを見る';
      more.disabled = !q.view && n >= q.h.length;
      if (more.disabled) more.textContent = 'ヒントはここまで';
      show.textContent = q.view ? '問題に戻る' : '答えと解説を見る';
    };

    form.onsubmit = e => {
      e.preventDefault();
      const v = norm(input.value);
      if (!v) { input.focus(); return; }
      if (q.secret.ok.map(norm).includes(v)) { st.done[q.id] = 1; input.blur(); solved(q); return; }
      const near = Object.entries(q.secret.near).find(([k]) => norm(k) === v);
      q.view = false;
      look();
      msg.textContent = near ? near[1] : 'ちがうようです。もう一度考えてみましょう。';
      msg.hidden = false;
      form.classList.remove('ng');
      void form.offsetWidth;
      if (!near) form.classList.add('ng');
      input.select();
    };

    const row = el('div', 'row');
    row.append(more, show);
    panel.replaceChildren(form, row, msg, exp);
    look();

    // 最終問題には、ここまでに出た答えを並べておく
    const got = q.last ? Q.filter(o => !o.last && opened(o)) : [];
    if (got.length) {
      const list = el('ul', 'sofar');
      list.setAttribute('aria-label', 'これまでの答え');
      list.append(...got.map(o => { const li = el('li', 'done', o.secret.cells); li.style.setProperty('--d', o.deep); return li; }));
      form.before(list);
    }
  }

  // 画面の中央にある問題の色を、背景にする。最終問題は、解くとくもりが晴れる
  const bg = document.querySelectorAll('.bg i');
  let here = null, color = '', side = 0;
  function paint() {
    const q = here, c = !q ? '#ffffff' : !q.last ? q.color : opened(q) ? '#5cbdf2' : '#c5cfd8';
    $('up').hidden = !q;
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
  }, { rootMargin: '-50% 0px -50% 0px' });

  // トップの枠。1周を9等分して、上の中央のれいから右回りに、顔の並びと同じ順
  const RIM = Q.filter(q => !q.last).map(q => q.color);
  new ResizeObserver(() => {
    const w = $('top').clientWidth, h = $('top').clientHeight, t = w > 480 ? 12 : 9, m = t / 2;
    const d = `M${w / 2},${m}H${w - m}V${h - m}H${m}V${m}Z`, part = (2 * (w - t) + 2 * (h - t)) / 9;
    $('frame').innerHTML = RIM.map((c, i) =>
      `<path d="${d}" stroke="${c}" stroke-width="${t}" stroke-dasharray="${part} ${part * 8}" stroke-dashoffset="${part * (0.5 - i)}"/>`).join('');
  }).observe($('top'));

  $('intro').onclick = () => $('about').showModal();
  $('about').onclick = e => { if (e.target === $('about')) $('about').close(); };

  twice($('reset'), 'もう一度押すと消えます', () => {
    st = blank();
    save();
    for (const q of Q) { q.view = undefined; const i = q.box.querySelector('input'); if (i) i.value = ''; draw(q); }
    members();
    scrollTo(0, 0);
  });

  Q.forEach(build);
  members();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  paint();
  [$('top'), ...Q.map(q => q.box)].forEach(e => watch.observe(e));
})();
