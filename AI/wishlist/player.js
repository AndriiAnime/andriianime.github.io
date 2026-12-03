(() => {
  const rack = document.getElementById('wishamp');
  if (!rack) return;

  const screen = rack.querySelector('.wa-screen');
  const fallback = rack.querySelector('.wa-fallback');
  const enable = rack.querySelector('.wa-enable');
  const watch = rack.querySelector('.wa-watch');
  const status = rack.querySelector('.wa-status');
  const time = rack.querySelector('[data-time]');
  const videoId = new URL(watch.href).searchParams.get('v');
  let frame;
  let player;
  let ready = false;
  let embedFailed = false;
  let apiUnavailable = false;
  let attempted = false;
  let hasPlayed = false;
  let inView = false;
  let clock;
  let startCheck;
  let handshake;

  function isOpen() {
    return !document.hidden && rack.getClientRects().length > 0 &&
      getComputedStyle(rack).visibility === 'visible';
  }

  function showStatus(message) {
    if (status.textContent !== message) status.textContent = message;
  }

  function updateClock() {
    const seconds = Math.floor(player.getCurrentTime() || 0);
    time.textContent = [Math.floor(seconds / 60), seconds % 60]
      .map(part => String(part).padStart(2, '0')).join(':');
  }

  function showEnable() {
    if (!ready || hasPlayed) return;
    enable.hidden = false;
    showStatus('Готово');
  }

  function requestPlay() {
    attempted = true;
    player.unMute();
    if (player.getVolume() === 0) player.setVolume(50);
    player.playVideo();
    clearTimeout(startCheck);
    startCheck = setTimeout(showEnable, 2400);
  }

  function syncVisibility() {
    if (!isOpen()) {
      if (ready) {
        const state = player.getPlayerState();
        if (state === 1 || state === 3) player.pauseVideo();
      } else if (frame) {
        // Native controls can start playback before the API handshake.
        clearFrame();
      }
      return;
    }
    if (!frame && !embedFailed) mountFrame();
    if (ready && inView && !attempted) requestPlay();
  }

  function onStateChange({ data }) {
    if (!player) return;
    clearInterval(clock);
    if (data === 1) {
      attempted = true;
      if (!isOpen()) {
        player.pauseVideo();
        return;
      }
      clearTimeout(startCheck);
      hasPlayed = true;
      rack.setAttribute('data-playing', '');
      if (document.activeElement === enable) player.getIframe().focus();
      enable.hidden = true;
      showStatus('Відтворення');
      updateClock();
      clock = setInterval(updateClock, 1000);
    } else {
      rack.removeAttribute('data-playing');
      if (data === 2 || data === 0) {
        updateClock();
        showStatus(data === 2 ? 'Пауза' : 'Завершено');
      } else if (data === 3) {
        showStatus('Буферизація');
      }
    }
  }

  function clearFrame() {
    const previous = player;
    ready = false;
    player = null;
    frame = null;
    clearTimeout(handshake);
    clearTimeout(startCheck);
    clearInterval(clock);
    rack.removeAttribute('data-playing');
    previous?.destroy();
    screen.replaceChildren(fallback);
    watch.hidden = true;
    enable.hidden = true;
  }

  function keepNative() {
    apiUnavailable = true;
    if (frame && !ready) showStatus('Керування у відео');
  }

  function connect() {
    if (!frame || player || !window.YT?.Player) return;
    clearTimeout(handshake);
    handshake = setTimeout(keepNative, 14000);
    player = new YT.Player(frame, {
      events: {
        onReady({ target }) {
          if (target !== player) return;
          ready = true;
          clearTimeout(handshake);
          showStatus('Готово');
          syncVisibility();
        },
        onStateChange,
        onAutoplayBlocked: showEnable,
        onError({ target }) {
          if (target !== player) return;
          embedFailed = true;
          clearFrame();
          showStatus('Перегляд на YouTube');
        }
      }
    });
  }

  function mountFrame() {
    const embed = new URL('https://www.youtube.com/embed/' + videoId);
    embed.searchParams.set('enablejsapi', '1');
    embed.searchParams.set('playsinline', '1');
    embed.searchParams.set('loop', '1');
    embed.searchParams.set('playlist', videoId);
    if (/^https?:$/.test(location.protocol)) embed.searchParams.set('origin', location.origin);
    frame = document.createElement('iframe');
    frame.title = 'Відеоплеєр YouTube';
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = embed.href;
    screen.replaceChildren(frame);
    watch.hidden = false;
    showStatus(apiUnavailable ? 'Керування у відео' : 'Завантаження');
    connect();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      syncVisibility();
    }, { threshold: [0, 0.5] }).observe(screen);
  }
  new MutationObserver(syncVisibility).observe(rack, {
    attributes: true, attributeFilter: ['hidden', 'style', 'class']
  });
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pagehide', () => {
    if (ready) player.pauseVideo();
    else if (frame) clearFrame();
  });
  window.addEventListener('pageshow', syncVisibility);
  enable.addEventListener('click', () => { if (ready && isOpen()) requestPlay(); });

  syncVisibility();
  if (!window.YT?.Player) {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previousReady?.(); connect(); };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.addEventListener('error', keepNative, { once: true });
    handshake = setTimeout(keepNative, 14000);
    document.head.append(script);
  }
})();
