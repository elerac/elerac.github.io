// Load demonstrations only as they enter the viewport. Respect a manual pause
// when the reader switches tabs or scrolls away and back.
if ('IntersectionObserver' in window) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const visible = new Set();
  const pausedByUser = new WeakSet();
  const videos = document.querySelectorAll('video');

  function update(video) {
    if (document.hidden || !visible.has(video)) {
      video.pause();
    } else if (!motion.matches && !connection?.saveData && !pausedByUser.has(video)) {
      video.play().catch(() => {});
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= 0.25) visible.add(target);
      else visible.delete(target);
      update(target);
    }
  }, { threshold: 0.25 });

  for (const video of videos) {
    video.addEventListener('pause', () => {
      if (!document.hidden && visible.has(video)) pausedByUser.add(video);
    });
    video.addEventListener('play', () => pausedByUser.delete(video));
    observer.observe(video);
  }
  document.addEventListener('visibilitychange', () => videos.forEach(update));
  motion.addEventListener('change', () => {
    if (motion.matches) videos.forEach(video => video.pause());
  });
}
