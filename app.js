(() => {
  const $$ = s => [...document.querySelectorAll(s)];
  // ボタンか絵を押すと、同じ絵の中に答えが浮かぶ
  for (const s of $$('section')) {
    const b = s.querySelector('button');
    const flip = () => {
      const on = s.classList.toggle('open');
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? '問題に戻す' : '答えを見る';
      paint();
    };
    b.onclick = flip;
    s.querySelector('.card').onclick = flip;
  }
  // 画面の中央にある問題の色を、背景にする。最終問題は、解くと晴れる
  const bg = $$('.bg i');
  let here = null, color = '', side = 0;
  function paint() {
    if (!here) return;
    const c = here.id === 'final' && here.classList.contains('open') ? '#5cbdf2' : here.dataset.c;
    if (c === color) return;
    color = c;
    side = 1 - side;
    document.documentElement.style.background = c;
    bg[side].style.background = c;
    bg[side].classList.add('on');
    bg[1 - side].classList.remove('on');
    document.querySelector('meta[name=theme-color]').content = c;
  }
  const watch = new IntersectionObserver(l => {
    const hit = l.filter(e => e.isIntersecting).pop();
    if (hit) { here = hit.target; paint(); }
  }, { rootMargin: '-50% 0px -50% 0px' });
  $$('header, section').forEach(e => watch.observe(e));
  // トップの枠。1周を9等分して、上の中央から右回りに9人の色
  const top = document.getElementById('top'), rim = $$('section').slice(0, 9).map(s => s.dataset.c);
  new ResizeObserver(() => {
    const w = top.clientWidth, h = top.clientHeight, t = w > 480 ? 12 : 9, m = t / 2;
    const d = `M${w / 2},${m}H${w - m}V${h - m}H${m}V${m}Z`, part = (2 * (w - t) + 2 * (h - t)) / 9;
    document.getElementById('frame').innerHTML = rim.map((c, i) =>
      `<path d="${d}" stroke="${c}" stroke-width="${t}" stroke-dasharray="${part} ${part * 8}" stroke-dashoffset="${part * (0.5 - i)}"/>`).join('');
  }).observe(top);
})();
