import { useState } from 'react';

import { AmountField, Button, TextField, formatMoney } from '@/theme';

import { Demo, Section } from './parts';

const LEADING = { hue: 0, icon: 'shopping-basket' } as const;
const SAVINGS_HELPER = `Savings has ${formatMoney(200000)} available`;

export function FieldsSection() {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);

  return (
    <Section title="7.4 Text field · 7.5 Amount field">
      <Demo state="Default · try it" note="The helper line is always present, so validation never moves the field.">
        <TextField
          label="Pocket name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Groceries"
          helper="Shown on Home and in Shop"
          counter={`${name.length}/24`}
          leading={LEADING}
        />
      </Demo>

      <Demo state="Focused" note="The 1px hairline becomes a 2px violet border; padding absorbs it, so nothing moves.">
        <TextField label="Pocket name" value="Groc" helper="Shown on Home and in Shop" leading={LEADING} forceFocused />
      </Demo>

      <Demo state="Filled">
        <TextField label="Pocket name" value="Groceries" helper="Shown on Home and in Shop" leading={LEADING} />
      </Demo>

      <Demo state="Error" note="Border critical, the message replaces the helper, the value stays ink.">
        <TextField
          label="Pocket name"
          value="Groceries"
          error="You already have a pocket called Groceries"
          leading={LEADING}
        />
      </Demo>

      <Demo state="Disabled" note="Ground sunken, text ink-dim, no caret, disc to track-pressed. Same height.">
        <TextField label="Pocket name" value="Groceries" helper="Locked until payday" leading={LEADING} disabled />
      </Demo>

      <Demo state="Amount · rest" note="R 0,00 in ink-dim.">
        <AmountField label="Amount" valueCents={0} helper={SAVINGS_HELPER} />
      </Demo>

      <Demo state="Amount · typing" note="Cents fill first and the comma is placed for you; there is no decimal key.">
        <AmountField label="Amount" valueCents={12040} helper={SAVINGS_HELPER} forceFocused />
      </Demo>

      <Demo state="Amount · filled" note="The helper states the limit.">
        <AmountField label="Amount" valueCents={120000} helper={SAVINGS_HELPER} onMax={() => undefined} />
      </Demo>

      <Demo state="Amount · error" note="The figure stays ink; the message names the exact shortfall; it shakes on submit.">
        <AmountField
          label="Amount"
          valueCents={240000}
          error={`${formatMoney(40000)} more than Savings holds`}
          shakeKey={shakeKey}
        />
        <Button tier="secondary" label="Submit" onPress={() => setShakeKey((key) => key + 1)} />
      </Demo>

      <Demo state="Amount · try it">
        <AmountField
          label="Amount"
          valueCents={amount}
          onChangeCents={setAmount}
          helper={SAVINGS_HELPER}
          onMax={() => setAmount(200000)}
        />
      </Demo>
    </Section>
  );
}
