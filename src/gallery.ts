export function bindArrowKeys(root: HTMLElement, move: (step: -1 | 1) => void) {
  document.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const rect = root.getBoundingClientRect();
    if (rect.bottom < innerHeight * .3) return;
    if (event.key === 'ArrowRight') move(1);
    if (event.key === 'ArrowLeft') move(-1);
  });
}

export function bindNavigation(root: HTMLElement, move: (step: -1 | 1) => void) {
  bindArrowKeys(root, move);
  let start: Touch | undefined;
  root.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : undefined;
  }, { passive: true });
  root.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(45, 2 * Math.abs(dy))) move(dx < 0 ? 1 : -1);
    start = undefined;
  });
}
