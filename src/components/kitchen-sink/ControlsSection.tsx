import { useState } from 'react';
import { View } from 'react-native';

import {
  Avatar,
  Button,
  CapPill,
  Checkbox,
  CircularIconButton,
  DayPicker,
  FilterChip,
  Money,
  OnboardingProgress,
  PIN_LENGTH,
  PinDots,
  PinKeypad,
  RowFrame,
  SegmentedControl,
  Switch,
  SyncPill,
  Text,
  TextField,
  spokenMoney,
  useTheme,
} from '@/theme';

import { Bar, ControlRow, Demo, Section } from './parts';

const DEMO_PIN = '2580';

type Period = 'week' | 'month' | 'term';
const PERIODS = [
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'term', label: 'Term' },
] as const;

function CheckRow({
  label,
  priceCents,
  checked,
  disabled = false,
  onToggle,
}: {
  label: string;
  priceCents: number;
  checked: boolean;
  disabled?: boolean;
  onToggle?: () => void;
}) {
  const theme = useTheme();
  return (
    <RowFrame
      accessibilityLabel={`${label}, ${spokenMoney(priceCents)}`}
      selected={checked && !disabled}
      onPress={disabled ? undefined : onToggle}
    >
      {() => (
        <>
          <Checkbox checked={checked} disabled={disabled} onChange={onToggle} accessibilityLabel={label} />
          <Text weight={600} color={disabled ? theme.color.inkDim : theme.color.ink} style={{ flex: 1 }}>
            {label}
          </Text>
          <Money amountCents={priceCents} color={disabled ? theme.color.inkDim : undefined} />
        </>
      )}
    </RowFrame>
  );
}

function PinDemo() {
  const [digits, setDigits] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  return (
    <>
      <Demo state="Dots · 0 to 4 entered" note="dot 12, gap space-3. Filled ink, empty track.">
        {[0, 1, 2, 3, 4].map((filled) => (
          <PinDots key={filled} filled={filled} />
        ))}
      </Demo>

      <Demo state="Keypad · one key pressed" note="Bare chrome 56 keys on paper, no borders; pressed is sunken at radius-chip, and a real press wobbles (behaviour 8). 248 tall.">
        <PinKeypad forcePressedKey="5" />
      </Demo>

      <Demo
        state={`Try it — every PIN but ${DEMO_PIN} is wrong`}
        note="Wrong PIN: the dots shake, then clear. No red, no copy. The primary stays disabled until four digits are in."
      >
        <PinDots filled={digits.length} shakeKey={shakeKey} onShakeEnd={() => setDigits('')} />
        <PinKeypad
          onDigit={(digit) => setDigits((current) => (current.length < PIN_LENGTH ? current + digit : current))}
          onDelete={() => setDigits((current) => current.slice(0, -1))}
        />
        <Button
          size="lg"
          label="Unlock"
          disabled={digits.length < PIN_LENGTH}
          onPress={() => (digits === DEMO_PIN ? setDigits('') : setShakeKey((key) => key + 1))}
        />
      </Demo>
    </>
  );
}

