/**
 * §6.2's eight behaviours as data: what moves, to where, on which token — and
 * what each one does instead under reduced motion.
 *
 * # Why the behaviours are data
 *
 * Every behaviour has a reduced variant (§6, §8), and a variant that exists
 * only inside a hook cannot be tested: the hooks drive Reanimated, and
 * Reanimated does not load under Node. So each behaviour is decided here, in
 * plain functions of `reduced`, and the hooks only play what these return
 * (`play.ts`). A test can then hold every variant to the doc's words, and a
 * hook cannot quietly grow a second opinion about what reduced motion means.
 *
 * §6's rule for every reduced variant: translate and scale drop out; opacity
 * and duration stay, so nothing becomes invisible or instant enough to miss.
 *
 * Nothing here imports React, React Native or Reanimated.
 */

import {
  component,
  duration,
  press,
  push,
  stagger,
  type SpringName,
} from '../tokens/motionValues';

export type Curve = 'standard' | 'linear';

/** One movement of one value. */
export type Step =
  | { readonly kind: 'jump'; readonly to: number }
  | {
      readonly kind: 'timing';
      readonly to: number;
      readonly duration: number;
      readonly curve: Curve;
      readonly delay?: number;
    }
  | { readonly kind: 'spring'; readonly to: number; readonly spring: SpringName; readonly delay?: number }
  /** To `to` and back, forever: the skeleton's breathing. */
  | { readonly kind: 'pulse'; readonly to: number; readonly duration: number; readonly curve: Curve };

/** Steps played one after another. Empty: the value does not move. */
export type Track = readonly Step[];

/** A whole-screen transition, in the shape a navigator's spec takes. */
export type Transition =
  | { readonly kind: 'timing'; readonly duration: number; readonly curve: Curve }
  | { readonly kind: 'spring'; readonly spring: SpringName };

const jump = (to: number): Step => ({ kind: 'jump', to });

function timed(to: number, ms: number, curve: Curve = 'standard', delay = 0): Step {
  return delay > 0
    ? { kind: 'timing', to, duration: ms, curve, delay }
    : { kind: 'timing', to, duration: ms, curve };
}

function sprung(to: number, spring: SpringName, delay = 0): Step {
  return delay > 0 ? { kind: 'spring', to, spring, delay } : { kind: 'spring', to, spring };
}

// ─── 1 · Error shake ────────────────────────────────────────────────────────

export const SHAKE_KEYFRAMES = [0, -6, 5, -3, 2, 0] as const;

/**
 * `translateX [0, −6, 5, −3, 2, 0]` over `duration.quick` on `ease-linear`.
 * Reduced: no translate; the error line fades in over `duration.quick`.
 */
export function errorShake(reduced: boolean): { translateX: Track; message: Track } {
  if (reduced) return { translateX: [], message: [jump(0), timed(1, duration.quick)] };
  const segment = duration.quick / (SHAKE_KEYFRAMES.length - 1);
  return { translateX: SHAKE_KEYFRAMES.slice(1).map((x) => timed(x, segment, 'linear')), message: [] };
}

// ─── 2 · Value change ───────────────────────────────────────────────────────

/**
 * The figure swaps at frame one, then `scale 0.94 → 1` on `spring.value`;
 * opacity 0.5 → 1 over `duration.quick`. Reduced: the opacity alone.
 */
export function valueChange(reduced: boolean): { opacity: Track; scale: Track } {
  return {
    opacity: [jump(0.5), timed(1, duration.quick)],
    scale: reduced ? [] : [jump(0.94), sprung(1, 'value')],
  };
}

// ─── 3 · Toast ──────────────────────────────────────────────────────────────

/** In on `duration.standard`, out on `duration.quick`: arrivals announce, exits get out of the way. Both variants. */
export function toastPresence(visible: boolean): Track {
  return [timed(visible ? 1 : 0, visible ? duration.standard : duration.quick)];
}

