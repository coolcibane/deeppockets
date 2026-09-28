/**
 * The frame all five onboarding steps share.
 *
 * Not `ScreenShell`: §7.1's shell scrolls everything under its header, and
 * §7.19 gives the progress bar to onboarding as a fixed indicator of where the
 * student is. A progress bar that scrolls away is a progress bar you cannot
 * check. So this composes the same parts the shell does — the exported
 * `ScreenHeader`, a scroller in the `space-4` gutter, the docked slot — with
 * the bar pinned between the header and the content. `kitchen-sink.tsx` draws
 * its own scroller under `ScreenHeader` the same way.
 *
 * The forward action lives in the docked slot rather than at the bottom of the
 * content, because it is the one action on every step and it must not need
 * scrolling to reach — the pocket list on step 3 is longer than a phone.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  Checkbox,
  DockedBarSurface,
  OnboardingProgress,
  PocketDisc,
  RowFrame,
  ScreenHeader,
  Text,
  layout,
  useTheme,
  type PocketIconName,
} from '@/theme';

export interface OnboardingShellProps {
  title: string;
  /**
   * How many of the five are behind the student, for §7.19's bar. Null draws
   * no bar: the restore screens before onboarding (§7.26) are not among the
   * five, and a bar at nought would promise steps that never come.
   */
  completed: number | null;
  /** Absent on the first step, where there is nothing to go back to. */
  onBack?: () => void;
  /** One line under the title saying what this step is for. */
  intro?: string;
  children: ReactNode;
  /**
   * The step's one forward action. Absent on the PIN step, where the fourth
   * digit of a matching confirmation is the submit and a button would have
   * nothing left to do.
   */
  action?: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    loadingLabel?: string;
    shakeKey?: number;
  };
  /** Sits above the action, in the docked slot: a count, a total, a refusal. */
  actionNote?: ReactNode;
  /** As `ScreenShell`'s: the content fills the screen, so the PIN keypad can sit low (§7.17). */
  fill?: boolean;
}

/**
 * Scrolls a `y` in the page's content to the top of what is still visible.
 *
 * The page's scroller belongs to the shell, and a step that puts a text field
 * halfway down it cannot get at that scroller to move itself out from under
 * the keyboard. Step 3's picker is the case: the name field is the first of
 * its three controls, and focusing it raises a keyboard over the ten hue
 * swatches and the twenty-eight icon cells underneath — the two things the
 * field's own helper ("Colour, then icon") tells the student to do next.
 *
 * A `KeyboardAvoidingView` would not fix that. It moves the page up by the
 * keyboard's height, which on a control taller than the gap left over just
 * lifts the whole picker and takes the grid off the top instead of the bottom.
 * What the picker needs is to be put *at* the top, and only the scroller can
 * do that.
 *
 * Outside a shell this is a no-op rather than an error: a step is testable on
 * its own, and nothing about a step depends on being scrolled.
 */
const PageScroll = createContext<(y: number) => void>(() => {});

export function usePageScroll() {
  return useContext(PageScroll);
}

export function OnboardingShell({
  title,
  completed,
  onBack,
  intro,
  children,
  action,
  actionNote,
  fill = false,
}: OnboardingShellProps) {
  const theme = useTheme();
  const scroller = useRef<ScrollView>(null);

  /**
   * Where the page has been asked to scroll to, until the keyboard is done.
   *
   * Focus arrives before the keyboard has finished coming up, and until it has
   * there is nowhere to scroll *to*: on Android the window has not resized
   * yet, on iOS the bottom inset has not been applied, and either way the
   * scroller clamps the target to a maximum offset that is about a keyboard
   * too small. So the target is kept and re-applied once the keyboard has
   * settled, which is the point at which it can actually be reached.
   */
  const wanted = useRef<number | null>(null);

  const scrollToY = useCallback((y: number) => {
    wanted.current = y;
    scroller.current?.scrollTo({ y, animated: true });
  }, []);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      if (wanted.current !== null) {
        scroller.current?.scrollTo({ y: wanted.current, animated: true });
      }
    });
    // Dropped on dismiss, so a later keyboard the student raises somewhere
    // else on the step does not drag the page back to the last field.
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      wanted.current = null;
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ flex: 1, backgroundColor: theme.color.background }}
    >
      <ScreenHeader title={title} onBack={onBack} />

      {completed !== null ? (
        <View
          style={{
            paddingHorizontal: theme.spacing.space4,
            paddingBottom: theme.spacing.space4,
          }}
        >
          <OnboardingProgress completed={completed} />
        </View>
      ) : null}

      <ScrollView
        ref={scroller}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.space4,
          paddingBottom: theme.spacing.space8,
          rowGap: theme.spacing.space4,
          ...(fill ? { flexGrow: 1 } : null),
        }}
        keyboardShouldPersistTaps="handled"
        // iOS only, and the half of `usePageScroll` that makes the scroll
        // possible rather than requested: the keyboard floats over the page
        // there instead of resizing the window as Android does, so without
        // the inset the last screenful of content cannot be scrolled to at
        // all. Android needs nothing — Expo's default is `adjustResize`.
        automaticallyAdjustKeyboardInsets
      >
        <PageScroll.Provider value={scrollToY}>
          {intro ? (
            <Text variant="body" color={theme.color.subLine}>
              {intro}
            </Text>
          ) : null}
          {children}
        </PageScroll.Provider>
      </ScrollView>

      {action || actionNote ? (
        <DockedBarSurface
          style={{ rowGap: theme.spacing.space2, paddingVertical: theme.spacing.space3 }}
        >
          {actionNote}
          {action ? (
            <Button
              label={action.label}
              onPress={action.onPress}
              disabled={action.disabled}
              loadingLabel={action.loadingLabel}
              shakeKey={action.shakeKey}
              size="lg"
            />
          ) : null}
        </DockedBarSurface>
      ) : null}
    </SafeAreaView>
  );
}

