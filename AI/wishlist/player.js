(() => {
  const rack = document.getElementById('wishamp');
  const audio = document.getElementById('wishamp-audio');
  if (!rack || !audio) return;

  const status = rack.querySelector('.wa-status');
  const time = rack.querySelector('[data-time]');
  const visual = rack.querySelector('img.wa-visual');
  let initialStart = true;
  let attempted = false;
  let waitingForTap = false;
  let pagePaused = false;
  let playing = false;
  let request = 0;

  function show(message) {
    if (status.textContent !== message) status.textContent = message;
  }

  function updateTime() {
    const seconds = Math.floor(audio.currentTime || 0);
    time.textContent = [Math.floor(seconds / 60), seconds % 60]
      .map(value => String(value).padStart(2, '0')).join(':');
  }

  function render() {
    const active = playing && !audio.paused && !audio.ended && !audio.error;
    rack.toggleAttribute('data-playing', active);
    if (audio.error) show('Аудіо недоступне');
    else if (active) show(audio.muted || audio.volume === 0 ? 'Без звуку' : 'Відтворення');
    else if (audio.ended) show('Завершено');
    else if (waitingForTap) show('Натисни ▶');
    else if (!audio.paused) show('Завантаження');
    else show(initialStart ? 'Готово' : 'Пауза');
  }

  function start() {
    if (document.hidden || !initialStart || audio.error) return;
    attempted = true;
    pagePaused = false;
    const attempt = ++request;
    // Call play within the original click/key handler to retain user activation.
    const result = audio.play();
    result?.catch(error => {
      if (attempt !== request || !initialStart || !audio.paused || error.name === 'AbortError') return;
      waitingForTap = true;
      render();
    });
  }

  function pauseForPage() {
    if (audio.paused) return;
    // A hidden page may have received a native play event before its first frame.
    pagePaused = true;
    audio.pause();
  }

  function onVisible() {
    if (document.hidden) {
      pauseForPage();
    } else if (initialStart && !attempted && !waitingForTap && audio.paused) {
      start();
    }
  }

  audio.addEventListener('play', () => {
    if (audio.paused) return;
    waitingForTap = false;
    if (document.hidden) pauseForPage();
    render();
  });
  audio.addEventListener('playing', () => {
    if (audio.paused) return;
    if (document.hidden) {
      pauseForPage();
      return;
    }
    initialStart = false;
    waitingForTap = false;
    playing = true;
    render();
  });
  audio.addEventListener('pause', () => {
    if (!audio.paused) return;
    ++request;
    playing = false;
    waitingForTap = false;
    if (pagePaused && initialStart) attempted = false;
    else initialStart = false;
    pagePaused = false;
    render();
  });
  audio.addEventListener('waiting', () => { playing = false; render(); });
  audio.addEventListener('ended', () => { playing = false; render(); });
  audio.addEventListener('error', () => { playing = false; render(); });
  audio.addEventListener('volumechange', render);
  audio.addEventListener('timeupdate', updateTime);
  audio.addEventListener('loadedmetadata', updateTime);
  audio.addEventListener('seeked', updateTime);

  function firstGesture(event) {
    if (!event.isTrusted || !initialStart || !audio.paused || event.target === audio) return;
    if (event.type === 'keydown' && (event.repeat || (event.key !== 'Enter' && event.key !== ' '))) return;
    start();
  }
  document.addEventListener('click', firstGesture, { capture: true });
  document.addEventListener('keydown', firstGesture, { capture: true });
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('pagehide', pauseForPage);
  window.addEventListener('pageshow', onVisible);

  if (visual) {
    const still = visual.getAttribute('src');
    function syncVisual() {
      const src = document.body.classList.contains('animated') ? visual.dataset.loopSrc : still;
      if (src && visual.getAttribute('src') !== src) visual.setAttribute('src', src);
    }
    visual.addEventListener('error', () => {
      if (visual.getAttribute('src') !== still) visual.setAttribute('src', still);
    });
    new MutationObserver(syncVisual).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    syncVisual();
  }

  // Native autoplay can win the race with this deferred script.
  if (audio.paused && audio.currentTime > 0) initialStart = false;
  if (!document.hidden && !audio.paused && !audio.ended && audio.readyState >= 3) {
    initialStart = false;
    playing = true;
  }
  updateTime();
  render();
  onVisible();
})();
