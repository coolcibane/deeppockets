/**
 * Shop's search box: §7.4's field with §7.19's cap pill docked in its right edge.
 *
 * # It searches on submit, not on every keystroke
 *
 * Every search is an Edge Function call, and a call per keystroke would be
 * eight model invocations to type "mielie meal" — eight times the latency, the
 * cost and the chances of one of them timing out, to answer seven questions
 * nobody asked. The keyboard's return key says "Search" and means it.
 */

import { View } from 'react-native';

import { Button, CapPill, TextField } from '@/theme';

export function SearchField({
  query,
  onChangeQuery,
  onSubmit,
  capCents,
  onPressCap,
  helper,
  disabled = false,
}: {
  query: string;
  onChangeQuery: (next: string) => void;
  onSubmit: () => void;
  /** Undefined when unset, which is what makes the pill read "Set cap". */
  capCents?: number;
  onPressCap: () => void;
  helper?: string;
  disabled?: boolean;
}) {
  return (
    <View>
      <TextField
        label="Search"
        value={query}
        onChangeText={onChangeQuery}
        placeholder="mielie meal, washing powder…"
        helper={helper}
        disabled={disabled}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        trailing={<CapPill capCents={capCents} onPress={onPressCap} />}
      />
      <Button label="Search" onPress={onSubmit} disabled={disabled || query.trim() === ''} />
    </View>
  );
}
