import { describe, expect, it } from 'vitest';

import { component, duration, push, stagger } from '../tokens/motionValues';
import {
  HEADER_CUT_IN,
  HERO_LINE_RISE,
  SHAKE_KEYFRAMES,
  SKELETON_HANDOFF_MS,
  SKELETON_LOW,
  compactBalance,
  errorShake,
  heroBarHandover,
  heroCount,
  heroCrossfade,
  heroDot,
  heroGap,
  heroLine,
  heroSegment,
  pagePush,
  pressIn,
  pressOut,
  pressRelease,
  skeletonContentScale,
  skeletonHandoff,
  skeletonPulse,
  squashFor,
  tabGlide,
  tabGliderShown,
  tabInPlace,
  tabLabel,
  tabScreens,
  toastDrain,
  toastPresence,
  toastRise,
  transitionTo,
  valueChange,
  type Step,
  type Track,
} from './plans';

const springsIn = (track: Track) => track.flatMap((step) => (step.kind === 'spring' ? [step.spring] : []));
const last = (track: Track): Step => track[track.length - 1];

/**
 * §6: "Under reduce-motion, translate and scale drop out; opacity and
 * duration stay." So a reduced track may only jump, or fade on a timed curve;
 * it never springs and never travels.
 */
function expectStill(track: Track) {
  expect(springsIn(track)).toEqual([]);
  for (const step of track) expect(step.kind === 'jump' || step.kind === 'timing').toBe(true);
}

describe('1 · error shake', () => {
  it('walks translateX [0, −6, 5, −3, 2, 0] over duration.quick on ease-linear, and nothing else', () => {
    const { translateX, message } = errorShake(false);
    expect(translateX.map((step) => step.kind === 'timing' && step.to)).toEqual(SHAKE_KEYFRAMES.slice(1));
    expect(translateX.every((step) => step.kind === 'timing' && step.curve === 'linear')).toBe(true);
    const total = translateX.reduce((sum, step) => sum + (step.kind === 'timing' ? step.duration : 0), 0);
    expect(total).toBe(duration.quick);
    expect(message).toEqual([]);
  });

  it('reduced: no translate; the error line fades in over duration.quick', () => {
    const { translateX, message } = errorShake(true);
    expect(translateX).toEqual([]);
    expect(message).toEqual([
      { kind: 'jump', to: 0 },
      { kind: 'timing', to: 1, duration: duration.quick, curve: 'standard' },
    ]);
  });
});

describe('2 · value change', () => {
  it('scales 0.94 → 1 on spring.value and fades 0.5 → 1 over duration.quick', () => {
    const { opacity, scale } = valueChange(false);
    expect(scale).toEqual([
      { kind: 'jump', to: 0.94 },
      { kind: 'spring', to: 1, spring: 'value' },
    ]);
    expect(opacity).toEqual([
      { kind: 'jump', to: 0.5 },
      { kind: 'timing', to: 1, duration: duration.quick, curve: 'standard' },
    ]);
  });

  it('reduced: the same fade, no scale', () => {
    const { opacity, scale } = valueChange(true);
    expect(scale).toEqual([]);
    expect(opacity).toEqual(valueChange(false).opacity);
  });
});

describe('3 · toast', () => {
  it('comes in on duration.standard and goes on duration.quick, in both variants', () => {
    expect(last(toastPresence(true))).toMatchObject({ to: 1, duration: duration.standard });
    expect(last(toastPresence(false))).toMatchObject({ to: 0, duration: duration.quick });
  });

  it('rises its own height into place; reduced: no rise', () => {
    expect(toastRise(false)).toBe(1);
    expect(toastRise(true)).toBe(0);
  });

  it('drains linearly whatever the motion setting, because the drain is information', () => {
    expect(toastDrain(component.undoDwellMs)).toEqual([
      { kind: 'timing', to: 0, duration: component.undoDwellMs, curve: 'linear' },
    ]);
  });
});

