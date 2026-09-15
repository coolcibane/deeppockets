import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { useTheme } from '../ThemeProvider';
import type { FontWeight, TypeStep, TypeToken } from '../tokens/typography';

export type TextVariant = TypeToken | 'label' | 'screenHeader';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  /** Overrides the step's weight, e.g. `body` 600 for names (§3.1). */
  weight?: FontWeight;
  color?: string;
  /** Tabular, lining figures — money and counts only (§3.2). */
  numeric?: boolean;
}

export function Text({ variant = 'body', weight, color, numeric = false, style, ...rest }: TextProps) {
  const theme = useTheme();
  const step: TypeStep =
    variant === 'label' ? theme.label : variant === 'screenHeader' ? theme.screenHeader : theme.type[variant];

  return (
    <RNText
      style={[
        {
          fontFamily: theme.fontFamilyForWeight(weight ?? step.weight),
          fontSize: step.fontSize,
          lineHeight: step.lineHeight,
          letterSpacing: step.letterSpacing,
          color: color ?? (variant === 'label' ? theme.color.inkDim : theme.color.ink),
        },
        numeric && { fontVariant: [...theme.numeric.fontVariant] },
        style,
      ]}
      {...rest}
    />
  );
}
