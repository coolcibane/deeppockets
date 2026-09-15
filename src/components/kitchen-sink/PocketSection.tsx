import { useState } from 'react';

import { PocketDisc, PocketPicker, PocketRow, type PocketIconName } from '@/theme';

import { TRANSPORT } from './data';
import { Demo, Section, Wrap } from './parts';

export function PocketSection() {
  const [name, setName] = useState('');
  const [hue, setHue] = useState<number>();
  const [icon, setIcon] = useState<PocketIconName>();

  return (
    <Section title="7.14 Pocket">
      <Demo state="Disc · md 36 / sm 28 / muted" note="A hue appears only as a filled disc with a glyph — never behind text.">
        <Wrap>
          <PocketDisc hue={0} icon="shopping-basket" />
          <PocketDisc hue={0} icon="shopping-basket" size="sm" />
          <PocketDisc hue={0} icon="shopping-basket" muted />
          <PocketDisc hue={0} icon="shopping-basket" size="sm" muted />
        </Wrap>
      </Demo>

      <Demo state="Pocket" note="A hue disc plus a meter. Fill colour derives from the level, so the two can never disagree.">
        <PocketRow {...TRANSPORT} />
      </Demo>

      <Demo
        state="Picker · empty, try it"
        note="One step, two choices, no search, no scroll: “Name this pocket” / “Colour, then icon”, primary disabled."
      >
        <PocketPicker
          name={name}
          onNameChange={setName}
          hue={hue}
          onHueChange={setHue}
          icon={icon}
          onIconChange={setIcon}
          submitLabel="Add pocket"
        />
      </Demo>

      <Demo state="Picker · hue chosen" note="The chosen swatch takes a check; the icons wake up.">
        <PocketPicker name="" hue={3} submitLabel="Add pocket" />
      </Demo>

      <Demo state="Picker · complete" note="The chosen icon takes the hue fill; the primary enables.">
        <PocketPicker name="Transport" hue={3} icon="bus" submitLabel="Add pocket" />
      </Demo>
    </Section>
  );
}
