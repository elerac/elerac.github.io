import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gestures } from '../src/viewer/gestures.ts';
import { photograph } from '../src/photoImages.ts';
import { discardFrame, previewSource, requestImage } from '../src/viewer/images.ts';
import { advance, anchored, dismissWidth, pose, spring, thumbnail } from '../src/viewer/motion.ts';

test('only the viewer includes the zoom candidate, capped on the long edge', () => {
  for (const [width, height, display, zoom] of [
    [3840, 2560, 2560, 3840],
    [3000, 4500, 1706, 2560],
    [1800, 2700, 1706, 1800],
    [960, 640, 960, 960],
    [200, 300, 200, 200],
  ]) {
    const src = { width, height };
    const normal = photograph(src);
    const viewer = photograph(src, 'viewer');
    assert.equal(normal.width, display);
    assert.equal(normal.widths.at(-1), display);
    assert.equal(viewer.width, display);
    assert.equal(viewer.widths.at(-1), zoom);
    assert.deepEqual(viewer.widths, zoom > display ? [...normal.widths, zoom] : normal.widths);
    assert.ok(viewer.widths.every((w, i) => w > (viewer.widths[i - 1] ?? 0)));
  }
});

test('only the current photo requests a small fallback when its thumbnail is unavailable', () => {
  const photo = { srcset: 'small.webp 360w, large.webp 960w' };
  assert.equal(previewSource(photo, 'thumb.avif', true), 'thumb.avif');
  assert.equal(previewSource(photo, 'thumb.avif', false), 'thumb.avif');
  assert.equal(previewSource(photo, '', true), 'small.webp');
  assert.equal(previewSource(photo, '', false), undefined);
});

test('prefetch is promoted on selection and zoom stops requesting above native size', t => {
  globalThis.Image = class {};
  globalThis.devicePixelRatio = 2;
  t.after(() => {
    delete globalThis.Image;
    delete globalThis.devicePixelRatio;
  });
  const photo = { display: 'large.webp', srcset: 'large.webp 960w, full.webp 1800w', maxWidth: 1800 };
  const frame = { image: new Image() };
  const prefetch = requestImage(frame, photo, 480, false);
  assert.equal(prefetch.fetchPriority, 'low');
  assert.equal(requestImage(frame, photo, 480, true), undefined);
  assert.equal(prefetch.fetchPriority, 'high');
  const zoom = requestImage(frame, photo, 1200, true);
  assert.equal(zoom.sizes, '900px');
  assert.equal(zoom.srcset, photo.srcset);
  assert.equal(requestImage(frame, photo, 1800, true), undefined);
  assert.equal(frame.request, zoom);
});

