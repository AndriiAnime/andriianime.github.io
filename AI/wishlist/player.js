(() => {
  const rack = document.getElementById('wishamp');
  const audio = document.getElementById('wishamp-audio');
  if (!rack || !audio) return;

  const status = rack.querySelector('.wa-status');
  const time = rack.querySelector('[data-time]');
  const visual = rack.querySelector('img.wa-visual');
  let wantsPlay = !(audio.paused && audio.currentTime >= 1);
  let progressed = audio.currentTime >= 1;
  let suspended = document.hidden;
  let pagePauseQueued = false;
  let needsTap = false;
  let playing = !audio.paused && !audio.ended && audio.readyState >= 3;
  let request = 0;
  let pending = '';
  let retryUsed = false;
  let retryTimer;
  let nativeInputAt = -Infinity;
  let gestureAt = -Infinity;

  function updateTime() {
    const seconds = Math.floor(audio.currentTime || 0);
    if (seconds > 0) progressed = true;
    time.textContent = [Math.floor(seconds / 60), seconds % 60]
      .map(value => String(value).padStart(2, '0')).join(':');
  }

  function render() {
    const active = playing && !audio.paused && !audio.ended && !audio.error;
    rack.toggleAttribute('data-playing', active);
    let message = 'Готово';
    if (audio.error) message = 'Аудіо недоступне';
    else if (active) message = audio.muted || audio.volume === 0 ? 'Без звуку' : 'Відтворення';
    else if (audio.ended) message = 'Завершено';
    else if (!wantsPlay) message = 'Пауза';
    else if (!audio.paused) message = 'Завантаження';
    else if (needsTap) message = 'Натисни будь-де';
    if (status.textContent !== message) status.textContent = message;
  }

  function recoverStartup() {
    if (!wantsPlay || suspended || document.hidden || !audio.paused || needsTap || audio.error) return;
    // Allow one retry for a startup interruption. Permission denials wait for input.
    if (retryUsed) return;
    retryUsed = true;
    retryTimer = setTimeout(() => start(false), 100);
  }

  function start(gesture) {
    if (!wantsPlay || suspended || document.hidden || audio.error) return;
    if (!audio.paused && (playing || !gesture)) return;
    if (!gesture && (needsTap || pending)) return;
    const now = performance.now();
    // A single tap can dispatch pointerup, touchend and click before play resolves.
    if (gesture && pending === 'gesture' && now - gestureAt < 600) return;
    if (gesture) gestureAt = now;
    clearTimeout(retryTimer);
    const attempt = ++request;
    pending = gesture ? 'gesture' : 'auto';
    // The browser checks transient activation inside play(), before any await.
    Promise.resolve(audio.play()).then(() => {
      if (attempt === request) pending = '';
    }, error => {
      if (attempt !== request) return;
      pending = '';
      if (error.name === 'AbortError') recoverStartup();
      else if (wantsPlay && audio.paused) needsTap = true;
      render();
    });
  }

  function suspend() {
    suspended = true;
    clearTimeout(retryTimer);
    ++request;
    pending = '';
    if (!audio.paused) {
      pagePauseQueued = true;
      audio.pause();
    }
  }

  function resume() {
    if (document.hidden || !suspended) return;
    suspended = false;
    retryUsed = false;
    needsTap = false;
    start(false);
  }

  audio.addEventListener('play', () => {
    if (audio.paused) return;
    wantsPlay = true;
    needsTap = false;
    if (document.hidden || suspended) suspend();
    render();
  });
  audio.addEventListener('playing', () => {
    if (audio.paused) return;
    if (document.hidden || suspended) { suspend(); return; }
    wantsPlay = true;
    needsTap = false;
    playing = true;
    render();
  });
  audio.addEventListener('pause', () => {
    const pagePause = pagePauseQueued || suspended || document.hidden;
    pagePauseQueued = false;
    if (!audio.paused) return; // A queued event from before a foreground restart.
    playing = false;
    const nativeInput = performance.now() - nativeInputAt < 900;
    if (!pagePause && (nativeInput || progressed || audio.currentTime >= 1)) {
      wantsPlay = false;
      needsTap = false;
      clearTimeout(retryTimer);
      ++request;
      pending = '';
    } else if (!pagePause) {
      // A browser may emit play/playing/pause at 0:00 without any user input.
      pending = '';
      recoverStartup();
    }
    render();
  });
  audio.addEventListener('waiting', () => { playing = false; render(); });
  audio.addEventListener('ended', () => { playing = false; render(); });
  audio.addEventListener('error', () => { playing = false; render(); });
  audio.addEventListener('volumechange', render);
  for (const type of ['timeupdate', 'loadedmetadata', 'seeked']) audio.addEventListener(type, updateTime);

  function firstGesture(event) {
    if (!event.isTrusted) return;
    if (event.type === 'keydown' && (event.repeat || event.isComposing)) return;
    if (event.target === audio || event.composedPath?.().includes(audio) ||
        event.key === 'MediaPause' || event.key === 'MediaPlayPause') {
      nativeInputAt = performance.now();
      return; // The native controls own this gesture, including a pause at zero.
    }
    if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return;
    if (event.type === 'pointerup' && event.pointerType === 'mouse') return;
    if (event.type === 'keydown' && (event.metaKey || event.ctrlKey || event.altKey ||
        ['Escape', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(event.key))) return;
    if (suspended && !document.hidden) suspended = false;
    start(true);
  }
  const inputs = ['touchend', 'click', 'keydown'];
  if ('PointerEvent' in window) inputs.push('pointerdown', 'pointerup');
  else inputs.push('mousedown');
  for (const type of inputs) document.addEventListener(type, firstGesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); else resume(); });
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', resume);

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

  updateTime();
  render();
  if (document.hidden) suspend();
  else start(false);
})();
