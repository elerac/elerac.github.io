// x/y are the center of the *uncropped* photograph in viewport pixels.
// Clip each edge independently in image space, including off-center reel crops.
export type Pose = {
  x: number; y: number; width: number; opacity: number; info: number;
  left: number; top: number; right: number; bottom: number;
};
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export function pose(x: number, y: number, width: number, opacity = 1, info = 0): Pose {
  return { x, y, width, opacity, info, left: 0, top: 0, right: 0, bottom: 0 };
}

export function thumbnail(box: DOMRect, ratio: number, cover: boolean, fx: number, fy: number) {
  const width = (cover ? Math.max : Math.min)(box.width, box.height * ratio);
  const height = width / ratio;
  const dx = (box.width - width) * fx;
  const dy = (box.height - height) * fy;
  const result = pose(box.left + dx + width / 2, box.top + dy + height / 2, width, 0);
  if (cover) {
    result.left = -100 * dx / width;
    result.top = -100 * dy / height;
    result.right = 100 * (width - box.width + dx) / width;
    result.bottom = 100 * (height - box.height + dy) / height;
  }
  return result;
}

// Scale around a fixed point, then translate by the movement of the pinch center.
export function anchored(from: Pose, width: number, x: number, y: number, dx = 0, dy = 0) {
  const scale = width / from.width;
  return pose(x + (from.x - x) * scale + dx, y + (from.y - y) * scale + dy, width, 1, from.info);
}

// Follow the gesture 1:1 initially. Leave some travel for the return to
// the actual tile, even when it fills most of a Photostream row.
export function dismissWidth(fit: number, tile: number, requested: number) {
  if (tile >= fit) return fit;
  const remaining = (fit - tile) / 2;
  const past = tile + remaining - requested;
  return past <= 0 ? requested : tile + remaining / (1 + past / remaining);
}

// Exact critically damped solution. Independent of frame rate and stable after a
// long dropped frame. Retargeting changes neither the position nor the velocity.
export function advance(value: number, speed: number, goal: number, seconds: number, omega: number) {
  const offset = value - goal;
  const b = speed + omega * offset;
  const decay = Math.exp(-omega * seconds);
  return [goal + (offset + b * seconds) * decay, (speed - omega * b * seconds) * decay];
}

// Positions are pixels, clip insets are percentages, opacity is unitless.
const tolerance: Pose = {
  x: .35, y: .35, width: .35, opacity: .003, info: .001,
  left: .01, top: .01, right: .01, bottom: .01,
};
const axes = Object.keys(tolerance) as (keyof Pose)[];
export function spring(draw: (current: Pose) => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let last = 0;
  let current = pose(0, 0, 0);
  let velocity = pose(0, 0, 0, 0);

  let target: Pose | undefined;
  let complete: (() => void) | undefined;
  let omega = 0;

  function set(next: Pose) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    target = complete = undefined;
    velocity = pose(0, 0, 0, 0);
    current = { ...next };
    last = performance.now();
    draw(current);
  }

  // Keep a single pending frame. Retargeting on every wheel event must
  // neither cancel that frame nor restart the clock used to integrate it.
  function schedule() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function tick() {
    frame = 0;
    if (!target) {
      draw(current);
      return;
    }
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    let settled = true;
    for (const key of axes) {
      if (current[key] === target[key] && !velocity[key]) continue;
      [current[key], velocity[key]] = advance(current[key], velocity[key], target[key], dt, omega);
      // Stop once residual travel is subpixel, including the velocity tail.
      if (Math.abs(current[key] - target[key]) + Math.abs(velocity[key]) / omega > tolerance[key]) settled = false;
    }
    if (settled || reduced.matches) {
      const done = complete;
      set(target);
      done?.();
    } else {
      draw(current);
      schedule();
    }
  }

  function drag(next: Pose) {
    const now = performance.now();
    if (target) {
      // A new drag starts at its own origin. The distance remaining on an
      // interrupted spring is not part of the user's flick.
      velocity = pose(0, 0, 0, 0);
    } else {
      const dt = clamp(now - last, 4, 80) / 1000;
      const mix = 1 - Math.exp(-dt * 55);
      for (const key of axes) {
        const v = (next[key] - current[key]) / dt;
        velocity[key] += (v - velocity[key]) * mix;
      }
    }
    target = complete = undefined;
    current = next;
    last = now;
    schedule();
  }
  function to(next: Pose, done?: () => void, frequency = 34) {
    if (reduced.matches) {
      set(next);
      done?.();
      return;
    }
    const now = performance.now();
    if (now - last > 90) velocity = pose(0, 0, 0, 0);
    if (!target) last = now;
    target = next;
    complete = done;
    omega = frequency;
    // Even a very fast inward pinch must keep the projected width positive.
    velocity.width = Math.max(velocity.width, -omega * current.width);
    schedule();
  }
  function constrain(key: keyof Pose, next: Pose, frequency: number) {
    const bound = frequency * (next[key] - current[key]);
    velocity[key] = clamp(velocity[key], Math.min(0, bound), Math.max(0, bound));
  }
  function slide(next: Pose, offset: number, speedX: number, done: () => void) {
    const frequency = 36;
    if (!reduced.matches) {
      set({ ...next, x: next.x + offset });
      velocity.x = speedX;
      // A long, fast flick can leave very little travel to the center.
      constrain('x', next, frequency);
    }
    to(next, done, frequency);
  }
  function frameInfo(next: Pose) {
    // Keep the photograph inside the remaining space even on a fast flick.
    const frequency = 34;
    for (const key of ['x', 'y', 'width', 'info'] as const) constrain(key, next, frequency);
    to(next, undefined, frequency);
  }
  function land(next: Pose, done: () => void) {
    // For critical damping, speeds beyond omega * distance cross the goal.
    // Keep the release velocity only as far as the remaining travel allows.
    const frequency = 36;
    constrain('width', next, frequency);
    constrain('info', next, frequency);
    to(next, done, frequency);
  }
  return {
    set, drag, to, slide, land, frameInfo,
    get current() { return { ...current }; },
    get destination() { return target && { ...target }; },
    get speed() { return performance.now() - last > 90 ? pose(0, 0, 0, 0) : velocity; },
  };
}
