/**
 * Crash and error reporting.
 *
 * Seven testers on seven networks will hit failures nobody can reproduce on a
 * desk. Sentry is how those failures arrive as stack traces rather than as a
 * message saying "it broke".
 *
 * # What actually works in Expo Go
 *
 * The SDK detects Expo Go and logs, on init: "Offline caching, native errors
 * features are not available in Expo Go." That is the honest limit of Phase 1
 * — a native iOS or Android crash will not be reported, because catching one
 * needs native code Expo Go does not carry. Session Replay is in the same
 * position and says so itself: "not supported in Expo Go. Use EAS Build or
 * `expo prebuild` to enable it."
 *
 * What does work is everything above the JavaScript line: thrown errors,
 * unhandled promise rejections, `captureException`, breadcrumbs, logs, the
 * feedback widget and the React error boundary. In an app whose logic is
 * almost entirely TypeScript, that is the large majority of what can go wrong.
 * Phase 2's development build picks up the native half and Replay for free —
 * no code change here, only a different client.
 */

import * as Sentry from '@sentry/react-native';

import { getBuildInfo, shortBuildId } from './buildInfo';

/**
 * The project's ingestion endpoint.
 *
 * Committed rather than kept in `.env`, and deliberately so: a DSN is
 * write-only. It permits sending events to one project and nothing else — it
 * cannot read an issue back and carries no account privilege. Committing it
 * means reporting works for every tester on the first publish, without anyone
 * having to define an EAS environment variable first.
 *
 * The environment variable still wins when set, so a fork or a scratch project
 * can point somewhere else without editing this file.
 */
const DEFAULT_DSN =
  'https://5850820e154520ca37eaa400ef3de204@o4512050858622976.ingest.de.sentry.io/4512051966967888';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN || DEFAULT_DSN;

/** Whether reporting is on. Read by Settings so a tester can see it. */
export const isSentryEnabled = dsn !== '';

/**
 * Starts Sentry. Called once, at module scope in the root layout, before the
 * app renders — so that an error thrown during the very first render is still
 * reported.
 */
export function initSentry(): void {
  if (!isSentryEnabled) {
    console.log('[sentry] No DSN configured — reporting is off.');
    return;
  }

  const build = getBuildInfo();

  Sentry.init({
    dsn,

    /**
     * Separates a tester's events from a developer's. Without this everything
     * lands in one undifferentiated stream and the preview signal is lost.
     */
    environment:
      build.branch ?? (build.isDevelopment ? 'development' : 'unknown'),

    /**
     * Ties an event back to an exact publish. It is the same string Settings
     * shows and a tester pastes into the feedback form, which is the point:
     * the two must agree or the correlation is worthless.
     */
    release: `deep-pockets@${build.appVersion}+${shortBuildId(build)}`,
    dist: build.updateId ?? undefined,

    /**
     * Deliberately on in development too.
     *
     * The earlier version of this file disabled reporting whenever the bundle
     * came from a local dev server, to keep a developer's noise out of the
     * dashboard. That turned out to be a trap: the "Send test error" button in
     * Settings is how the pipeline gets verified, and against `expo start` it
     * would have silently done nothing and looked like a broken DSN. Filtering
     * by the `environment` tag above achieves the same separation without
     * making the thing untestable.
     */
    enabled: true,

    /**
     * Off, against Sentry's onboarding default.
     *
     * Turning it on attaches IP address and user context to every event. The
     * testers are students recruited for a trial: there is no consent screen
     * in front of them and no way to decline a report they did not know was
     * being sent. This codebase also makes privacy claims it should hold
     * itself to — the session lives in the keychain rather than AsyncStorage
     * specifically so a bearer credential is not left readable on disk, and
     * collecting handset IP addresses on the quiet would undercut that.
     *
     * Nothing Phase 1 needs is lost. The `update_id`, `branch`, `device` and
     * `os` tags below already answer "which build was this?", which is the
     * question that actually gets asked. And when a tester chooses to use the
     * feedback widget, whatever they type is theirs to volunteer — consent
     * they gave, rather than data taken by default.
     */
    sendDefaultPii: false,

    /** Structured logs alongside errors. */
    enableLogs: true,

    /**
     * Performance tracing sampled at 20%. Seven testers cannot generate enough
     * volume to matter financially, but full tracing on a metered South
     * African data plan is a cost the tester pays, not us.
     */
    tracesSampleRate: 0.2,

    /**
     * Session Replay. Inert in Expo Go — the integration disables itself and
     * warns — so these sample rates only start meaning anything once Phase 2
     * produces a development build. Configured now so that day needs no edit.
     */
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1,

    integrations: [
      Sentry.mobileReplayIntegration(),
      /**
       * Works in Expo Go. Complements the Tally form rather than replacing it:
       * this one attaches the event automatically, which is the difference
       * between a report we can act on and one we have to chase.
       */
      Sentry.feedbackIntegration(),
    ],
  });

  // Every event carries the build identity as tags, so the dashboard can be
  // filtered by "which publish" without digging into each event's payload.
  Sentry.setTag('runtime', build.runtime);
  Sentry.setTag('update_id', build.updateId ?? 'none');
  Sentry.setTag('branch', build.branch ?? 'none');
  Sentry.setTag('device', build.device);
  Sentry.setTag('os', build.os);
}

/**
 * Throws a deliberate error, to prove the pipeline end to end.
 *
 * Wired to a button in Settings rather than run automatically: the point is to
 * confirm that an error raised on a real handset, on a real network, arrives
 * in the dashboard. Nothing short of pressing it on a phone proves that.
 */
export function sendTestError(): void {
  Sentry.captureException(
    new Error(
      `Deep Pockets test error — ${shortBuildId(getBuildInfo())} — ${new Date().toISOString()}`
    )
  );
}

export { Sentry };
