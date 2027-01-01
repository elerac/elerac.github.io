export function bindArrowKeys(root: HTMLElement, move: (step: -1 | 1) => void) {
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const rect = root.getBoundingClientRect();
    if (rect.bottom < innerHeight * .3) return;
    event.preventDefault();
    if (event.key === 'ArrowRight') move(1);
    if (event.key === 'ArrowLeft') move(-1);
  });
}
