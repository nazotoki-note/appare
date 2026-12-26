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

  // 画像（2000×1418）の中での、答えのマスの中心。最終問題は「？」の4マスに入れる
  const LAST = ['#faebbc', '#cadaf5', '#cfede6', '#e3e2e5'];
  const place = (q, i) => q.last ? [1200 + 200 * i, 890] : [1944 - 128.2 * (q.n - i - 0.5), 120];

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
    sheet.append(picture('mondai', q, (q.last ? q.name : q.name + 'の問題') + 'の画像'));
    card.append(sheet, el('div', 'panel'));
    box.append(card);
    $('quiz').append(box);
    q.box = box;
    draw(q);
  }

  function solved(q) {
    save();
    draw(q, true);
    members();
    draw(Q.find(o => o.last));
    paint();
    q.box.querySelector('.card').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function draw(q, fresh) {
    const sheet = q.box.querySelector('.sheet'), panel = q.box.querySelector('.panel');
    const msg = el('p', 'msg');
    msg.setAttribute('role', 'status');
    sheet.querySelectorAll('span').forEach(s => s.remove());

    if (opened(q)) {
      [...q.secret.cells].forEach((t, i) => {
        const [x, y] = place(q, i), s = el('span', (i === q.mark ? 'mark ' : '') + (fresh ? 'pop' : ''));
        s.append(el('b', '', t));
        s.style.cssText = `left:${x / 20}%;top:${y / 14.18}%;--i:${i}`;
        if (q.last) s.style.background = LAST[i];
        sheet.append(s);
      });
      const exp = el('div', 'notes');
      exp.append(...q.secret.exp.map(t => rich('p', t)));
      msg.classList.add('ok');
      const pic = picture('kaisetsu', q, q.name + 'の解説の画像');
      pic.className = 'kaisetsu';
      panel.replaceChildren(msg, pic, exp, ...q.secret.video.map(([id, title]) => {
        const f = el('iframe', 'video');
        f.loading = 'lazy';
        f.title = title;
        f.allow = 'encrypted-media; picture-in-picture; web-share';
        f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        f.src = `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`;
        return f;
      }));
      msg.textContent = (st.done[q.id] ? '正解！ ' : '') + `答えは「${q.secret.cells}」`;
      return;
    }

    const form = el('form'), input = el('input');
    input.type = 'text';
    input.value = q.box.querySelector('input')?.value || '';
    input.placeholder = `${q.n}文字の答え`;
    input.setAttribute('aria-label', q.name + 'の答え');
    input.autocomplete = 'off'; input.autocapitalize = 'off'; input.spellcheck = false; input.enterKeyHint = 'done';
    form.append(input, el('button', 'btn', '答える'));
    msg.hidden = true;
    form.onsubmit = e => {
      e.preventDefault();
      const v = norm(input.value);
      if (!v) { input.focus(); return; }
      if (q.secret.ok.map(norm).includes(v)) { st.done[q.id] = 1; input.blur(); solved(q); return; }
      const near = Object.entries(q.secret.near).find(([k]) => norm(k) === v);
      msg.textContent = near ? near[1] : 'ちがうようです。もう一度考えてみましょう。';
      msg.hidden = false;
      form.classList.remove('ng');
      void form.offsetWidth;
      if (!near) form.classList.add('ng');
      input.select();
    };

    const hints = el('ol', 'notes hints'), more = button('text', '');
    const show = button('text show', '答えと解説を見る', () => { st.seen[q.id] = 1; solved(q); });
    const hint = () => {
      const n = Math.min(st.hints[q.id] || 0, q.h.length);
      hints.replaceChildren(...q.h.slice(0, n).map(h => rich('li', un64(h))));
      hints.hidden = !n;
      if (n < q.h.length) {
        more.textContent = n ? '次のヒントを見る' : 'ヒントを見る';
        more.onclick = () => { st.hints[q.id] = n + 1; save(); hint(); $('reset').hidden = false; };
      }
      more.hidden = n >= q.h.length;
    };
    hint();
    const row = el('div', 'row');
    row.append(more, show);
    panel.replaceChildren(form, msg, hints, row);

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

  twice($('reset'), 'もう一度押すと、記録が消えます', () => {
    st = blank();
    save();
    for (const q of Q) { const i = q.box.querySelector('input'); if (i) i.value = ''; draw(q); }
    members();
    scrollTo(0, 0);
  });

  Q.forEach(build);
  members();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  paint();
  [$('top'), ...Q.map(q => q.box)].forEach(e => watch.observe(e));
})();