/** How far the toast rises into place, as a share of its own height. Reduced: opacity only, no rise. */
export function toastRise(reduced: boolean): number {
  return reduced ? 0 : 1;
}

/** The drain, on `ease-linear`. Not reduced: "it is information, not decoration". */
export function toastDrain(remainingMs: number): Track {
  return [timed(0, remainingMs, 'linear')];
}

// ─── 4 · Skeleton reveal ────────────────────────────────────────────────────

export const SKELETON_LOW = 0.55;

/** "0 → 900ms pulse … At 900ms the skeleton fades out": the handoff never comes before two pulses. */
export const SKELETON_HANDOFF_MS = component.skeletonPulseMs * 2;

/** Opacity 1 ⇄ 0.55, 450ms each way. Reduced: no pulse — the skeleton holds still. */
export function skeletonPulse(reduced: boolean): Track {
  return reduced
    ? []
    : [{ kind: 'pulse', to: SKELETON_LOW, duration: component.skeletonPulseMs, curve: 'standard' }];
}

/** The content's scale while the skeleton shows. Reduced: no scale, so it waits at 1. */
export function skeletonContentScale(reduced: boolean): number {
  return reduced ? 1 : 0.98;
}

/**
 * The handoff: skeleton out on `duration.quick` while the content comes in on
 * `duration.standard` with `scale 0.98 → 1`, overlapping. Reduced: the same
 * crossfade, no scale.
 */
export function skeletonHandoff(reduced: boolean, waitMs: number): { skeleton: Track; content: Track; scale: Track } {
  return {
    skeleton: [timed(0, duration.quick, 'standard', waitMs)],
    content: [timed(1, duration.standard, 'standard', waitMs)],
    scale: reduced ? [] : [timed(1, duration.standard, 'standard', waitMs)],
  };
}

// ─── 5 · Tab change ─────────────────────────────────────────────────────────

/**
 * Where the one `violet-tint` highlight goes: to the new slot on
 * `spring.glide`, with a small overshoot. Reduced: no travel — it is not
 * drawn, and each slot's own highlight crossfades in place instead
 * (`tabInPlace`).
 */
export function tabGlide(reduced: boolean, toX: number): Track {
  return reduced ? [jump(toX)] : [sprung(toX, 'glide')];
}

/** Whether the gliding highlight is drawn: not under reduced motion, where the in-place copies stand in for it. */
export function tabGliderShown(reduced: boolean): number {
  return reduced ? 0 : 1;
}

/** One slot's in-place highlight. Reduced: crossfades on `duration.quick`. Full: never shown — the glider is. */
export function tabInPlace(reduced: boolean, active: boolean): Track {
  return reduced ? [timed(active ? 1 : 0, duration.quick)] : [jump(0)];
}

/** Glyph and label step 500 → 600 (`ink-dim` → `ink`) on `duration.quick`, in both variants. */
export function tabLabel(active: boolean): Track {
  return [timed(active ? 1 : 0, duration.quick)];
}

/**
 * The screens crossfade on `duration.quick` · `ease-standard` — no slide,
 * because the tabs are peers, not a sequence. Reduced: "screens still crossfade".
 */
export function tabScreens(_reduced: boolean): Transition {
  return { kind: 'timing', duration: duration.quick, curve: 'standard' };
}

// ─── 6 · Page push ──────────────────────────────────────────────────────────

export interface PagePushPlan {
  /** The incoming screen translates in from the right; the outgoing one travels `parallax` of the width. */
  readonly translates: boolean;
  /** The outgoing screen's only depth cue. It applies in both variants. */
  readonly dim: number;
  readonly parallax: number;
  readonly open: Transition;
  readonly close: Transition;
}

const TIMED_PUSH: Transition = { kind: 'timing', duration: duration.standard, curve: 'standard' };

/** A transition played on a value the app stages itself, rather than one a navigator owns. */
export function transitionTo(transition: Transition, to: number): Track {
  return transition.kind === 'spring'
    ? [sprung(to, transition.spring)]
    : [timed(to, transition.duration, transition.curve)];
}

