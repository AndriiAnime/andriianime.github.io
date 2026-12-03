(() => {
  const player = document.getElementById('wishamp');
  if (!player) return;
  const audio = player.querySelector('audio');
  const play = player.querySelector('.wa-play');
  const mute = player.querySelector('.wa-mute');
  const volume = player.querySelector('.wa-volume');
  const seek = player.querySelector('.wa-seek');
  const clock = player.querySelector('.wa-timer');
  const status = player.querySelector('.wa-status');
  let stopped = true;

  function time(seconds) {
    const whole = Math.floor(seconds || 0);
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  function position() {
    const duration = audio.duration;
    const available = Number.isFinite(duration) && duration > 0;
    seek.disabled = !available;
    if (available) {
      seek.max = String(duration);
      seek.value = String(audio.currentTime);
    }
    clock.textContent = time(audio.currentTime);
    seek.setAttribute('aria-valuetext', available ? time(audio.currentTime) + ' / ' + time(duration) : '0:00');
  }

  function playback(message, playing = false) {
    const active = !audio.paused && !audio.ended && !audio.error;
    player.toggleAttribute('data-active', active);
    player.toggleAttribute('data-playing', playing && active);
    const label = active ? 'Пауза' : 'Відтворити Afterglow';
    play.title = label;
    play.setAttribute('aria-label', label);
    status.textContent = message;
  }

  function gain() {
    const silent = audio.muted || audio.volume === 0;
    player.toggleAttribute('data-silent', silent);
    mute.setAttribute('aria-pressed', String(silent));
    const label = silent ? 'Увімкнути звук' : 'Вимкнути звук';
    mute.title = label;
    mute.setAttribute('aria-label', label);
    volume.value = String(Math.round(audio.volume * 100));
    volume.setAttribute('aria-valuetext', volume.value + '%');
  }

  try { audio.volume = 0.5; } catch { /* Some mobile browsers use hardware volume. */ }
  volume.hidden = audio.volume !== 0.5;
  gain();

  play.addEventListener('click', async () => {
    if (!audio.paused && !audio.error) { audio.pause(); return; }
    if (audio.error) audio.load();
    player.removeAttribute('data-error');
    stopped = false;
    playback('Завантаження…');
    try { await audio.play(); }
    catch (error) {
      if (error.name === 'AbortError') return;
      player.setAttribute('data-error', '');
      playback('Не вдалося відтворити. Спробуй ще раз.');
    }
  });
  player.querySelector('.wa-stop').addEventListener('click', () => {
    stopped = true;
    audio.pause();
    if (Number.isFinite(audio.duration)) audio.currentTime = 0;
    position();
    if (!audio.error) playback('Готово');
  });
  seek.addEventListener('input', () => {
    if (!seek.disabled) { audio.currentTime = Number(seek.value); position(); }
  });
  mute.addEventListener('click', () => {
    if (!audio.volume && !volume.hidden) audio.volume = 0.5;
    audio.muted = !player.hasAttribute('data-silent');
    gain();
  });
  volume.addEventListener('input', () => {
    audio.volume = Number(volume.value) / 100;
    audio.muted = false;
    gain();
  });
  audio.addEventListener('play', () => playback('Завантаження…'));
  audio.addEventListener('waiting', () => { if (!audio.paused) playback('Завантаження…'); });
  audio.addEventListener('playing', () => playback('Відтворення', true));
  audio.addEventListener('pause', () => {
    if (!audio.error) playback(stopped ? 'Готово' : 'Пауза');
  });
  audio.addEventListener('error', () => {
    player.setAttribute('data-error', '');
    playback('Не вдалося відтворити. Спробуй ще раз.');
  });
  audio.addEventListener('volumechange', gain);
  for (const event of ['durationchange', 'timeupdate', 'seeked', 'loadedmetadata']) {
    audio.addEventListener(event, position);
  }
})();
