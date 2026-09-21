import Svg, { Path } from 'react-native-svg';

import { GLYPH_PX, type GlyphSize } from './Icon';

/**
 * Navigation glyphs: the tab bar's, and nothing else's (§4.3, "Two glyph
 * systems").
 *
 * Pocket identity is Lucide, drawn in outline on a hue disc. Navigation draws
 * the same objects from a different family — Phosphor, fill weight, on no
 * ground — so a house on a tab and a house on a pocket never read as the same
 * thing. `NavGlyphName` and `IconName` are separate types on purpose: a screen
 * cannot pass an identity glyph to this component, or a navigation glyph to
 * `Icon`.
 *
 * Four paths are copied from `@phosphor-icons/core` 2.1.1 (`assets/fill`)
 * rather than taking `phosphor-react-native` as a dependency. That package is
 * 23 MB, and importing from its root would put every icon in the bundle, since
 * Metro does not tree-shake. Add a glyph here the same way, from the same
 * version.
 *
 * Phosphor Icons — MIT License, Copyright (c) 2023 Phosphor Icons.
 * https://github.com/phosphor-icons/core
 */
const PATHS = {
  'house': 'M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z',
  'basket': 'M238,82.73A8,8,0,0,0,232,80H187.63L134,18.73a8,8,0,0,0-12,0L68.37,80H24a8,8,0,0,0-7.93,9.06L31.14,202.12A16.06,16.06,0,0,0,47,216H209a16.06,16.06,0,0,0,15.86-13.88L239.93,89.06A8,8,0,0,0,238,82.73ZM81.6,184a7.32,7.32,0,0,1-.81,0,8,8,0,0,1-8-7.2l-5.6-56a8,8,0,0,1,15.92-1.6l5.6,56A8,8,0,0,1,81.6,184Zm54.4-8a8,8,0,0,1-16,0V120a8,8,0,0,1,16,0ZM89.63,80,128,36.15,166.37,80Zm99.13,40.8-5.6,56a8,8,0,0,1-7.95,7.2,7.32,7.32,0,0,1-.81,0,8,8,0,0,1-7.16-8.76l5.6-56a8,8,0,0,1,15.92,1.6Z',
  'pencil-simple': 'M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM192,108.68,147.31,64l24-24L216,84.68Z',
  'graduation-cap': 'M176,207.24a119,119,0,0,0,16-7.73V240a8,8,0,0,1-16,0Zm11.76-88.43-56-29.87a8,8,0,0,0-7.52,14.12L171,128l17-9.06Zm64-29.87-120-64a8,8,0,0,0-7.52,0l-120,64a8,8,0,0,0,0,14.12L32,117.87v48.42a15.91,15.91,0,0,0,4.06,10.65C49.16,191.53,78.51,216,128,216a130,130,0,0,0,48-8.76V130.67L171,128l-43,22.93L43.83,106l0,0L25,96,128,41.07,231,96l-18.78,10-.06,0L188,118.94a8,8,0,0,1,4,6.93v73.64a115.63,115.63,0,0,0,27.94-22.57A15.91,15.91,0,0,0,224,166.29V117.87l27.76-14.81a8,8,0,0,0,0-14.12Z',
} as const;

export type NavGlyphName = keyof typeof PATHS;

export interface NavGlyphProps {
  name: NavGlyphName;
  size: GlyphSize;
  color: string;
}

export function NavGlyph({ name, size, color }: NavGlyphProps) {
  const px = GLYPH_PX[size];
  return (
    <Svg width={px} height={px} viewBox="0 0 256 256">
      <Path d={PATHS[name]} fill={color} />
    </Svg>
  );
}