/**
 * `duration.standard` · `ease-standard` · `push.parallax` · `push.dim`.
 * `springs` is Home → pocket, the one push that runs the same geometry on
 * `spring.push`; back from it stays on the timed curve (decided 2026-09-30).
 * Reduced: a crossfade at `duration.standard`, no translate, the dim still
 * applies — for the pocket push too.
 */
export function pagePush(reduced: boolean, { springs = false }: { springs?: boolean } = {}): PagePushPlan {
  return {
    translates: !reduced,
    dim: push.dim,
    parallax: push.parallax,
    open: springs && !reduced ? { kind: 'spring', spring: 'push' } : TIMED_PUSH,
    close: TIMED_PUSH,
  };
}

// ─── 7 · Hero view switch ───────────────────────────────────────────────────

/** "Outgoing rises 10px and fades, incoming rises in from 10px below." */
export const HERO_LINE_RISE = 10;

/** The figure counts from one view's value to the other's on `spring.value`. Reduced: no count. */
export function heroCount(reduced: boolean, to: number): Track {
  return reduced ? [jump(to)] : [sprung(to, 'value')];
}

/**
 * An over-label or sub-line, going (`showing` false) or coming. On
 * `duration.standard` · `ease-standard`. Reduced: nothing moves — the whole
 * hero's crossfade (`heroCrossfade`) carries the change.
 */
export function heroLine(reduced: boolean, showing: boolean): { opacity: Track; translateY: Track } {
  if (reduced) return { opacity: [jump(showing ? 1 : 0)], translateY: [jump(0)] };
  return showing
    ? {
        opacity: [jump(0), timed(1, duration.standard)],
        translateY: [jump(HERO_LINE_RISE), timed(0, duration.standard)],
      }
    : { opacity: [timed(0, duration.standard)], translateY: [timed(-HERO_LINE_RISE, duration.standard)] };
}

/** The meter's gaps opening (or closing) on `spring.glide`. Reduced: no split. */
export function heroGap(reduced: boolean, to: number): Track {
  return reduced ? [jump(to)] : [sprung(to, 'glide')];
}

/**
 * Segment `index` rounding and recolouring, `stagger.segment` after the one
 * before it. The behaviour's own timed token, `duration.standard`, carries
 * it: the gap is the travel, and `spring.glide` is for travel. Reduced: no
 * split.
 */
export function heroSegment(reduced: boolean, index: number, to: number): Track {
  return reduced ? [jump(to)] : [timed(to, duration.standard, 'standard', index * stagger.segment)];
}

/** The view dot, gliding to its place on `spring.glide`. Reduced: no glide. */
export function heroDot(reduced: boolean, toX: number): Track {
  return reduced ? [jump(toX)] : [sprung(toX, 'glide')];
}

/**
 * The meter's own bar and the day segments handing over. Going to Per day the
 * segments take over at once — they start as the bar looks and then split.
 * Coming back, the bar returns once the last segment has merged. Reduced: at
 * once either way, under the whole hero's crossfade.
 */
export function heroBarHandover(
  reduced: boolean,
  showingDays: boolean,
  segments: number,
): { bar: Track; days: Track } {
  if (reduced || showingDays) return { bar: [jump(showingDays ? 0 : 1)], days: [jump(showingDays ? 1 : 0)] };
  const merged = Math.max(0, segments - 1) * stagger.segment + duration.standard;
  return { bar: [timed(1, 0, 'standard', merged)], days: [timed(0, 0, 'standard', merged)] };
}

/** One view of the hero, whole. Reduced: the views crossfade on `duration.standard`. Full: one view, drawn once. */
export function heroCrossfade(reduced: boolean, showing: boolean): Track {
  return reduced ? [timed(showing ? 1 : 0, duration.standard)] : [jump(showing ? 1 : 0)];
}

// ─── 8 · Press ──────────────────────────────────────────────────────────────