test('discarding a frame cancels only its unfinished off-screen request', t => {
  const image = { remove: t.mock.fn() };
  const request = { complete: false, removeAttribute: t.mock.fn() };
  discardFrame({ image, request });
  assert.deepEqual(request.removeAttribute.mock.calls.map(call => call.arguments[0]), ['src', 'srcset']);
  request.complete = true;
  discardFrame({ image, request });
  discardFrame({ image, request: image });
  assert.equal(request.removeAttribute.mock.callCount(), 2);
  assert.equal(image.remove.mock.callCount(), 3);
});

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} ≠ ${expected}`);
}

test('a letterboxed portrait starts at the painted pixels, not the entire tile', () => {
  const box = { left: 10, top: 120, width: 300, height: 200 };
  assert.deepEqual(thumbnail(box, .75, false, .5, .5), pose(160, 220, 150, 0));
});

test('off-center cover crops map back to all four sides of the reel', () => {
  const box = { left: 15, top: 88, width: 960, height: 540 };
  for (const ratio of [1.5, 2.4]) {
    const p = thumbnail(box, ratio, true, .35, .91);
    const height = p.width / ratio;
    near(p.x - p.width * (.5 - p.left / 100), box.left);
    near(p.x + p.width * (.5 - p.right / 100), box.left + box.width);
    near(p.y - height * (.5 - p.top / 100), box.top);
    near(p.y + height * (.5 - p.bottom / 100), box.top + box.height);
    if (ratio === 1.5) near(p.top * height / 100, (height - box.height) * .91);
  }
});

test('cursor zoom and translating pinch preserve the touched image point', () => {
  const p = pose(230, 410, 380);
  for (const [dx, dy] of [[0, 0], [-14, 20]]) {
    const q = anchored(p, 760, 125, 510, dx, dy);
    near((125 + dx - q.x) / q.width, (125 - p.x) / p.width);
    near((510 + dy - q.y) / q.width, (510 - p.y) / p.width);
  }
});

test('spring preserves release velocity at reversal and is independent of refresh rate', () => {
  const [x, v] = advance(100, 850, 600, .06, 22);
  const [reversed, speed] = advance(x, v, 100, 0, 22);
  near(reversed, x);
  near(speed, v);
  assert.ok(advance(x, v, 100, .001, 22)[0] > x);
  for (const fps of [60, 120]) {
    let state = [x, v];
    for (let i = 0; i < fps / 4; i++) state = advance(...state, 100, 1 / fps, 22);
    const expected = advance(x, v, 100, .25, 22);
    near(state[0], expected[0]);
    near(state[1], expected[1]);
  }
  near(advance(x, v, 100, 2, 22)[0], 100);
});

test('shrinking leaves travel to each Photostream tile even on a deep pinch', () => {
  for (const tile of [84, 149, 192, 368, 390]) {
    let previous = 390;
    for (let requested = 389; requested >= 0; requested--) {
      const width = dismissWidth(390, tile, requested);
      assert.ok(width <= previous && width >= tile);
      previous = width;
    }
    if (tile < 390) assert.ok(previous > tile);
  }
});

function mockFrames(t) {
  const frames = new Map();
  let id = 0;
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.requestAnimationFrame = cb => { frames.set(++id, cb); return id; };
  globalThis.cancelAnimationFrame = key => frames.delete(key);
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
    delete globalThis.matchMedia;
  });
  function tick(ms) {
    time = ms;
    assert.equal(frames.size, 1);
    const [[key, callback]] = frames;
    frames.delete(key);
    callback(time);
  }

  return { frames, tick, get id() { return id; }, set time(ms) { time = ms; } };
}

test('fast slides in either direction stop at the center without revealing another frame', t => {
  const clock = mockFrames(t);
  const base = pose(195, 422, 390);
  let time = 0;
  for (const direction of [-1, 1]) {
    const offsets = [];
    const motion = spring(p => offsets.push(direction * (p.x - base.x)));
    let done = 0;
    motion.slide(base, direction * 66, -direction * 6500, () => done++);
    for (let i = 0; motion.destination && i < 60; i++) clock.tick(time += 8);
    assert.equal(done, 1);
    assert.equal(motion.current.x, base.x);
    assert.ok(offsets.every((x, i) => x >= 0 && (!i || x <= offsets[i - 1])));
  }
});

test('reduced motion finishes a running slide once and skips the next transition', t => {
  const clock = mockFrames(t);
  const reduced = { matches: false };
  globalThis.matchMedia = () => reduced;
  const base = pose(195, 422, 390);
  const positions = [];
  const motion = spring(p => positions.push(p.x));
  let done = 0;
  motion.slide(base, 406, 0, () => done++);
  reduced.matches = true;
  clock.tick(8);
  motion.slide(base, -406, 0, () => done++);
  assert.deepEqual(positions, [601, 195, 195]);
  assert.equal(done, 2);
  assert.equal(clock.frames.size, 0);
});

function touchViewer(t) {
  const clock = mockFrames(t);
  const canvas = new EventTarget();
  canvas.setPointerCapture = () => {};
  const fit = () => pose(195, 422, 390);
  const motion = spring(() => {});
  motion.set(fit());
  const slide = t.mock.fn();
  const dismiss = t.mock.fn();
  const settle = (p, direct) => direct ? motion.set(p) : motion.to(p);
  gestures(canvas, {
    motion, fit, settle, slide, dismiss, grip: new EventTarget(),
    active: () => true, canMove: () => true, infoOpen: () => false,
    origin: () => pose(100, 400, 140, 0), limit: p => p, toggleControls() {},
  });
  function touch(type, id, x) {
    canvas.dispatchEvent(Object.assign(new Event(type), {
      pointerType: 'touch', pointerId: id, button: 0, clientX: x, clientY: 422,
    }));
  }
  return { clock, canvas, motion, fit, slide, dismiss, touch };
}

test('a small drag interrupting a slide does not inherit its flick velocity', t => {
  const { clock, motion, fit, slide, touch } = touchViewer(t);
  motion.slide(fit(), 406, 0, () => assert.fail('interrupted slide'));
  clock.tick(64);
  touch('pointerdown', 1, 200);
  touch('pointermove', 1, 188);
  touch('pointerup', 1, 188);
  clock.tick(600);
  assert.equal(slide.mock.callCount(), 0);
  assert.deepEqual(motion.current, fit());
});

test('losing either finger cancels the pinch without dismissing or resetting a later zoom', t => {
  const { clock, motion, fit, dismiss, touch } = touchViewer(t);
  let time = 0;
  for (const type of ['pointercancel', 'lostpointercapture']) {
    touch('pointerdown', 1, 50);
    touch('pointerdown', 2, 350);
    touch('pointermove', 2, 200);
    assert.ok(motion.current.width < fit().width);
    touch(type, 1, 50);
    touch('pointerup', 2, 200);
    clock.tick(time += 500);
    assert.deepEqual(motion.current, fit());
    assert.equal(dismiss.mock.callCount(), 0);
  }
  const zoom = { ...fit(), width: 780 };
  motion.set(zoom);
  touch('pointerdown', 1, 100);
  touch('pointercancel', 1, 100);
  assert.equal(motion.destination, undefined);
  assert.deepEqual(motion.current, zoom);
});

test('tapping during a wheel shrink returns the photograph to full opacity', t => {
  const { clock, canvas, motion, fit, touch } = touchViewer(t);
  globalThis.window = { setTimeout };
  t.after(() => { delete globalThis.window; });
  canvas.dispatchEvent(Object.assign(new Event('wheel'), {
    clientX: 195, clientY: 422, deltaY: 30, deltaMode: 0,
  }));
  assert.ok(motion.current.opacity < 1);
  touch('pointerdown', 1, 100);
  touch('pointerup', 1, 100);
  clock.tick(500);
  assert.deepEqual(motion.current, fit());
});

test('continuous input shares one frame and cannot starve a running spring', t => {
  const clock = mockFrames(t);
  const { frames, tick } = clock;
  const drawn = [];
  const motion = spring(p => drawn.push(p.width));
  motion.set(pose(0, 0, 100));
  motion.to(pose(0, 0, 150), () => assert.fail('stale completion'));
  for (let time = 1; time <= 15; time++) {
    clock.time = time;
    motion.to(pose(0, 0, 200));
  }
  assert.equal(clock.id, 1);
  tick(16);
  near(drawn.at(-1), advance(100, 0, 200, .016, 34)[0]);

  for (let time = 17; time < 32; time++) {
    clock.time = time;
    motion.drag(pose(0, 0, 200 + time));
  }
  tick(32);
  assert.equal(drawn.length, 3);
  assert.equal(drawn.at(-1), 231);
  assert.equal(frames.size, 0);

  let done = 0;
  motion.to(pose(0, 0, 100), () => done++);
  tick(500);
  assert.equal(drawn.at(-1), 100);
  assert.equal(done, 1);
  assert.equal(frames.size, 0);
});

test('a fast release never shrinks past the thumbnail before landing', t => {
  const clock = mockFrames(t);
  const widths = [];
  const motion = spring(p => widths.push(p.width));
  motion.set(pose(195, 422, 390));
  clock.time = 16;
  motion.drag(pose(195, 300, 211, .2));
  clock.tick(17);
  assert.ok(motion.speed.width < -1000);
  let finished = false;
  const tile = pose(98, 190, 192, 0);
  motion.land(tile, () => { finished = true; });
  for (let ms = 25; !finished && ms <= 500; ms += 8) clock.tick(ms);
  assert.ok(finished);
  assert.deepEqual(motion.current, tile);
  assert.ok(widths.every((w, i) => i === 0 || w <= widths[i - 1]));
});

test('photo and info panel settle together without overshooting after a flick', t => {
  const clock = mockFrames(t);
  const start = pose(195, 422, 390);
  const end = pose(195, 297, 300, 1, 1);
  const motion = spring(p => {
    assert.ok(p.info >= 0 && p.info <= 1);
    near(p.y, 422 - 125 * p.info);
    near(p.width, 390 - 90 * p.info);
  });
  motion.set(start);
  clock.time = 8;
  motion.drag(pose(195, 322, 318, 1, .8));
  motion.frameInfo(end);
  for (let time = 16; motion.destination && time <= 500; time += 8) clock.tick(time);
  assert.deepEqual(motion.current, end);
  near(anchored(end, 600, 150, 180).info, 1);
  motion.frameInfo(start);
  clock.tick(1000);
  assert.deepEqual(motion.current, start);
});
