/**
 * Where Profile keeps what it does not show at the top (§7.21).
 *
 * Profile itself holds the student, their money, and their pockets and goals.
 * The rest is on three pushed pages, each a plain list of rows that used to
 * sit on Profile. This is that arrangement as data: Profile draws its last
 * group from `PROFILE_MORE`, and each page draws its rows in `rows` order, so
 * what the arrangement promises — nothing was dropped, the deletes are last,
 * Student support is two taps from any tab — is tested rather than remembered.
 *
 * Free of React and the theme, for that test.
 */

/** A row on one of Profile's pages. */
export type ProfileRow =
  | 'theme'
  | 'reduceMotion'
  | 'mobileData'
  | 'biometric'
  | 'changePin'
  | 'favourites'
  | 'clearPhone'
  | 'purchaseHistory'
  | 'deleteAccount'
  | 'settings'
  | 'measurePerformance'
  | 'kitchenSink';

/** A §7.2 setting row on Profile itself, pushing a screen. */
export interface ProfileLink {
  href: '/support' | '/this-phone' | '/privacy-and-data' | '/about';
  label: string;
  value: string;
}

/** A page: its row on Profile, and the rows it lists, top to bottom. */
export interface ProfilePage extends ProfileLink {
  rows: readonly ProfileRow[];
}

/**
 * FR10. On Profile itself rather than on a page, so it is two taps from any
 * tab — the Profile tab, then this row (NFR1). Worded neutrally, and here
 * rather than on the tab bar, so nothing on a screen a friend glances at says
 * what it is for (BR-03).
 */
export const STUDENT_SUPPORT = {
  href: '/support',
  label: 'Student support',
  value: 'Confidential, not linked to you',
} as const satisfies ProfileLink;

export const THIS_PHONE = {
  href: '/this-phone',
  label: 'This phone',
  value: 'Theme, sync, PIN',
  rows: ['theme', 'reduceMotion', 'mobileData', 'biometric', 'changePin'],
} as const satisfies ProfilePage;

/** The three rows that delete come last and lowest, in the order Profile had them (§7.3). */
export const PRIVACY_AND_DATA = {
  href: '/privacy-and-data',
  label: 'Privacy and data',
  value: 'Favourites, deletes',
  rows: ['favourites', 'clearPhone', 'purchaseHistory', 'deleteAccount'],
} as const satisfies ProfilePage;

/** The kitchen sink is drawn in development only, as it was on Profile. */
export const ABOUT = {
  href: '/about',
  label: 'About',
  value: 'Build, performance',
  rows: ['settings', 'measurePerformance', 'kitchenSink'],
} as const satisfies ProfilePage;

export const PROFILE_PAGES: readonly ProfilePage[] = [THIS_PHONE, PRIVACY_AND_DATA, ABOUT];

/** Profile's last group, top to bottom: Student support, then a row for each page. */
export const PROFILE_MORE: readonly ProfileLink[] = [STUDENT_SUPPORT, ...PROFILE_PAGES];

/**
 * Taps from any tab to a Profile link's screen — the Profile tab, then the
 * row — or to a page's row, which is one more. Null for anything Profile's
 * last group does not reach.
 */
export function tapsFromAnyTab(target: ProfileLink['href'] | ProfileRow): number | null {
  if (PROFILE_MORE.some((link) => link.href === target)) return 2;
  if (PROFILE_PAGES.some((page) => (page.rows as readonly string[]).includes(target))) return 3;
  return null;
}
