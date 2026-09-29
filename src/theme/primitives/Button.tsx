import { useEffect, useRef } from 'react';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { layout } from '../derived';
import { useContinuousRotation } from '../motion/useContinuousRotation';
import { useErrorShake } from '../motion/useErrorShake';
import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET, strokeWidthForGlyphSize } from '../tokens/size';
import { GLYPH_PX } from './Icon';
import { Press } from './Press';
import { Surface } from './Surface';
import { Text } from './Text';

export type ButtonTier = 'primary' | 'secondary' | 'quiet';
export type ButtonSize = 'lg' | 'md' | 'sm';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  tier?: ButtonTier;
  /** lg 52, md 44; sm 36 only inside a row or bar ≥ 44 (§4.3). */
  size?: ButtonSize;
  /** Stays in place, greyed; a press shakes instead of firing (§6.2 behaviour 1). */
  disabled?: boolean;
  /** Primary only. The present-tense label ("Moving…"); setting it is the loading state. */
  loadingLabel?: string;
  /** Quiet only: the destructive/override treatment in critical ink. There is no filled red button. */
  critical?: boolean;
  /** Change to shake, e.g. when the screen rejects a submit. */
  shakeKey?: number;
  forcePressed?: boolean;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  tier = 'primary',
  size = 'md',
  disabled = false,
  loadingLabel,
  critical = false,
  shakeKey,
  forcePressed = false,
  accessibilityLabel,
}: ButtonProps) {
  const theme = useTheme();
  const { color } = theme;
  const loading = tier === 'primary' && loadingLabel !== undefined;
  const { trigger, shakeStyle } = useErrorShake();
  const lastShakeKey = useRef(shakeKey);

  useEffect(() => {
    if (shakeKey === undefined || shakeKey === lastShakeKey.current) return;
    lastShakeKey.current = shakeKey;
    trigger();
  }, [shakeKey, trigger]);

  const height = { lg: theme.size.controlLg, md: theme.size.controlMd, sm: theme.size.controlSm }[size];
  const slop = Math.max(0, (MIN_HIT_TARGET - height) / 2);

  const paint = (down: boolean) => {
    if (tier === 'primary') {
      if (disabled) return { ground: color.recessed, ink: color.inkDim };
      return down
        ? { ground: color.violetPressed, ink: color.onVioletPressed }
        : { ground: color.violet, ink: color.onViolet };
    }
    return {
      ground: down ? color.recessed : tier === 'secondary' ? color.surface : 'transparent',
      ink: disabled ? color.inkDim : tier === 'secondary' ? color.ink : critical ? color.critical : color.quietLabel,
    };
  };

  return (
    <Animated.View style={shakeStyle}>
      <Press
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? (loading ? loadingLabel : label)}
        accessibilityState={{ disabled, busy: loading }}
        hitSlop={{ top: slop, bottom: slop }}
        // Disabled and loading have no pressed state (§7.3), so no wobble: a
        // disabled press shakes instead (behaviour 1).
        wobble={!disabled && !loading}
        onPress={() => {
          if (disabled) trigger();
          else if (!loading) onPress?.();
        }}
      >
        {({ pressed }) => {
          const { ground, ink } = paint((pressed || forcePressed) && !disabled && !loading);
          const glows = tier === 'primary' && !disabled;
          return (
            <Surface
              radius={theme.radius.pill}
              background={ground}
              border={tier === 'secondary' ? undefined : null}
              edgeLight={tier === 'secondary'}
              style={[
                {
                  height,
                  paddingHorizontal: layout.buttonPaddingX[size],
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  columnGap: theme.spacing.space1,
                },
                glows && theme.glow !== undefined && { boxShadow: theme.glow },
              ]}
            >
              {loading ? <LoadingRing arc={ink} /> : null}
              <Text variant={size === 'sm' ? 'meta' : 'body'} weight={600} color={ink} numberOfLines={1}>
                {loading ? loadingLabel : label}
              </Text>
            </Surface>
          );
        }}
      </Press>
    </Animated.View>
  );
}

/** "A violet-line ring with a paper arc turning on ease-linear" (§7.3). */
function LoadingRing({ arc }: { arc: string }) {
  const theme = useTheme();
  const { style } = useContinuousRotation(true);
  const px = GLYPH_PX[layout.ringGlyph];
  const stroke = strokeWidthForGlyphSize(px);
  const c = px / 2;
  const r = (px - stroke) / 2;
  const sweep = (layout.ringArcDegrees * Math.PI) / 180;
  const arcPath = `M ${c} ${c - r} A ${r} ${r} 0 0 1 ${c + r * Math.sin(sweep)} ${c - r * Math.cos(sweep)}`;

  return (
    <Animated.View style={style}>
      <Svg width={px} height={px}>
        <Circle cx={c} cy={c} r={r} stroke={theme.color.ringTrack} strokeWidth={stroke} fill="none" />
        <Path d={arcPath} stroke={arc} strokeWidth={stroke} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}
