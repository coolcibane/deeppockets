import { useState } from 'react';

import { DockedTotalBar, Money, PocketDisc, RowFrame, Stepper, Text, spokenMoney } from '@/theme';

import { GROCERIES } from './data';
import { Bleed, Demo, Section } from './parts';

const BUDGET_CENTS = 150000;

export function StepperSection() {
  const [money, setMoney] = useState(50000);
  const [count, setCount] = useState(2);
  const [allocated, setAllocated] = useState(145000);
  const [typed, setTyped] = useState(27000);
  const left = BUDGET_CENTS - allocated;

  return (
    <Section title="7.6 Stepper">
      <Demo state="Default · try it (R50 a press)" note="Hold: 400ms, then one step every 90ms, constant — no acceleration.">
        <Stepper kind="money" value={money} onChange={setMoney} />
      </Demo>

      <Demo state="Held · plus / minus" note="The held button darkens one step and, held for real, wobbles like every pressable (behaviour 8). The numeral stays ink.">
        <Stepper kind="money" value={50000} forceHeld="plus" />
        <Stepper kind="money" value={50000} forceHeld="minus" />
      </Demo>

      <Demo state="At zero" note="Minus greys in place — never removed.">
        <Stepper kind="money" value={0} />
      </Demo>

      <Demo state="Disabled" note="Both greyed in place; a meta line explains why.">
        <Stepper kind="money" value={50000} disabled disabledReason="Allocations lock on payday" />
      </Demo>

      <Demo state="Count">
        <Stepper kind="count" value={count} onChange={setCount} />
      </Demo>

      <Demo state="In a row — control-sm" note="Legal only inside a row 68 that carries the tap target itself.">
        <RowFrame accessibilityLabel={`Groceries, ${spokenMoney(allocated)}`}>
          {() => (
            <>
              <PocketDisc hue={GROCERIES.pocket.colourIndex} icon={GROCERIES.icon} />
              <Text weight={600} style={{ flex: 1 }}>
                Groceries
              </Text>
              <Stepper kind="money" placement="row" value={allocated} onChange={setAllocated} />
            </>
          )}
        </RowFrame>
      </Demo>

      <Demo
        state="Editable value · tap the figure"
        note="Violet-tint ground says pressable; the figure stays ink. Opens §7.5's cents-first pad — digits fill from the right. Dismissing the keyboard commits."
      >
        <Stepper
          kind="money"
          value={typed}
          onChange={setTyped}
          editable
          label="Groceries"
          reserveCents={BUDGET_CENTS}
        />
      </Demo>

      <Demo state="Editing" note="2px violet border and caret, as §7.4's field. The slot reserves its widest figure, so nothing moves when the keyboard comes up.">
        <Stepper kind="money" value={27000} editable label="Groceries" reserveCents={BUDGET_CENTS} forceFocused />
      </Demo>

      <Demo
        state="Past the ceiling"
        note="Critical border, figure still ink, no clamp. The sentence belongs to the owning screen — on Allocate it takes the row's sub-line."
      >
        <Stepper kind="money" value={175000} editable label="Groceries" reserveCents={BUDGET_CENTS} error />
        <Stepper kind="money" value={175000} editable label="Groceries" reserveCents={BUDGET_CENTS} error forceFocused />
      </Demo>

      <Demo state="No stepper" note="A fixed row — a debit order — shows its figure and nothing to press.">
        <RowFrame accessibilityLabel={`Rent, debit order, ${spokenMoney(350000)}`}>
          {() => (
            <>
              <PocketDisc hue={6} icon="house" />
              <Text weight={600} style={{ flex: 1 }}>
                Rent · debit order
              </Text>
              <Money amountCents={350000} />
            </>
          )}
        </RowFrame>
      </Demo>

      <Demo
        state="Ceiling — report, not prevent"
        note="The plus stays live past the total; the screen states the overshoot. Push the row stepper above past R1 500,00."
      >
        <Bleed>
          <DockedTotalBar label="Left to allocate" totalCents={left} overByCents={Math.max(0, -left)} />
        </Bleed>
      </Demo>
    </Section>
  );
}