describe('4 · skeleton reveal', () => {
  it('pulses 1 ⇄ 0.55 every 450ms, and hands off at 900ms', () => {
    expect(skeletonPulse(false)).toEqual([
      { kind: 'pulse', to: SKELETON_LOW, duration: component.skeletonPulseMs, curve: 'standard' },
    ]);
    expect(SKELETON_HANDOFF_MS).toBe(900);
  });

  it('fades the skeleton out on quick while the content comes in on standard with scale 0.98 → 1', () => {
    expect(skeletonContentScale(false)).toBe(0.98);
    const { skeleton, content, scale } = skeletonHandoff(false, 120);
    expect(skeleton).toEqual([{ kind: 'timing', to: 0, duration: duration.quick, curve: 'standard', delay: 120 }]);
    expect(content).toEqual([{ kind: 'timing', to: 1, duration: duration.standard, curve: 'standard', delay: 120 }]);
    expect(scale).toEqual(content);
  });

  it('reduced: no pulse, no scale — it holds still, then crossfades', () => {
    expect(skeletonPulse(true)).toEqual([]);
    expect(skeletonContentScale(true)).toBe(1);
    const { skeleton, content, scale } = skeletonHandoff(true, 0);
    expect(scale).toEqual([]);
    expect(skeleton).toEqual(skeletonHandoff(false, 0).skeleton);
    expect(content).toEqual(skeletonHandoff(false, 0).content);
  });
});

describe('5 · tab change', () => {
  it('glides one highlight to the new slot on spring.glide', () => {
    expect(tabGlide(false, 144)).toEqual([{ kind: 'spring', to: 144, spring: 'glide' }]);
    expect(tabGliderShown(false)).toBe(1);
    expect(tabInPlace(false, true)).toEqual([{ kind: 'jump', to: 0 }]);
  });

  it('reduced: no travel — the glider is not drawn and the highlight crossfades in place on duration.quick', () => {
    expect(tabGlide(true, 144)).toEqual([{ kind: 'jump', to: 144 }]);
    expect(tabGliderShown(true)).toBe(0);
    expect(tabInPlace(true, true)).toEqual([{ kind: 'timing', to: 1, duration: duration.quick, curve: 'standard' }]);
    expect(tabInPlace(true, false)).toEqual([{ kind: 'timing', to: 0, duration: duration.quick, curve: 'standard' }]);
  });

  it('steps glyph and label weight on duration.quick either way', () => {
    expect(tabLabel(true)).toEqual([{ kind: 'timing', to: 1, duration: duration.quick, curve: 'standard' }]);
    expect(tabLabel(false)).toEqual([{ kind: 'timing', to: 0, duration: duration.quick, curve: 'standard' }]);
  });

  it('crossfades the screens on duration.quick · ease-standard, reduced too', () => {
    const fade = { kind: 'timing', duration: duration.quick, curve: 'standard' };
    expect(tabScreens(false)).toEqual(fade);
    expect(tabScreens(true)).toEqual(fade);
  });
});

describe('6 · page push', () => {
  it('translates, parallaxes 0.30 and dims 0.72 on duration.standard, both ways', () => {
    const plan = pagePush(false);
    expect(plan).toMatchObject({ translates: true, dim: push.dim, parallax: push.parallax });
    expect(plan.open).toEqual({ kind: 'timing', duration: duration.standard, curve: 'standard' });
    expect(plan.close).toEqual(plan.open);
  });

  it('Home → pocket opens on spring.push, and comes back on the timed curve', () => {
    const plan = pagePush(false, { springs: true });
    expect(plan.open).toEqual({ kind: 'spring', spring: 'push' });
    expect(plan.close).toEqual(pagePush(false).close);
    expect(transitionTo(plan.open, 1)).toEqual([{ kind: 'spring', to: 1, spring: 'push' }]);
  });

  it('reduced: a crossfade at duration.standard, no translate, the dim still applies — for the pocket push too', () => {
    for (const springs of [false, true]) {
      const plan = pagePush(true, { springs });
      expect(plan.translates).toBe(false);
      expect(plan.dim).toBe(push.dim);
      expect(plan.open).toEqual({ kind: 'timing', duration: duration.standard, curve: 'standard' });
      expect(plan.close).toEqual(plan.open);
    }
  });
});