export function ControlsSection() {
  const theme = useTheme();
  const [chip, setChip] = useState(true);
  const [alerts, setAlerts] = useState(true);
  const [trolley, setTrolley] = useState({ milk: true, bread: false });
  const [period, setPeriod] = useState<Period>('month');
  const [payday, setPayday] = useState<number | undefined>(25);

  return (
    <>
      <Section title="7.12 Filter chip">
        <Demo state="Unselected · selected · disabled · try it">
          <Bar>
            <FilterChip label="Under cap" />
            <FilterChip label="Within 2 km" selected />
            <FilterChip label="On promo" disabled />
            <FilterChip label="Try me" selected={chip} onPress={() => setChip((was) => !was)} />
          </Bar>
        </Demo>
      </Section>

      <Section title="7.15 Switch">
        <Demo state="On">
          <ControlRow>
            <Switch value label="Payday reminder" subLine="The morning your allowance lands" />
          </ControlRow>
        </Demo>
        <Demo state="Off" note="Every off state carries its consequence in the sub-line.">
          <ControlRow>
            <Switch value={false} label="Low-balance alerts" subLine="Off — you will not be told" />
          </ControlRow>
        </Demo>
        <Demo state="Disabled · off">
          <ControlRow>
            <Switch value={false} label="Low-balance alerts" subLine="Turn on notifications first" disabled />
          </ControlRow>
        </Demo>
        <Demo state="Disabled · on" note="The knob stays where the setting is; only the track and label grey.">
          <ControlRow>
            <Switch value label="Payday reminder" subLine="Set by your bursary — you can't turn it off" disabled />
          </ControlRow>
        </Demo>
        <Demo state="Try it" note="Knob and track cross on the same 130ms tick. Reduced: instant.">
          <ControlRow>
            <Switch
              value={alerts}
              onValueChange={setAlerts}
              label="Low-balance alerts"
              subLine={alerts ? 'When a pocket drops under a quarter' : 'Off — you will not be told'}
            />
          </ControlRow>
        </Demo>
      </Section>

      <Section title="7.16 Checkbox">
        <Demo
          state="Unchecked · checked · disabled unchecked · disabled checked"
          note="Circular. A checked row takes the selected treatment and keeps full ink — no strike-through. Disabled rows keep their check but not the selected ground."
        >
          <View style={{ rowGap: theme.spacing.space2 }}>
            <CheckRow label="Bread" priceCents={1799} checked={false} />
            <CheckRow label="Milk" priceCents={3699} checked />
            <CheckRow label="Eggs" priceCents={5499} checked={false} disabled />
            <CheckRow label="Butter" priceCents={4299} checked disabled />
          </View>
        </Demo>
        <Demo state="Try it">
          <View style={{ rowGap: theme.spacing.space2 }}>
            <CheckRow
              label="Milk"
              priceCents={3699}
              checked={trolley.milk}
              onToggle={() => setTrolley((t) => ({ ...t, milk: !t.milk }))}
            />
            <CheckRow
              label="Bread"
              priceCents={1799}
              checked={trolley.bread}
              onToggle={() => setTrolley((t) => ({ ...t, bread: !t.bread }))}
            />
          </View>
        </Demo>
      </Section>

      <Section title="7.17 PIN entry">
        <PinDemo />
      </Section>

      <Section title="7.18 Day picker">
        <Demo state="Nothing chosen" note="1–31, not a calendar. 29–31 are stated in copy, never disabled.">
          <DayPicker />
        </Demo>
        <Demo state="Chosen · try it">
          <DayPicker value={payday} onChange={setPayday} />
        </Demo>
      </Section>

      <Section title="7.19 Assembled from existing tokens">
        <Demo state="Segmented control" note="control-sm 36, so it sits inside a bar ≥ 44.">
          <Bar>
            <View style={{ flex: 1 }}>
              <SegmentedControl segments={PERIODS} value={period} onChange={setPeriod} />
            </View>
          </Bar>
        </Demo>

        <Demo state="Sync pill · synced / offline / syncing">
          <Bar>
            <SyncPill state="synced" label="Synced 14:02" />
            <SyncPill state="offline" label="Offline · 2 h" />
            <SyncPill state="syncing" label="Syncing" />
          </Bar>
        </Demo>

        <Demo state="Onboarding progress · 1, 3 and 5 of 5" note="Forward only.">
          <OnboardingProgress completed={1} />
          <OnboardingProgress completed={3} />
          <OnboardingProgress completed={5} />
        </Demo>

        <Demo
          state="Circular icon button · action / neutral · 36 and 52 · rest and pressed"
          note="Pressed goes one step darker."
        >
          <Bar>
            <CircularIconButton icon="plus" accessibilityLabel="Add" />
            <CircularIconButton icon="plus" accessibilityLabel="Add" forcePressed />
            <CircularIconButton icon="plus" accessibilityLabel="Add" size="lg" />
            <CircularIconButton icon="plus" accessibilityLabel="Add" size="lg" forcePressed />
          </Bar>
          <Bar>
            <CircularIconButton icon="search" accessibilityLabel="Search" tone="neutral" />
            <CircularIconButton icon="search" accessibilityLabel="Search" tone="neutral" forcePressed />
            <CircularIconButton icon="search" accessibilityLabel="Search" tone="neutral" size="lg" />
            <CircularIconButton icon="search" accessibilityLabel="Search" tone="neutral" size="lg" forcePressed />
          </Bar>
        </Demo>

        <Demo state="Avatar · photo / fallback" note="The fallback is a person glyph on sunken — never initials on a hue.">
          <Bar>
            {/*
              A 96px stand-in for a student's photo, drawn from three pocket-ramp
              hues so the demo introduces no colour the system does not have. It
              replaces `icon.png`, which is 784 KB of Expo template artwork that
              this one `require` pulled into every bundle to fill a 52px circle.
            */}
            <Avatar source={require('@/assets/images/avatar-sample.png')} accessibilityLabel="Your photo" />
            <Avatar accessibilityLabel="No photo yet" />
          </Bar>
        </Demo>

        <Demo state="Cap pill · set / unset" note="Docked in the search field's right edge. It sorts and explains; it never blocks or hides a result.">
          <TextField label="Search" value="milk" helper="12 results near Hatfield" trailing={<CapPill capCents={3500} />} />
          <TextField label="Search" value="" placeholder="Milk, bread, airtime…" trailing={<CapPill />} />
        </Demo>
      </Section>
    </>
  );
}
