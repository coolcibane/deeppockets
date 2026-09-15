import Animated from 'react-native-reanimated';

import { useValueChangeAnimation } from '../motion/useValueChange';
import { useTheme } from '../ThemeProvider';
import { formatMoneyParts, spokenMoney, stepBelow, type FontWeight, type TypeToken } from '../tokens/typography';
import { Text } from './Text';

export interface MoneyProps {
  amountCents: number;
  /** Type step of the rand figure. */
  step?: TypeToken;
  weight?: FontWeight;
  /**
   * §3.4. `row`: cents keep the rand size and demote by colour only, so a
   * column shares one decimal axis. `hero`: cents sit one step below.
   */
  centsTreatment?: 'row' | 'hero';
  color?: string;
  centsColor?: string;
}

export function Money({
  amountCents,
  step = 'body',
  weight = 600,
  centsTreatment = 'row',
  color,
  centsColor,
}: MoneyProps) {
  const theme = useTheme();
  const { sign, prefix, rand, cents } = formatMoneyParts(amountCents);
  const isRow = centsTreatment === 'row';

  return (
    <Text variant={step} weight={weight} color={color} numeric accessibilityLabel={spokenMoney(amountCents)}>
      {sign}
      {prefix}
      {rand}
      <Text
        variant={isRow ? step : stepBelow(step)}
        weight={isRow ? weight : undefined}
        color={centsColor ?? theme.color.inkDim}
        numeric
      >
        ,{cents}
      </Text>
    </Text>
  );
}

/** Behaviour 2 (§6.2): the whole figure is one animated node, anchored left so the R stays put. */
export function AnimatedMoney(props: MoneyProps) {
  const { style } = useValueChangeAnimation(props.amountCents);
  return (
    <Animated.View style={[{ alignSelf: 'flex-start' }, style]}>
      <Money {...props} />
    </Animated.View>
  );
}