/** `press.squash` for a surface this wide: `scaleX 1 + 0.6a`, `scaleY 1 − 1.2a`, half the amount above 240. */
export function squashFor(width: number): { scaleX: number; scaleY: number } {
  const { amount, wideAmount, wideAbove, scaleX, scaleY } = press.squash;
  const a = width > wideAbove ? wideAmount : amount;
  return { scaleX: 1 + scaleX * a, scaleY: 1 - scaleY * a };
}

/** Held: squashes wide and flat on `duration.quick`. Reduced: no scale — the pressed colour alone. */
export function pressIn(reduced: boolean, width: number): { scaleX: Track; scaleY: Track } {
  if (reduced) return { scaleX: [], scaleY: [] };
  const { scaleX, scaleY } = squashFor(width);
  return { scaleX: [timed(scaleX, duration.quick)], scaleY: [timed(scaleY, duration.quick)] };
}

/**
 * Let go. A press that lands stretches tall and settles on `spring.press`,
 * `scaleX` and `scaleY` on separate springs, with one light haptic. A press
 * that does not land — a scroll or a swipe took the touch — goes back on
 * `duration.quick` with neither (decided 2026-09-30). Reduced: no scale; the
 * haptic stays, because it is not motion (decided 2026-09-30).
 */
export function pressOut(reduced: boolean, landed: boolean): { scaleX: Track; scaleY: Track; haptic: boolean } {
  if (reduced) return { scaleX: [], scaleY: [], haptic: landed };
  const back = landed ? sprung(1, 'press') : timed(1, duration.quick);
  return { scaleX: [back], scaleY: [back], haptic: landed };
}

/**
 * Which way one pressable's release goes: `settle(true)` for a press that
 * landed, `settle(false)` for one a scroll or a swipe took. One per
 * pressable, kept for its lifetime; `settle` comes with each release, so it
 * always carries the motion setting of the moment.
 *
 * React Native's Pressability calls `onPressOut` and then `onPress` in the
 * same turn when a held press is let go, but holds `onPressOut` back until
 * 130ms after press-in when the tap was quicker than that — so `onPress` can
 * come before `onPressOut` or after it. One microtask after `onPressOut`, it
 * has either happened or never will, and that is when the release is decided.
 *
 * The release follows whether this press squashed, not whether the control
 * is enabled now: a press can turn its own control off before it is let go (a
 * button whose tap sets it loading), and must not stay squashed.
 */
export function pressRelease() {
  let landed = false;
  let squashed = false;
  // A press that begins before the last one settled takes the scale over, and
  // the last one's release is moot. React Native does this itself for a quick
  // second tap — a new touch cancels the held-back `onPressOut`.
  let press = 0;
  return {
    /** `onPressIn`. `squashes`: whether this press squashed at all. */
    in(squashes: boolean) {
      press += 1;
      landed = false;
      squashed = squashes;
    },
    /** `onPressOut`: let go, or taken by a scroll or a swipe. */
    out(settle: (landed: boolean) => void) {
      if (!squashed) return;
      squashed = false;
      const mine = press;
      queueMicrotask(() => {
        if (mine === press) settle(landed);
      });
    },
    /** `onPress`: the press landed. */
    landed() {
      landed = true;
    },
  };
}

// ─── Header collapse ────────────────────────────────────────────────────────

/** "The compact balance cuts in at the 54% threshold instead of fading." */
export const HEADER_CUT_IN = 0.54;

/** The compact balance's `translateY`, 0 → 3px. */
export const HEADER_BALANCE_DROP = 3;

/**
 * Not timed: one 0→1 scroll progress over `collapse-distance` drives the
 * compact balance. Reduced: it cuts in at 54% instead of fading.
 */
export function compactBalance(progress: number, reduced: boolean): { opacity: number; translateY: number } {
  'worklet';
  const shown = reduced ? (progress >= HEADER_CUT_IN ? 1 : 0) : progress;
  return { opacity: shown, translateY: shown * HEADER_BALANCE_DROP };
}
