import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Surface } from './Surface';
import { Text } from './Text';

export interface NothingAction {
  label: string;
  onPress?: () => void;
}

export interface NothingStateProps {
  /**
   * `empty` owns the content area and has no border. `error` is a bordered
   * card that keeps the surrounding UI alive. `fullScreen` is earned once —
   * Shop's cold start, with no catalogue to lay a card over (§7.10).
   */
  variant: 'empty' | 'error' | 'fullScreen';
  icon: IconName;
  title: string;
  message: string;
  /** Named in the student's words — "First pocket", never a generic "Retry". */
  action: NothingAction;
  /** Full screen only: routes to a part of the app that does work, never a dead end. */
  secondaryAction?: NothingAction;
}

export function NothingState({ variant, icon, title, message, action, secondaryAction }: NothingStateProps) {
  const theme = useTheme();
  const centred = variant !== 'error';
  const alignItems = centred ? 'center' : 'flex-start';
  const textAlign = centred ? 'center' : 'left';

  const content = (
    <View style={{ alignItems }}>
      <Icon name={icon} size="xl" color={theme.color.inkMute} />
      <View style={{ marginTop: layout.nothingGlyphGap, alignItems }}>
        <Text weight={600} style={{ textAlign }}>
          {title}
        </Text>
        <Text variant="meta" color={theme.color.inkMute} style={{ textAlign }}>
          {message}
        </Text>
      </View>
      <View style={{ marginTop: layout.nothingActionGap, rowGap: layout.stackGap, alignItems }}>
        <Button label={action.label} tier={layout.nothingActionTier[variant]} onPress={action.onPress} />
        {secondaryAction ? (
          <Button label={secondaryAction.label} tier="quiet" onPress={secondaryAction.onPress} />
        ) : null}
      </View>
    </View>
  );

  if (variant === 'error') {
    // Dark keeps its one `rule` outline here: an edge-light would read as elevation, and a failure should not look raised.
    return (
      <Surface
        radius={theme.radius.card}
        border={theme.rule ? { color: theme.rule, width: theme.elevation.hairlineWidth } : undefined}
        edgeLight={false}
        style={{ padding: layout.cardPadding }}
      >
        {content}
      </Surface>
    );
  }

  return <View style={{ flex: variant === 'fullScreen' ? 1 : undefined, justifyContent: 'center' }}>{content}</View>;
}
