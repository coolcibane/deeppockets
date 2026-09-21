import { View } from 'react-native';

import {
  DEFAULT_POCKET_HUE,
  HEALTH_GLYPH,
  HEALTH_WORD,
  Icon,
  Meter,
  Money,
  NavGlyph,
  POCKET_IDENTITY,
  PocketDisc,
  Text,
  pocketIdentity,
  pocketRamp,
  useTheme,
  type Health,
  type TypeToken,
} from '@/theme';

import { Demo, Section, Wrap } from './parts';

const STEPS: TypeToken[] = ['display', 'figure', 'figureSm', 'title', 'heading', 'body', 'meta', 'micro', 'caption'];
const HEALTHS: Health[] = ['healthy', 'caution', 'warning', 'critical'];

export function FoundationsSection() {
  const theme = useTheme();

  return (
    <Section title="Foundations">
      <Demo state="Type scale (§3.1)" note="Nine steps, Archivo 400/500/600. There is no 17px step.">
        {STEPS.map((step) => (
          <Text key={step} variant={step}>
            {step} · {theme.type[step].fontSize}/{theme.type[step].lineHeight}
          </Text>
        ))}
        <Text variant="label">label — meta 600 ink-dim</Text>
        <Text variant="screenHeader">Screen header — body 600</Text>
      </Demo>

      <Demo
        state="Money (§3.3, §3.4)"
        note="Row: cents keep the rand size and demote by colour, so a column shares one decimal axis. Hero: cents one step down."
      >
        <View style={{ alignItems: 'flex-end' }}>
          <Money amountCents={200000} />
          <Money amountCents={2105} />
        </View>
        <Money amountCents={218460} step="figure" centsTreatment="hero" />
        <Money amountCents={218460} step="body" centsTreatment="hero" />
        <Money amountCents={-5000} />
      </Demo>

      <Demo state="Pocket ramp (§2.5, §2.6)" note="Identity only — a hue never encodes status.">
        <Wrap>
          {pocketRamp.light.map(({ token }, hue) => (
            <View key={token} style={{ alignItems: 'center', rowGap: theme.spacing.space1 }}>
              <PocketDisc hue={hue} icon={pocketIdentity(hue).icon} />
              <Text variant="meta" color={theme.color.inkMute}>
                {hue === DEFAULT_POCKET_HUE ? `${token} (default)` : token}
              </Text>
            </View>
          ))}
        </Wrap>
      </Demo>

      <Demo state="Identity contract, 0–27 (§7.14)" note="Frozen, append-only. Index 28 takes the next hue by modulo.">
        <Wrap>
          {POCKET_IDENTITY.map((icon, index) => (
            <PocketDisc key={icon} hue={pocketIdentity(index).hue} icon={icon} />
          ))}
        </Wrap>
      </Demo>

      <Demo
        state="Two glyph systems (§4.3)"
        note="The same four objects. Identity: Lucide outline on a hue disc. Navigation: Phosphor fill on no ground. When both are on screen they must never read as the same thing."
      >
        <Wrap>
          <PocketDisc hue={pocketIdentity(13).hue} icon="house" />
          <PocketDisc hue={pocketIdentity(0).hue} icon="shopping-basket" />
          <PocketDisc hue={pocketIdentity(11).hue} icon="pencil" />
          <PocketDisc hue={pocketIdentity(12).hue} icon="graduation-cap" />
        </Wrap>
        <Wrap>
          <NavGlyph name="house" size="lg" color={theme.color.violet} />
          <NavGlyph name="basket" size="lg" color={theme.color.inkDim} />
          <NavGlyph name="pencil-simple" size="lg" color={theme.color.inkDim} />
          <NavGlyph name="graduation-cap" size="lg" color={theme.color.inkDim} />
        </Wrap>
      </Demo>

      <Demo state="Health (§2.4, §8)" note="Hue, pattern and a word or glyph: desaturate the bars and they still rank.">
        {HEALTHS.map((health) => (
          <View key={health} style={{ rowGap: theme.spacing.space1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space1 }}>
              <Icon name={HEALTH_GLYPH[health]} size="sm" color={theme.color[health]} />
              <Text variant="meta">{HEALTH_WORD[health]}</Text>
            </View>
            <Meter level={0.6} health={health} over={health === 'critical'} />
          </View>
        ))}
      </Demo>

      <Demo
        state="Fill rules (§7.14)"
        note="Zero draws nothing. Any non-zero level draws at least 12px. The two ways a pocket ends both fill the whole track: spent out is solid, overspent is hatched. An empty critical track belongs to nothing — a pocket that was never funded draws no meter at all."
      >
        <Text variant="meta">Zero</Text>
        <Meter level={0} health="healthy" />
        <Text variant="meta">1% — drawn at min-fill</Text>
        <Meter level={0.01} health="warning" />
        <Text variant="meta">Full</Text>
        <Meter level={1} health="healthy" />
        <Text variant="meta">Spent to zero — solid</Text>
        <Meter level={0} health="critical" spentOut />
        <Text variant="meta">Over — hatched</Text>
        <Meter level={1} health="critical" over />
      </Demo>
    </Section>
  );
}
