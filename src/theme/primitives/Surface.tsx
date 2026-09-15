import { View, type ViewProps } from 'react-native';

import { useTheme } from '../ThemeProvider';

export interface SurfaceBorder {
  color: string;
  width: number;
  style?: 'solid' | 'dashed';
}

export interface SurfaceProps extends ViewProps {
  radius: number;
  /** Sheets and modals: `lifted` in dark. Light has one surface for both. */
  elevated?: boolean;
  background?: string;
  /** `undefined` = theme default (hairline in light, none in dark); `null` = no border. */
  border?: SurfaceBorder | null;
  /** Defaults to on in dark unless a border override is given (§7.10: a failure should not look raised). */
  edgeLight?: boolean;
}

/**
 * The card material. Light outlines with the hairline and casts nothing;
 * dark outlines nothing and catches a 1px top-edge light (§5).
 */
export function Surface({ radius, elevated = false, background, border, edgeLight, style, children, ...rest }: SurfaceProps) {
  const theme = useTheme();
  const resolvedBorder =
    border !== undefined
      ? border
      : theme.color.border
        ? { color: theme.color.border, width: theme.elevation.hairlineWidth }
        : null;
  const edgeColor = theme.edgeLight && (elevated ? theme.edgeLight.onLifted : theme.edgeLight.onSurface);
  const showEdgeLight = edgeColor !== undefined && (edgeLight ?? border === undefined);
  // Fixed per surface, never per state: flipping `overflow` changes Fabric's stacking context and re-parents
  // the children natively, which blurs a focused TextInput (the keyboard opens, then closes).
  const clips = edgeColor !== undefined && edgeLight !== false;

  return (
    <View
      style={[
        {
          backgroundColor: background ?? (elevated ? theme.color.surfaceElevated : theme.color.surface),
          borderRadius: radius,
          borderWidth: resolvedBorder?.width ?? 0,
          borderColor: resolvedBorder?.color,
          borderStyle: resolvedBorder?.style ?? 'solid',
          overflow: clips ? 'hidden' : undefined,
        },
        style,
      ]}
      {...rest}
    >
      {children}
      {showEdgeLight ? <EdgeLight color={edgeColor} /> : null}
    </View>
  );
}

/** §5: a 1px absolutely-positioned top edge, never a border, so it cannot affect layout. */
export function EdgeLight({ color }: { color: string }) {
  return (
    <View
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: color, pointerEvents: 'none' }}
    />
  );
}