describe('7 · hero view switch', () => {
  it('counts on spring.value, splits on spring.glide, glides the dot, staggers the segments 30ms', () => {
    expect(heroCount(false, 24273)).toEqual([{ kind: 'spring', to: 24273, spring: 'value' }]);
    expect(heroGap(false, 4)).toEqual([{ kind: 'spring', to: 4, spring: 'glide' }]);
    expect(heroDot(false, 10)).toEqual([{ kind: 'spring', to: 10, spring: 'glide' }]);
    expect(heroSegment(false, 0, 1)).toEqual([{ kind: 'timing', to: 1, duration: duration.standard, curve: 'standard' }]);
    expect(heroSegment(false, 3, 1)).toEqual([
      { kind: 'timing', to: 1, duration: duration.standard, curve: 'standard', delay: 3 * stagger.segment },
    ]);
  });

  it('swaps the over-label and sub-line on duration.standard: outgoing rises 10 and fades, incoming rises in from 10 below', () => {
    const going = heroLine(false, false);
    expect(going.opacity).toEqual([{ kind: 'timing', to: 0, duration: duration.standard, curve: 'standard' }]);
    expect(going.translateY).toEqual([{ kind: 'timing', to: -HERO_LINE_RISE, duration: duration.standard, curve: 'standard' }]);
    const coming = heroLine(false, true);
    expect(coming.translateY).toEqual([
      { kind: 'jump', to: HERO_LINE_RISE },
      { kind: 'timing', to: 0, duration: duration.standard, curve: 'standard' },
    ]);
    expect(last(coming.opacity)).toEqual({ kind: 'timing', to: 1, duration: duration.standard, curve: 'standard' });
    expect(HERO_LINE_RISE).toBe(10);
  });

  it('hands the bar to the day segments at once, and takes it back once the last segment has merged', () => {
    expect(heroBarHandover(false, true, 35)).toEqual({ bar: [{ kind: 'jump', to: 0 }], days: [{ kind: 'jump', to: 1 }] });
    const merged = 34 * stagger.segment + duration.standard;
    expect(heroBarHandover(false, false, 35)).toEqual({
      bar: [{ kind: 'timing', to: 1, duration: 0, curve: 'standard', delay: merged }],
      days: [{ kind: 'timing', to: 0, duration: 0, curve: 'standard', delay: merged }],
    });
  });

  it('reduced: the whole hero crossfades on duration.standard — no count, no split, no glide', () => {
    expect(heroCrossfade(true, true)).toEqual([{ kind: 'timing', to: 1, duration: duration.standard, curve: 'standard' }]);
    expect(heroCrossfade(true, false)).toEqual([{ kind: 'timing', to: 0, duration: duration.standard, curve: 'standard' }]);
    expect(heroCount(true, 24273)).toEqual([{ kind: 'jump', to: 24273 }]);
    expect(heroGap(true, 4)).toEqual([{ kind: 'jump', to: 4 }]);
    expect(heroDot(true, 10)).toEqual([{ kind: 'jump', to: 10 }]);
    expect(heroSegment(true, 3, 1)).toEqual([{ kind: 'jump', to: 1 }]);
    expect(heroLine(true, true)).toEqual({ opacity: [{ kind: 'jump', to: 1 }], translateY: [{ kind: 'jump', to: 0 }] });
    expect(heroLine(true, false)).toEqual({ opacity: [{ kind: 'jump', to: 0 }], translateY: [{ kind: 'jump', to: 0 }] });
    expect(heroBarHandover(true, false, 35)).toEqual({ bar: [{ kind: 'jump', to: 1 }], days: [{ kind: 'jump', to: 0 }] });
  });
});

describe('8 · press', () => {
  it('squashes wide and flat by press.squash: scaleX 1 + 0.6a, scaleY 1 − 1.2a, half above 240', () => {
    const narrow = squashFor(104);
    expect(narrow.scaleX).toBeCloseTo(1.03, 10);
    expect(narrow.scaleY).toBeCloseTo(0.94, 10);
    expect(squashFor(240)).toEqual(narrow);
    const wide = squashFor(328);
    expect(wide.scaleX).toBeCloseTo(1.015, 10);
    expect(wide.scaleY).toBeCloseTo(0.97, 10);
  });

  it('squashes on duration.quick while held', () => {
    const { scaleX, scaleY } = pressIn(false, 104);
    expect(scaleX).toEqual([{ kind: 'timing', to: squashFor(104).scaleX, duration: duration.quick, curve: 'standard' }]);
    expect(scaleY).toEqual([{ kind: 'timing', to: squashFor(104).scaleY, duration: duration.quick, curve: 'standard' }]);
  });

  it('a press that lands settles on spring.press, each axis on its own spring, with the haptic', () => {
    const { scaleX, scaleY, haptic } = pressOut(false, true);
    expect(scaleX).toEqual([{ kind: 'spring', to: 1, spring: 'press' }]);
    expect(scaleY).toEqual([{ kind: 'spring', to: 1, spring: 'press' }]);
    expect(haptic).toBe(true);
  });

  it('a press a scroll or swipe took goes back on duration.quick, no wobble and no haptic', () => {
    const { scaleX, scaleY, haptic } = pressOut(false, false);
    expect(scaleX).toEqual([{ kind: 'timing', to: 1, duration: duration.quick, curve: 'standard' }]);
    expect(scaleY).toEqual(scaleX);
    expect(haptic).toBe(false);
  });

  it('reduced: no scale, the pressed colour alone — and the haptic stays, because it is not motion', () => {
    expect(pressIn(true, 104)).toEqual({ scaleX: [], scaleY: [] });
    expect(pressOut(true, true)).toEqual({ scaleX: [], scaleY: [], haptic: true });
    expect(pressOut(true, false)).toEqual({ scaleX: [], scaleY: [], haptic: false });
  });
});

