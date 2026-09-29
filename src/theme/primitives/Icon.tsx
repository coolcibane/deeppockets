import {
  ArrowLeft,
  ArrowRight,
  Beer,
  Bike,
  BookOpen,
  Bus,
  Check,
  ChevronRight,
  Coffee,
  Delete,
  Dumbbell,
  Gift,
  GraduationCap,
  Headphones,
  HeartHandshake,
  House,
  Image as ImageGlyph,
  Inbox,
  Info,
  Landmark,
  LifeBuoy,
  Minus,
  PhoneCall,
  Pencil,
  PiggyBank,
  Plus,
  Printer,
  RefreshCw,
  Router,
  Scissors,
  Search,
  Shirt,
  ShoppingBasket,
  Signal,
  SprayCan,
  Stethoscope,
  TriangleAlert,
  Tv,
  User,
  Utensils,
  WashingMachine,
  WifiOff,
  X,
  Zap,
} from 'lucide-react-native';

import { size, strokeWidthForGlyphSize } from '../tokens/size';

// Every entry is a glyph the doc names, except inbox/image/search, which stand in where the doc leaves the glyph generic.
export const ICONS = {
  'shopping-basket': ShoppingBasket,
  utensils: Utensils,
  coffee: Coffee,
  bus: Bus,
  bike: Bike,
  signal: Signal,
  'phone-call': PhoneCall,
  'spray-can': SprayCan,
  'washing-machine': WashingMachine,
  'book-open': BookOpen,
  printer: Printer,
  pencil: Pencil,
  'graduation-cap': GraduationCap,
  house: House,
  zap: Zap,
  router: Router,
  'piggy-bank': PiggyBank,
  landmark: Landmark,
  beer: Beer,
  tv: Tv,
  headphones: Headphones,
  dumbbell: Dumbbell,
  stethoscope: Stethoscope,
  shirt: Shirt,
  scissors: Scissors,
  gift: Gift,
  'heart-handshake': HeartHandshake,
  'life-buoy': LifeBuoy,

  'arrow-left': ArrowLeft,
  // §7.33's change row: before → after.
  'arrow-right': ArrowRight,
  'chevron-right': ChevronRight,
  plus: Plus,
  minus: Minus,
  check: Check,
  x: X,
  delete: Delete,
  'triangle-alert': TriangleAlert,
  info: Info,
  'wifi-off': WifiOff,
  'refresh-cw': RefreshCw,
  user: User,

  search: Search,
  inbox: Inbox,
  image: ImageGlyph,
} as const;

export type IconName = keyof typeof ICONS;

export type GlyphSize = 'sm' | 'md' | 'lg' | 'xl';

export const GLYPH_PX: Record<GlyphSize, number> = {
  sm: size.glyphSm,
  md: size.glyphMd,
  lg: size.glyphLg,
  xl: size.glyphXl,
};

export interface IconProps {
  name: IconName;
  size: GlyphSize;
  color: string;
}

export function Icon({ name, size: glyph, color }: IconProps) {
  const Glyph = ICONS[name];
  const px = GLYPH_PX[glyph];
  return <Glyph size={px} color={color} strokeWidth={strokeWidthForGlyphSize(px)} />;
}
