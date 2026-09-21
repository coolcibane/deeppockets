/**
 * The Expo app config, as code.
 *
 * This replaces the static `app.json`, which cannot read `process.env`. Three
 * things here need to: the EAS project and owner and the Sentry organisation
 * and project, all committed below but overridable so a fork can publish
 * somewhere else, and the commit SHA that CI stamps into `extra` for the
 * Settings screen. `app.config.ts` is evaluated by the Expo CLI at bundle time.
 *
 * The Sentry DSN is not configured here. It is committed in `src/lib/sentry.ts`
 * — a DSN is write-only, so it is safe in source — and read from there.
 *
 * # Distribution target
 *
 * Phase 1 ships to testers through **Expo Go**, not a development build and
 * not TestFlight. That single decision constrains most of what follows, and
 * the constraint that bites hardest is `runtimeVersion` — see below.
 */

import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Two design-system colours, copied from `src/theme/tokens/color.ts` because
 * the Expo CLI evaluates this file without resolving TypeScript imports from
 * `src`. Change them there first.
 */
const PAPER = '#FBF8F2'; // light.paper
const GROUND = '#0B0810'; // dark.ground
const VIOLET = '#6B2CA8'; // light.violet

/**
 * Read at evaluation time on a developer's machine and in CI. Anything the
 * running app needs must be `EXPO_PUBLIC_`-prefixed and is inlined into the
 * bundle; anything else is build-time only and never reaches a handset.
 */
function env(name: string): string | undefined {
  const value = process.env[name];
  return value === undefined || value === '' ? undefined : value;
}

/**
 * The EAS project this app publishes to, and the account that owns it.
 *
 * These are committed rather than kept in `.env`, and that is deliberate on
 * two counts. Neither is a secret — a project ID is a UUID that appears in
 * every published manifest, and the owner is a public account name. More
 * practically, `eas init` cannot write them here itself: it edits a static
 * `app.json`, and this config is code. So `eas init` prints the ID and it gets
 * pasted in below, once.
 *
 * The environment variables still win when set, which is what lets a fork or a
 * second EAS project publish from the same source without editing a file.
 *
 * Fill these in after running `eas init` — see `docs/DISTRIBUTION.md`.
 */
const EAS_PROJECT_ID = '2cf681ac-7c23-46b8-a3d3-c5496253a6a2';
const EAS_PROJECT_OWNER = 'the-super-team';

const easProjectId = env('EAS_PROJECT_ID') ?? (EAS_PROJECT_ID || undefined);
const easProjectOwner =
  env('EAS_PROJECT_OWNER') ?? (EAS_PROJECT_OWNER || undefined);

/**
 * The Sentry organisation and project — the **slugs**, not the numeric IDs.
 *
 * They are the two path segments of the dashboard URL:
 * `https://<organisation>.sentry.io/projects/<project>/`
 *
 * Worth being explicit, because the DSN looks like it should contain them and
 * does not: `o4512050858622976` and `4512051966967888` in that URL are the
 * organisation and project *IDs*. The sourcemap upload needs the human-readable
 * slugs and will fail against the numbers.
 *
 * Neither is a secret; both appear in any dashboard link. Committed here for
 * the same reason as the EAS IDs above — a dynamic config is not something the
 * Sentry wizard can write into, so these get pasted once.
 */
const SENTRY_ORG = 'the-super-company';
const SENTRY_PROJECT = 'react-native';

