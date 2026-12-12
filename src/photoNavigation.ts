import { bindNavigation } from './gallery';

const article = document.querySelector('article')!;
const stage = article.querySelector<HTMLElement>('.light-table')!;
const strip = article.querySelector<HTMLElement>('.strip');
const dialog = document.querySelector('dialog')!;
let current = location.pathname;
let pending: { path: string; controller: AbortController } | undefined;

function updateStrip(page: Document, path: string) {
  if (!strip) return;
  const links = Array.from(strip.querySelectorAll('a'));
  // Leave the clicked thumbnail under the pointer, even near the ends of the strip.
  if (links.some(link => link.pathname === path)) {
    for (const link of links) link.ariaCurrent = link.pathname === path ? 'page' : null;
  } else {
    strip.replaceChildren(...page.querySelector('.strip')!.children);
  }
}

async function showPhoto(path: string, source: 'thumbnail' | 'arrow' | 'history') {
  // Key repeat must not continually restart a slow request.
  if (pending?.path === path) return;
  pending?.controller.abort();
  pending = undefined;
  if (path === current) {
    // Back/forward changes the URL before its image has finished loading.
    if (location.pathname !== path) history.pushState(null, '', path);
    article.removeAttribute('aria-busy');
    return;
  }
  const controller = new AbortController();
  pending = { path, controller };
  const { signal } = controller;
  article.setAttribute('aria-busy', 'true');
  try {
    // Each static detail page remains the source for both direct visits and in-place updates.
    const response = await fetch(path, { signal });
    if (!response.ok || response.redirected) throw new Error('Photo unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const nextStage = document.importNode(page.querySelector('.light-table')!, true);
    const image = nextStage.querySelector('img')!;
    await image.decode();
    if (signal.aborted) return;

    const top = source === 'thumbnail' ? strip?.getBoundingClientRect().top : undefined;
    const focus = document.activeElement;
    const restoreFocus = focus instanceof HTMLAnchorElement && stage.contains(focus);
    if (dialog.open) dialog.close();
    if (location.pathname !== path) history.pushState(null, '', path);
    current = path;
    document.title = page.title;
    const metadata = 'link[rel="canonical"], meta[name="description"], meta[property^="og:"]';
    document.head.querySelectorAll(metadata).forEach(node => node.remove());
    document.head.append(...page.head.querySelectorAll(metadata));
    for (const selector of ['h1', '.position', '.sheet']) {
      article.querySelector(selector)!.replaceWith(page.querySelector(selector)!);
    }
    stage.replaceChildren(...nextStage.children);
    updateStrip(page, path);
    article.querySelector('[role="status"]')!.textContent = image.alt;
    if (restoreFocus) {
      const arrow = stage.querySelector<HTMLElement>(`[rel="${focus.rel}"]`);
      (arrow ?? stage.querySelector<HTMLElement>('.print'))?.focus({ preventScroll: true });
    }

    // Extra capture details can add a line. Keep a visible strip at the same screen position.
    if (strip && top !== undefined && top < innerHeight && top > 0) {
      window.scrollBy(0, strip.getBoundingClientRect().top - top);
    }
  } catch {
    if (!signal.aborted) location.assign(path);
  } finally {
    if (pending?.controller === controller) {
      pending = undefined;
      article.removeAttribute('aria-busy');
    }
  }
}

article.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('.strip a, .light-table a[rel]');
  if (!link) return;
  event.preventDefault();
  showPhoto(link.pathname, strip?.contains(link) ? 'thumbnail' : 'arrow');
});

bindNavigation(stage, step => {
  if (!dialog.open) stage.querySelector<HTMLAnchorElement>(step === 1 ? '[rel="next"]' : '[rel="prev"]')?.click();
});
window.addEventListener('popstate', () => showPhoto(location.pathname, 'history'));
