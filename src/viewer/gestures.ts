import { anchored, clamp, dismissWidth, type Pose, type spring } from './motion.ts';

interface Controls {
  motion: ReturnType<typeof spring>;
  fit: () => Pose;
  origin: () => Pose;
  grip: HTMLElement;
  infoOpen: () => boolean;
  previewInfo: (progress: number) => Pose;
  setInfo: (enabled: boolean) => void;
  active: () => boolean;
  limit: (p: Pose) => Pose;
  settle: (p: Pose, direct?: boolean) => void;
  toggle: (x: number, y: number) => void;
  toggleControls: () => void;
  dismiss: () => void;
  slide: (step: number, speedX: number) => void;
  canMove: (step: number) => boolean;
}

export function gestures(canvas: HTMLElement, controls: Controls) {
  const { motion, fit, active, limit, settle, toggle, dismiss, slide, canMove } = controls;
  const points = new Map<number, PointerEvent>();
  let mode: 'idle' | 'tap' | 'pan' | 'pinch' | 'swipe' | 'pull' | 'info' = 'idle';
  let start: ReturnType<typeof fingers>;
  let from: Pose;
  let wheelTimer = 0;
  let wheelTarget: Pose;
  let wheelTransition = false;
  let canDismiss = false;
  let tileWidth: number | undefined;
  let requestedWidth: number;
  let gripTap = false;
  let lastTap: PointerEvent | undefined;

  function shrink(width: number) {
    tileWidth ??= controls.origin().width;
    return dismissWidth(fit().width, tileWidth, width);
  }

  // A thumbnail partway through opening isn't a zoomed-out photograph.
  // Measure the gesture from the fitted destination while the spring catches up.
  function gestureOrigin() {
    const destination = motion.destination;
    return destination?.width === fit().width ? destination : motion.current;
  }
  function fingers() {
    const [a, b = a] = points.values();
    return {
      x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    };
  }
  function reset() {
    clearTimeout(wheelTimer);
    wheelTimer = 0;
    mode = 'idle';
    points.clear();
    lastTap = undefined;
  }
  function scale(width: number, x: number, y: number, dx = 0, dy = 0) {
    const base = fit();
    requestedWidth = clamp(width, canDismiss ? 0 : base.width, base.width * 6);
    if (requestedWidth < base.width) {
      const next = anchored(from, shrink(requestedWidth), x, y, dx, dy);
      next.opacity = clamp(1 - (1 - requestedWidth / base.width) * 2, .05, 1);
      return next;
    }
    return limit(anchored(from, requestedWidth, x, y, dx, dy));
  }
  function release(cancelled: boolean) {
    const base = fit();
    const p = motion.current;
    const v = motion.speed;
    const projected = requestedWidth + v.width * .09;
    const dy = p.y - base.y;
    if (mode === 'info') {
      const projected = p.info + v.info * .09;
      controls.setInfo(cancelled ? controls.infoOpen() : projected > (controls.infoOpen() ? .65 : .35));
      return;
    }
    if (!cancelled && mode === 'swipe') {
      const distance = p.x - base.x;
      const step = distance < 0 ? 1 : -1;
      if (canMove(step) && -step * (distance + v.x * .13) > Math.min(115, base.width * .25)) {
        slide(step, v.x);
        return;
      }
    }
    if (!cancelled && canDismiss && (
      (mode === 'pull' && dy + v.y * .12 > Math.min(145, innerHeight * .17)) ||
      ((mode === 'pinch' || mode === 'pan') && requestedWidth < base.width * .98 && projected < base.width * .8)
    )) dismiss();
    else if (p.width > base.width && (mode === 'pan' || mode === 'pinch')) {
      // The fingers already placed the image. Don't spring past that point
      // and then rubber-band back when the last finger lifts.
      settle(limit(p), true);
    } else settle(base);
  }

  function begin(e: PointerEvent) {
    if (!active() || e.button !== 0 || points.size >= 2) return;
    gripTap = e.currentTarget === controls.grip;
    // A tap may only toggle the controls. Finish any pending wheel zoom first.
    if (wheelTimer) finishWheel();
    points.set(e.pointerId, e);
    canvas.setPointerCapture(e.pointerId);
    start = fingers();
    from = gestureOrigin();
    tileWidth = undefined;
    requestedWidth = from.width;
    canDismiss = from.width <= fit().width * 1.001;
    mode = gripTap ? 'info' : points.size === 2 ? 'pinch' : 'tap';
  }
  canvas.addEventListener('pointerdown', begin);
  controls.grip.addEventListener('pointerdown', begin);
  // Pointer releases are captured by the canvas. Retain native keyboard activation.
  controls.grip.addEventListener('click', e => { if (!e.detail) controls.setInfo(false); });
  canvas.addEventListener('pointermove', e => {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, e);
    const current = fingers();
    const dx = current.x - start.x;
    const dy = current.y - start.y;
    const base = fit();
    if (mode === 'tap') {
      if (Math.hypot(dx, dy) < 5) return;
      from = gestureOrigin();
      if (!canDismiss) mode = 'pan';
      else if (Math.abs(dx) > Math.abs(dy)) mode = 'swipe';
      else mode = dy < 0 || controls.infoOpen() ? 'info' : 'pull';
    }
    switch (mode) {
      case 'pinch':
        motion.drag(scale(from.width * current.distance / start.distance, start.x, start.y, dx, dy));
        break;
      case 'pan':
        if (from.width >= base.width) motion.drag(limit({ ...from, x: from.x + dx, y: from.y + dy }));
        break;
      case 'swipe':
        motion.drag({ ...from, x: from.x + dx * (canMove(dx < 0 ? 1 : -1) ? 1 : .18) });
        break;
      case 'info': {
        if (gripTap && Math.abs(dy) < 5) return;
        gripTap = false;
        const distance = Math.min(240, innerHeight * .32);
        const progress = clamp(Number(controls.infoOpen()) - dy / distance, 0, 1);
        motion.drag(controls.previewInfo(progress));
        break;
      }
      case 'pull': {
        const progress = clamp(dy / (innerHeight * .55), 0, 1);
        motion.drag({
          ...from, x: from.x + dx * .65, y: from.y + dy,
          width: shrink(from.width * (1 - progress * .4)), opacity: from.opacity * (1 - progress * .9),
        });
        break;
      }
    }
  });
  function end(e: PointerEvent) {
    if (!points.delete(e.pointerId)) return;
    // Losing either pointer cancels the entire pinch. A later pointerup must
    // not commit a dismissal, and a cancelled tap must leave zoom intact.
    if (e.type !== 'pointerup') {
      if (mode !== 'tap') release(true);
      reset();
      return;
    }
    if (points.size) {
      // After a pinch the remaining finger can only pan, never advance a frame.
      start = fingers();
      from = motion.current;
      mode = 'pan';
      return;
    }
    const priorTap = lastTap;
    lastTap = undefined;
    if (gripTap) controls.setInfo(false);
    else if (mode === 'tap' && e.pointerType === 'touch') {
      if (controls.infoOpen()) controls.setInfo(false);
      else if (priorTap && e.timeStamp - priorTap.timeStamp < 300 &&
        Math.hypot(e.clientX - priorTap.clientX, e.clientY - priorTap.clientY) < 32) {
        toggle(e.clientX, e.clientY);
      } else {
        lastTap = e;
        controls.toggleControls();
      }
    } else if (mode === 'tap') {
      const p = motion.current;
      const img = canvas.querySelector<HTMLElement>('[data-current]')!;
      const rect = img.getBoundingClientRect();
      if (p.opacity === 1 && p.width <= fit().width && (e.clientX < rect.left || e.clientX > rect.right ||
        e.clientY < rect.top || e.clientY > rect.bottom)) dismiss();
      else toggle(e.clientX, e.clientY);
    } else release(false);
    mode = 'idle';
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(name, end);

  // The trackpad can keep sending momentum after the dialog is gone.
  // Consume only the tail of this gesture so the grid stays under the photo.
  function absorbMomentum() {
    let timer: number;
    function stop() {
      clearTimeout(timer);
      window.removeEventListener('wheel', tail, true);
      window.removeEventListener('pointerdown', stop, true);
    }
    function tail(e: WheelEvent) {
      if (active() || e.deltaY <= 0) return stop();
      e.preventDefault();
      clearTimeout(timer);
      timer = window.setTimeout(stop, 90);
    }
    timer = window.setTimeout(stop, 90);
    window.addEventListener('wheel', tail, { capture: true, passive: false });
    window.addEventListener('pointerdown', stop, true);
  }

  function finishWheel() {
    clearTimeout(wheelTimer);
    wheelTimer = 0;
    if (requestedWidth >= fit().width) settle(wheelTarget, !motion.destination);
    else settle(fit());
  }

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (!active() || points.size || !e.deltaY) return;
    if (!wheelTimer) {
      from = gestureOrigin();
      tileWidth = undefined;
      requestedWidth = from.width;
      canDismiss = from.width <= fit().width * 1.001;
      wheelTransition = motion.destination !== undefined;
    } else {
      // Accumulate every detent even while the previous step is animating.
      from = wheelTarget;
    }
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    const width = requestedWidth * Math.exp(-delta * (e.ctrlKey ? .01 : .0028));
    // Commit during the swipe. Waiting for wheel silence leaves the image
    // stationary for the entire inertial tail, then starts a second animation.
    if (canDismiss && width < fit().width * .8) {
      absorbMomentum();
      dismiss();
      return;
    }
    wheelTarget = scale(width, e.clientX, e.clientY);
    // Pinches and fine trackpad deltas already have a continuous trajectory.
    // Interpolate coarse steps and interruptions of an existing transition.
    const direct = !wheelTransition && (e.ctrlKey || Math.abs(delta) < 40);
    if (direct) motion.drag(wheelTarget);
    else motion.to(wheelTarget, undefined, 70);
    clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(finishWheel, 75);
  }, { passive: false });
  return reset;
}
