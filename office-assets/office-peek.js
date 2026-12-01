/* The home page never mounts the 3D scene. The small, silent clip is disposable. */
(() => {
  const box = document.querySelector('.office-peek');
  if (!box) return;
  const film = box.querySelector('video'), button = box.querySelector('.office-peek-motion');
  const media = matchMedia('(prefers-reduced-motion: reduce)'), net = navigator.connection;
  const labels = document.documentElement.lang === 'en'
    ? ['Pause the animated preview','Play the animated preview']
    : ['Pausar la miniatura animada','Reproducir la miniatura animada'];
  const clips = [
    ['video/mp4; codecs="avc1.4D401E"', film.dataset.clip],
    ['video/webm; codecs="vp9"', film.dataset.altClip]
  ].filter(([type]) => film.canPlayType(type)).map(([,url]) => url);
  let clipIndex = 0;
  const state = { visible: false, manualPause: false, failed: !clips.length };
  const still = () => media.matches || !!net?.saveData;
  function paint() {
    button.hidden = still() || state.failed || !film.hasAttribute('src');
    button.dataset.playing = film.paused ? 'no' : 'yes';
    button.setAttribute('aria-label', labels[film.paused ? 1 : 0]);
    button.title = button.getAttribute('aria-label');
  }
  function play() {
    film.muted = true;
    const job = film.play();
    if (job) job.catch(paint); // If the device blocks autoplay, leave an explicit play action.
  }
  function update() {
    if (still() || state.failed) {
      film.pause();
      if (film.hasAttribute('src')) {film.removeAttribute('src'); film.load();}
    } else if (document.hidden || !state.visible || state.manualPause) film.pause();
    else {
      if (!film.hasAttribute('src')) film.src = clips[clipIndex];
      play();
    }
    paint();
  }
  button.addEventListener('click', () => {state.manualPause = !film.paused; update();});
  for (const evt of ['playing','pause','loadeddata']) film.addEventListener(evt, paint);
  film.addEventListener('error', () => {
    if (!film.hasAttribute('src')) return;
    film.removeAttribute('src'); film.load();
    state.failed = ++clipIndex >= clips.length;
    update();
  });
  media.addEventListener('change', update);
  net?.addEventListener?.('change', update);
  document.addEventListener('visibilitychange', update);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {state.visible = entry.isIntersecting; update();},
      {threshold:0}).observe(box);
  } else {state.visible = true; update();}
})();
