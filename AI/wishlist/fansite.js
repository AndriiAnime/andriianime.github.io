(() => {
  const byId = id => document.getElementById(id);
  byId('nav-home').addEventListener('click', () => {
    if (byId('home').hidden) byId('back').click();
    else byId('home-title').focus();
  });
  byId('nav-gifts').addEventListener('click', () => {
    if (byId('list').hidden) byId('enter-guest').click();
    else byId('list-title').focus();
  });

  const motion = byId('motion');
  const stickers = [...document.querySelectorAll('[data-gif]')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const preferenceKey = 'andrii-wishlist:gif-motion';
  let preference;
  try { preference = localStorage.getItem(preferenceKey); } catch { /* Storage is optional. */ }

  function setMotion(playing) {
    document.body.classList.toggle('animated', playing);
    for (const sticker of stickers) {
      const image = sticker.querySelector('img');
      if (!playing) {
        sticker.classList.remove('loaded');
        image?.remove();
      } else if (!image) {
        const gif = new Image();
        gif.alt = '';
        gif.decoding = 'async';
        gif.addEventListener('load', () => {
          if (gif.parentNode === sticker) sticker.classList.add('loaded');
        }, { once: true });
        gif.src = './media/' + sticker.dataset.gif;
        sticker.append(gif);
      }
    }
    motion.hidden = false;
    motion.setAttribute('aria-pressed', String(!playing));
    motion.textContent = playing ? 'Ⅱ  Пауза анімації' : '▶  Увімкнути анімацію';
  }

  function applyPreference() {
    setMotion(preference === 'play' || (preference !== 'pause' && !reduced.matches));
  }
  motion.addEventListener('click', () => {
    preference = document.body.classList.contains('animated') ? 'pause' : 'play';
    try { localStorage.setItem(preferenceKey, preference); } catch { /* Keep choice for this visit. */ }
    applyPreference();
  });
  reduced.addEventListener('change', applyPreference);
  applyPreference();
})();