const sentryOrg = env('SENTRY_ORG') ?? (SENTRY_ORG || undefined);
const sentryProject = env('SENTRY_PROJECT') ?? (SENTRY_PROJECT || undefined);

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Deep Pockets',
  slug: 'deep-pockets',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'deeppockets',
  userInterfaceStyle: 'automatic',

  /**
   * The Expo account or organisation that owns the project.
   *
   * This is not cosmetic. Since 12 May 2026 Expo Go will only load a project
   * published to EAS Update if the signed-in account owns it or belongs to the
   * organisation that does. Every tester therefore needs a free Expo account
   * that is a member of this org — see `docs/DISTRIBUTION.md`.
   */
  owner: easProjectOwner,

  /**
   * `sdkVersion` resolves to `exposdk:57.0.0`, and that exact string is the
   * reason testers can open a publish in Expo Go at all: Expo Go will only
   * run an update whose runtime matches the SDK it was built against. A custom
   * runtime version (`"1.0.0"`) or the `appVersion`/`fingerprint` policies all
   * produce updates Expo Go refuses to load.
   *
   * The trade-off is real and worth stating: this policy only changes when the
   * Expo SDK does, so it cannot protect against an update that calls native
   * code a build does not have. That is an acceptable risk here precisely
   * because there are no builds — Expo Go is the only client, and its native
   * layer is fixed by the SDK version. Phase 2 must move to `fingerprint` on
   * the day this project gains a development build.
   */
  runtimeVersion: { policy: 'sdkVersion' },

  updates: easProjectId
    ? { url: `https://u.expo.dev/${easProjectId}` }
    : undefined,

  ios: {
    /**
     * No `icon` of its own: iOS takes the top-level `icon` above.
     *
     * It used to point at `./assets/expo.icon`, an Icon Composer bundle
     * carrying the Expo logo. The bundle is gone with the template artwork it
     * held, and a second copy of the mark is not worth keeping in step — the
     * one PNG is generated from the design system by
     * `scripts/generate-app-icon.py` and is the only place the mark exists.
     */
    supportsTablet: true,
    bundleIdentifier: 'com.coolcibane.deeppockets',
  },

  android: {
    package: 'com.coolcibane.deeppockets',
    /**
     * `violet` behind the icon, matching the ground the square icon is drawn
     * on — the foreground PNG is the `paper` glyph alone, on transparency, so
     * this is the half of the adaptive icon that supplies its colour. It is
     * not `paper`: a paper glyph on a paper ground is an empty launcher tile.
     *
     * All three images come from `scripts/generate-app-icon.py`.
     */
    adaptiveIcon: {
      backgroundColor: VIOLET,
      foregroundImage: './assets/images/android-icon-foreground.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },

  /**
   * iOS and Android only. Web is deliberately not a target.
   *
   * # Why this is here rather than `web: { output: 'single' }`
   *
   * `eas update` failed in the web static-rendering pass with
   * `TypeError: SecureStore.getValueWithKeyAsync is not a function`, thrown from
   * `secureSessionStorage` while Supabase restored a session. Static rendering
   * executes the app in Node, and the obvious fix is to switch that pass off.
   *
   * That fix would have been a lie. `expo-secure-store` declares
   * `"platforms": ["apple", "android"]`, and its web implementation —
   * `ExpoSecureStore.web.js` — is literally `export default {}`. There is no
   * keychain in a browser and the package does not pretend otherwise. So the
   * failure is not an artefact of prerendering: it is what happens wherever
   * this app's auth runs outside iOS or Android. Disabling static rendering
   * would only have moved the crash from build time to the first page load,
   * and shipped a web bundle that cannot work.
   *
   * Dropping the platform states the real constraint instead. It also stops
   * `eas update` bundling a web target it has no use for — `eas update` accepts
   * only `android`, `ios` or `all`.
   *
   * Restoring web means giving `secureSessionStorage` a browser branch backed
   * by something that exists there, and accepting that it is not a keychain.
   * That is a Phase 2 decision with a security trade-off attached, not a config
   * toggle.
   */
  platforms: ['ios', 'android'],

  plugins: [
    'expo-router',
    [
      /**
       * The app's ground in each theme, and no image: the template's was the
       * Expo logo, and there is no Deep Pockets mark to put in its place yet.
       *
       * Expo Go ignores all of this and shows the app icon instead, so testers
       * in Phase 1 never see it. It takes effect with the first native build.
       */
      'expo-splash-screen',
      {
        backgroundColor: PAPER,
        dark: { backgroundColor: GROUND },
      },
    ],
    'expo-sqlite',
    'expo-secure-store',
    [
      /**
       * The subpath the Sentry wizard and docs both name. It is the same
       * plugin either way — the package's `app.plugin.js` is a one-line
       * `module.exports = require('./expo')` — but spelling it out means the
       * next person to run the wizard finds what it expects and leaves the
       * config alone.
       *
       * # This does nothing in Phase 1
       *
       * The plugin's job is to upload source maps to Sentry during a *native*
       * build, so that a minified stack trace from a store binary resolves
       * back to real file names and line numbers. Phase 1 ships through Expo
       * Go, where there is no native build step and nothing to upload, so the
       * plugin is inert. It is configured now so that the day this project
       * gains a development build, readable stack traces arrive without anyone
       * having to remember this step.
       */
      '@sentry/react-native/expo',
      {
        organization: sentryOrg,
        project: sentryProject,
      },
    ],
  ],

  extra: {
    ...config.extra,
    eas: { projectId: easProjectId },

    /**
     * Stamped by CI so a tester's Settings screen can name the commit behind
     * the publish they are looking at. Empty on a local run, which is the
     * honest answer there.
     */
    commitSha: env('EAS_BUILD_GIT_COMMIT_HASH') ?? env('GITHUB_SHA'),
  },

  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