describe('8 · press — which way a release goes', () => {
  const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

  function tracked() {
    const settled: boolean[] = [];
    const tracker = pressRelease();
    const settle = (landed: boolean) => settled.push(landed);
    return {
      settled,
      release: { in: tracker.in, landed: tracker.landed, out: () => tracker.out(settle) },
    };
  }

  it('a held press let go: onPressOut, then onPress in the same turn — it landed', async () => {
    const { settled, release } = tracked();
    release.in(true);
    release.out();
    release.landed();
    await flush();
    expect(settled).toEqual([true]);
  });

  it('a tap quicker than 130ms: onPress first, onPressOut later — it landed', async () => {
    const { settled, release } = tracked();
    release.in(true);
    release.landed();
    release.out();
    await flush();
    expect(settled).toEqual([true]);
  });

  it('a press a scroll or a swipe took: onPressOut and no onPress — it did not land', async () => {
    const { settled, release } = tracked();
    release.in(true);
    release.out();
    await flush();
    expect(settled).toEqual([false]);
  });

  it('a landed press does not make the next one land', async () => {
    const { settled, release } = tracked();
    release.in(true);
    release.landed();
    release.out();
    await flush();
    release.in(true);
    release.out();
    await flush();
    expect(settled).toEqual([true, false]);
  });

  it('a press that begins before the last one settled takes over, and only it settles', async () => {
    const { settled, release } = tracked();
    release.in(true);
    release.landed();
    release.out();
    release.in(true);
    release.out();
    await flush();
    expect(settled).toEqual([false]);
  });

  it('a press that did not squash — reduced, or a disabled control — has nothing to settle', async () => {
    const { settled, release } = tracked();
    release.in(false);
    release.out();
    release.landed();
    await flush();
    expect(settled).toEqual([]);
  });

  it('settles once, however many times onPressOut arrives', async () => {
    const { settled, release } = tracked();
    release.in(true);
    release.out();
    release.out();
    await flush();
    expect(settled).toEqual([false]);
  });
});

describe('header collapse', () => {
  it('fades the compact balance in with the scroll and drops it 3px', () => {
    expect(compactBalance(0, false)).toEqual({ opacity: 0, translateY: 0 });
    expect(compactBalance(0.5, false)).toEqual({ opacity: 0.5, translateY: 1.5 });
    expect(compactBalance(1, false)).toEqual({ opacity: 1, translateY: 3 });
  });

  it('reduced: cuts in at 54% instead of fading', () => {
    expect(compactBalance(HEADER_CUT_IN - 0.01, true).opacity).toBe(0);
    expect(compactBalance(HEADER_CUT_IN, true).opacity).toBe(1);
  });
});

describe('every reduced variant', () => {
  it('never springs and never travels', () => {
    const tracks: Track[] = [
      ...Object.values(errorShake(true)),
      ...Object.values(valueChange(true)),
      skeletonPulse(true),
      ...Object.values(skeletonHandoff(true, 0)),
      tabGlide(true, 100),
      tabInPlace(true, true),
      transitionTo(pagePush(true, { springs: true }).open, 1),
      heroCount(true, 100),
      ...Object.values(heroLine(true, true)),
      heroGap(true, 4),
      heroSegment(true, 5, 1),
      heroDot(true, 10),
      heroCrossfade(true, true),
      pressIn(true, 104).scaleX,
      pressIn(true, 104).scaleY,
      pressOut(true, true).scaleX,
      pressOut(true, true).scaleY,
    ];
    for (const track of tracks) expectStill(track);
  });
});
