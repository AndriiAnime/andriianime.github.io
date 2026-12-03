(() => {
  const byId = id => document.getElementById(id);
  const desktop = byId('desktop');
  const wishlist = byId('wishlist-window');
  const player = byId('wishamp');
  const wishlistTask = byId('task-wishlist');
  const playerTask = byId('task-player');

  function showWindow(panel, task, visible) {
    panel.hidden = !visible;
    task.setAttribute('aria-expanded', String(visible));
    if (!visible) {
      task.focus({ preventScroll: true });
      return;
    }
    panel.scrollIntoView({ block: 'nearest' });
    const control = panel === wishlist
      ? panel.querySelector('main section:not([hidden]) h1')
      : player.querySelector('.wa-play');
    control?.focus({ preventScroll: true });
  }

  function toggleWindow(panel, task) {
    const rect = panel.getBoundingClientRect();
    const offScreen = rect.bottom <= 0 || rect.top >= document.querySelector('.taskbar').getBoundingClientRect().top;
    showWindow(panel, task, panel.hidden || offScreen);
  }

  wishlistTask.addEventListener('click', () => toggleWindow(wishlist, wishlistTask));
  playerTask.addEventListener('click', () => toggleWindow(player, playerTask));
  byId('minimize-window').addEventListener('click', () => showWindow(wishlist, wishlistTask, false));
  byId('start').addEventListener('click', () => {
    if (byId('home').hidden && !byId('back').disabled) byId('back').click();
    showWindow(wishlist, wishlistTask, true);
  });

  const expand = byId('expand-window');
  expand.addEventListener('click', () => {
    const expanded = desktop.classList.toggle('expanded');
    const label = expanded ? 'Відновити розмір вікна' : 'Розгорнути вікно';
    expand.title = label;
    expand.setAttribute('aria-label', label);
    expand.setAttribute('aria-pressed', String(expanded));
    expand.querySelector('use').setAttribute('href', expanded ? '#i-restore' : '#i-expand');
    wishlist.scrollIntoView({ block: 'start' });
  });

  const format = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit' });
  const clock = byId('clock');
  function updateClock() {
    const localTime = format.format(new Date());
    clock.textContent = localTime;
    clock.dateTime = localTime;
  }
  updateClock();
  setInterval(updateClock, 30000);
})();
