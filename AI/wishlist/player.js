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

  let frame, player, startCheck, handshake, clock;
  let ready = false;
  let embedFailed = false;
  let apiUnavailable = false;
  let intersecting = false;
  let startup = 'waiting';

  function isOpen() {
    return !document.hidden && rack.getClientRects().length > 0 &&
      getComputedStyle(rack).visibility === 'visible';
  }

  function visibleEnough() {
    if (!isOpen() || !intersecting) return false;
    const rect = (frame || screen).getBoundingClientRect();
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0;
    const top = viewport?.offsetTop || 0;
    const right = left + (viewport?.width || window.innerWidth);
    const bottom = top + (viewport?.height || window.innerHeight);
    const width = Math.max(0, Math.min(rect.right, right) - Math.max(rect.left, left));
    const height = Math.max(0, Math.min(rect.bottom, bottom) - Math.max(rect.top, top));
    return width * height > rect.width * rect.height / 2;
  }

  function showStatus(message) {
    if (status.textContent !== message) status.textContent = message;
  }

  function action(label) {
    if (label) {
      if (enable.textContent !== label) enable.textContent = label;
      enable.hidden = false;
    } else {
      if (document.activeElement === enable && ready) player.getIframe().focus();
      enable.hidden = true;
    }
  }

  function syncPlayback() {
    if (!ready) return;
    const state = player.getPlayerState();
    if (state === 1 && !isOpen()) {
      player.pauseVideo();
      return;
    }
    rack.toggleAttribute('data-playing', state === 1);
    if (state === 1 || state === 2 || state === 0) {
      const elapsed = player.getCurrentTime() || 0;
      // Native controls can play and pause before the API reports ready.
      if (state === 2 && elapsed > 0) {
        startup = 'settled';
        clearTimeout(startCheck);
      }
      const seconds = Math.floor(elapsed);
      time.textContent = [Math.floor(seconds / 60), seconds % 60]
        .map(part => String(part).padStart(2, '0')).join(':');
    }
    if (state === 1) {
      clearTimeout(startCheck);
      startup = 'settled';
      const silent = player.isMuted() || player.getVolume() === 0;
      action(silent ? 'Увімкнути звук' : '');
      showStatus(silent ? 'Без звуку' : 'Відтворення');
    } else if (state === 3) {
      showStatus('Буферизація');
    } else if (startup === 'settled') {
      action('');
      if (state === 2) showStatus('Пауза');
      if (state === 0) showStatus('Завершено');
    }
  }

  function checkStart(blocked = false) {
    clearTimeout(startCheck);
    startCheck = null;
    if (!ready || !visibleEnough() || (startup !== 'audible' && startup !== 'muted')) return;
    const state = player.getPlayerState();
    if (state === 1) return syncPlayback();
    if (state === 3 && !blocked) {
      // A buffering stream or preroll is already loading. Keep its volume.
      action('▶ Увімкнути музику');
      startCheck = setTimeout(checkStart, 3500);
      return;
    }
    if (startup === 'audible') {
      startup = 'muted';
      player.mute();
      player.playVideo();
      startCheck = setTimeout(checkStart, 2200);
    } else {
      startup = 'manual';
      action('▶ Увімкнути музику');
      showStatus(state === 3 ? 'Буферизація' : 'Готово');
    }
  }

  function unmute() {
    player.unMute();
    if (player.getVolume() === 0) player.setVolume(50);
  }

  function syncVisibility() {
    if (!isOpen()) {
      if (frame) {
        clearTimeout(startCheck);
        if (ready) {
          const state = player.getPlayerState();
          if (startup !== 'settled') startup = 'manual';
          if (state === 1 || state === 3) player.pauseVideo();
        } else {
          // Native playback can start before the API handshake.
          startup = 'manual';
          clearFrame();
        }
      }
      return;
    }
    if (!visibleEnough()) return;
    if (!frame && !embedFailed) {
      mountFrame();
    } else if (ready && (startup === 'audible' || startup === 'muted') && !startCheck) {
      startCheck = setTimeout(checkStart, 1800);
    } else if (ready && startup === 'manual') {
      action('▶ Увімкнути музику');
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
    startCheck = null;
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
          if (target !== player || ready) return;
          ready = true;
          clearTimeout(handshake);
          showStatus('Готово');
          syncPlayback();
          if (startup === 'audible' && visibleEnough()) {
            if (player.getPlayerState() !== 3) {
              unmute();
              player.playVideo();
            }
            startCheck = setTimeout(checkStart, 1800);
          }
          syncVisibility();
          clock = setInterval(syncPlayback, 750);
        },
        onStateChange({ target }) {
          if (target === player) syncPlayback();
        },
        onAutoplayBlocked({ target }) {
          if (target === player) checkStart(true);
        },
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
    if (startup === 'waiting') {
      startup = 'audible';
      embed.searchParams.set('autoplay', '1');
    }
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
      intersecting = entry.isIntersecting && entry.intersectionRatio > 0.5;
      syncVisibility();
    }, { threshold: [0, 0.5, 0.501, 1] }).observe(screen);
  } else {
    intersecting = true;
    window.addEventListener('scroll', syncVisibility, { passive: true, capture: true });
    window.addEventListener('resize', syncVisibility);
  }
  new MutationObserver(syncVisibility).observe(rack, {
    attributes: true, attributeFilter: ['hidden', 'style', 'class']
  });
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pagehide', () => {
    if (frame) {
      if (startup !== 'settled') startup = 'manual';
      if (ready) player.pauseVideo();
      else clearFrame();
    }
  });
  window.addEventListener('pageshow', syncVisibility);
  enable.addEventListener('click', () => {
    if (!ready || !isOpen()) return;
    clearTimeout(startCheck);
    const playing = player.getPlayerState() === 1;
    startup = playing ? 'settled' : 'manual';
    unmute();
    if (!playing) player.playVideo();
  });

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
