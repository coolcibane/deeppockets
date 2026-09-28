/**
 * Adding a line to a list, or changing one — inline, under the rows.
 *
 * Inline for the reason Shop's cap and Profile's name are: a §7.7 sheet on a
 * screen with a keyboard in it is a sheet the keyboard covers, and this is
 * three fields. §7.4's name, §7.5's cents-first price (optional — a student
 * may not know it yet, and the list says how many lines have none), and a
 * count stepper, which is §7.6's `count` kind at one a press.
 */

import { useState } from 'react';
import { View } from 'react-native';

import { AmountField, Button, Stepper, Text, TextField, formatMoney, layout, useTheme } from '@/theme';

export interface ItemDraft {
  readonly name: string;
  readonly quantity: number;
  /** Zero means "no price". */
  readonly priceCents: number;
}

export function ItemForm({
  initial,
  onSave,
  onCancel,
  onRemove,
  failure,
}: {
  /** Absent when adding. */
  initial?: ItemDraft;
  onSave: (draft: ItemDraft) => void;
  onCancel: () => void;
  /** Editing only: take the line off the list. */
  onRemove?: () => void;
  failure?: string | null;
}) {
  const theme = useTheme();
  const [name, setName] = useState(initial?.name ?? '');
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);
  const [priceCents, setPriceCents] = useState(initial?.priceCents ?? 0);
  const [refused, setRefused] = useState(0);

  const lineCents = priceCents * quantity;
  const save = () => {
    if (name.trim().length === 0) {
      setRefused((count) => count + 1);
      return;
    }
    onSave({ name, quantity, priceCents });
  };

  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <TextField
        label="Item"
        value={name}
        onChangeText={setName}
        placeholder="Bread, airtime, washing powder"
        helper={initial === undefined ? 'What you are going to buy.' : 'Up to 120 characters.'}
        error={refused > 0 && name.trim().length === 0 ? 'Say what the item is' : undefined}
      />
      <AmountField
        label="Price each"
        valueCents={priceCents}
        onChangeCents={setPriceCents}
        helper={priceCents === 0 ? 'Optional. Without it, the total leaves this line out and says so.' : 'What one costs on the shelf.'}
        shakeKey={refused}
      />
      <View style={{ rowGap: layout.fieldStackGap }}>
        <Text variant="label">How many</Text>
        <Stepper
          kind="count"
          placement="standalone"
          value={quantity}
          // A line is at least one of something; the minus stops at one.
          onChange={(next) => setQuantity(Math.max(1, next))}
        />
      </View>

      {failure ? (
        <Text variant="meta" color={theme.color.subLine}>
          {failure}
        </Text>
      ) : null}

      <View style={{ rowGap: layout.stackGap }}>
        <Button
          label={
            initial === undefined
              ? lineCents > 0
                ? `Add ${formatMoney(lineCents)}`
                : 'Add to list'
              : 'Save'
          }
          shakeKey={refused}
          onPress={save}
        />
        <Button label="Cancel" tier="quiet" onPress={onCancel} />
        {onRemove !== undefined ? (
          <Button label="Remove from list" tier="quiet" critical onPress={onRemove} />
        ) : null}
      </View>
    </View>
  );
}
