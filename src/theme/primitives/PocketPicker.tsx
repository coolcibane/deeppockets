import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { pocketRamp } from '../tokens/color';
import { POCKET_IDENTITY, type PocketIconName } from '../tokens/pocketIdentity';
import { Button } from './Button';
import { Icon } from './Icon';
import { Press } from './Press';
import { TextField } from './TextField';

// §7.14: swatches at 56, two rows of five; icons in 6 × 5 cells of 48.
const SWATCH = 56;
const SWATCHES_PER_ROW = 5;
const ICON_CELL = 48;
const ICON_COLUMNS = 6;

export interface PocketPickerProps {
  name: string;
  onNameChange?: (name: string) => void;
  hue?: number;
  onHueChange?: (hue: number) => void;
  icon?: PocketIconName;
  onIconChange?: (icon: PocketIconName) => void;
  submitLabel: string;
  onSubmit?: () => void;
  /**
   * The name field has taken focus, and a keyboard is on its way over
   * everything below it.
   *
   * The picker cannot get out of its own way: it does not know what it sits
   * inside or how far that can scroll. The screen does, so it moves the picker
   * and this is what tells it when. §7.14 gives the picker "no search and no
   * scroll" of its own, so there is nowhere inside it for the swatches and the
   * grid to go.
   */
  onNameFocus?: () => void;
  /**
   * Why the name cannot be used — a duplicate, or too long for the column.
   *
   * The picker cannot work this out for itself: it does not know what other
   * pockets the student has. The screen does, so it decides, and this puts the
   * answer on the field the student is typing in rather than somewhere else on
   * the page. Submit is blocked while it is set, so the picker cannot hand
   * back a name the caller has already refused.
   */
  nameError?: string;
}

/** §7.14 — one step, two choices, no search and no scroll. Colour, then icon. */
export function PocketPicker({
  name,
  onNameChange,
  hue,
  onHueChange,
  icon,
  onIconChange,
  submitLabel,
  onSubmit,
  nameError,
  onNameFocus,
}: PocketPickerProps) {
  const theme = useTheme();
  const { color } = theme;
  const isDark = theme.scheme === 'dark';
  const gap = layout.pickerSwatchGap;
  const hueColors = hue === undefined ? undefined : theme.pocketColors(hue);
  const complete =
    hue !== undefined &&
    icon !== undefined &&
    name.trim().length > 0 &&
    nameError === undefined;

  return (
    <View style={{ rowGap: theme.spacing.space6 }}>
      <TextField
        label="Name"
        value={name}
        onChangeText={onNameChange}
        placeholder="Name this pocket"
        helper="Colour, then icon"
        error={nameError}
        onFocus={onNameFocus}
      />

      <View style={{ width: SWATCHES_PER_ROW * SWATCH + (SWATCHES_PER_ROW - 1) * gap, flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {pocketRamp.light.map(({ token }, i) => {
          const { fill, glyph } = theme.pocketColors(i);
          const selected = hue === i;
          return (
            <Press
              key={token}
              accessibilityRole="button"
              accessibilityLabel={token}
              accessibilityState={{ selected }}
              onPress={() => onHueChange?.(i)}
              style={{
                width: SWATCH,
                height: SWATCH,
                borderRadius: theme.radius.chip,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isDark ? glyph : fill,
              }}
            >
              {selected ? <Icon name="check" size={layout.pickerCheckGlyph} color={isDark ? fill : glyph} /> : null}
            </Press>
          );
        })}
      </View>

      <View style={{ width: ICON_COLUMNS * ICON_CELL, flexDirection: 'row', flexWrap: 'wrap' }}>
        {POCKET_IDENTITY.map((glyphName) => {
          const selected = hueColors !== undefined && icon === glyphName;
          return (
            <Press
              key={glyphName}
              accessibilityRole="button"
              accessibilityLabel={glyphName}
              accessibilityState={{ selected, disabled: hueColors === undefined }}
              disabled={hueColors === undefined}
              onPress={() => onIconChange?.(glyphName)}
              style={{
                width: ICON_CELL,
                height: ICON_CELL,
                borderRadius: theme.radius.chip,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? hueColors.fill : undefined,
              }}
            >
              <Icon
                name={glyphName}
                size={layout.pickerIconGlyph}
                color={selected ? hueColors.glyph : hueColors === undefined ? color.inkDim : color.idleGlyph}
              />
            </Press>
          );
        })}
      </View>

      <Button label={submitLabel} size="lg" disabled={!complete} onPress={onSubmit} />
    </View>
  );
}