/**
 * A pocket before it has money: disc, name, one line, and a tick.
 *
 * §7.14's `PocketRow` is the wrong component here and not by a little. It
 * takes a `Pocket` and draws a meter from its figures, and there are no
 * figures yet — the allowance is the *next* step. A zeroed `Pocket` would read
 * as unfunded, health critical, so every suggestion would arrive looking like
 * a pocket already in trouble.
 *
 * So this draws the three things a `PocketTemplate` carries and nothing it
 * would have to invent. It is local to onboarding rather than a primitive
 * because the design system does not specify a template row, and a component
 * in `src/theme` implies a spec that could be pointed at.
 *
 * The whole row is the target, not just the tick, and every row is one whether
 * it is ticked or not. Which way a tap goes is not this row's business: it
 * reports the tap, and `pocketSelection.ts` works out what it means.
 */
export function SuggestionRow({
  name,
  description,
  icon,
  hue,
  essential,
  chosen,
  onToggle,
}: {
  name: string;
  /** Absent for a pocket the student invented — the app has nothing to say about it. */
  description?: string;
  icon: PocketIconName;
  hue: number;
  essential: boolean;
  chosen: boolean;
  onToggle: () => void;
}) {
  const theme = useTheme();

  return (
    <RowFrame
      accessibilityLabel={`${name}.${description ? ` ${description}` : ''}${chosen ? ' Chosen' : ''}`}
      selected={chosen}
      onPress={onToggle}
    >
      {() => (
        <>
          <PocketDisc hue={hue} icon={icon} muted={!chosen} />
          <View style={{ flex: 1, rowGap: theme.spacing.space1 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: layout.inlineGap,
              }}
            >
              <Text variant="body" weight={600} numberOfLines={1} style={{ flexShrink: 1 }}>
                {name}
              </Text>
              {essential ? (
                <Text variant="caption" color={theme.color.inkMute}>
                  ESSENTIAL
                </Text>
              ) : null}
            </View>
            {description ? (
              <Text variant="meta" color={theme.color.subLine}>
                {description}
              </Text>
            ) : null}
          </View>
          <Checkbox
            checked={chosen}
            onChange={onToggle}
            accessibilityLabel={`${chosen ? 'Remove' : 'Add'} ${name}`}
          />
        </>
      )}
    </RowFrame>
  );
}

/**
 * One answer to a questionnaire question.
 *
 * A row rather than a `SegmentedControl`: the answers are sentences, and §7.19
 * gives the segmented control `meta` labels inside a `control-sm` 36 track,
 * which "There is no kitchen" does not fit. Selected is §7.2's selected row —
 * violet-line border on violet-tint — which is the same treatment the pocket
 * rows on the next step use, so "chosen" looks like one thing throughout.
 */
export function ChoiceRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <RowFrame accessibilityLabel={label} selected={selected} onPress={onPress}>
      {() => (
        <>
          <Text variant="body" weight={selected ? 600 : 400} style={{ flex: 1 }}>
            {label}
          </Text>
          <Checkbox checked={selected} onChange={onPress} accessibilityLabel={label} />
        </>
      )}
    </RowFrame>
  );
}
