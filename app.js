// 「答えと解説を見る」の開け閉め
for (const b of document.querySelectorAll('.open')) {
  const box = document.getElementById(b.getAttribute('aria-controls'));
  b.onclick = () => {
    box.hidden = !box.hidden;
    b.setAttribute('aria-expanded', !box.hidden);
    b.textContent = box.hidden ? '答えと解説を見る' : '答えと解説を閉じる';
  };
}
