/**
 * Which build am I looking at?
 *
 * A tester who says "it crashed on the shop screen" has told us almost
 * nothing. A tester who says "it crashed, update `a1b2c3…`, branch preview" has
 * told us everything, because that identifier names an exact bundle in the EAS
 * dashboard. This module's whole job is to make that identifier available on
 * screen and cheap to copy.
 *
 * # Why `Constants.manifest2` and not just `Updates`
 *
 * The obvious source is `expo-updates`, and in a real build it is the right
 * one. But Phase 1 distributes through Expo Go, and in Expo Go the
 * `expo-updates` module is disabled: `Updates.updateId`, `Updates.channel`,
 * `Updates.runtimeVersion` and `Updates.createdAt` are all documented to
 * return `null` there. Reading only that API would leave every tester's
 * Settings screen saying "unknown", which defeats the point.
 *
 * Expo Go does still receive the update manifest it loaded, and exposes it as
 * `Constants.manifest2`. That object carries `id` — the update ID — along with
 * `createdAt`, `runtimeVersion`, and a `metadata.branchName`. So each field
 * below reads `Updates` first, because that is authoritative when it works,
 * and falls back to the manifest, which is what actually answers in Expo Go.
 */

import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

/** Everything the Settings screen shows, resolved once. */
export interface BuildInfo {
  /** From the app config. The human-facing version, e.g. `1.0.0`. */
  appVersion: string;
  /**
   * The EAS Update ID: the identifier that names one exact publish. Null only
   * when running against a local dev server, which has never been published.
   */
  updateId: string | null;
  /** The EAS Update branch the publish came from, e.g. `preview`. */
  branch: string | null;
  /** When that update was published. */
  publishedAt: Date | null;
  /** `exposdk:57.0.0` for an Expo Go publish. */
  runtimeVersion: string | null;
  /** The commit CI published from, when CI published it. */
  commitSha: string | null;
  /** Where this JavaScript is running: Expo Go, a dev build, or a binary. */
  runtime: 'Expo Go' | 'development build' | 'standalone build' | 'unknown';
  /** The Expo Go version, when that is the host. */
  hostVersion: string | null;
  /** Whether the bundle came from a server rather than a publish. */
  isDevelopment: boolean;
  device: string;
  os: string;
}

/**
 * The manifest Expo Go loaded, when it loaded one.
 *
 * Typed loosely on purpose: `metadata` is declared as a bare string map, so
 * `branchName` has to be read defensively rather than trusted to exist.
 */
function manifestMetadata(): Record<string, string> {
  const metadata = Constants.manifest2?.metadata;
  return typeof metadata === 'object' && metadata !== null
    ? (metadata as Record<string, string>)
    : {};
}

function describeRuntime(): BuildInfo['runtime'] {
  switch (Constants.executionEnvironment) {
    case ExecutionEnvironment.StoreClient:
      // Expo Go and a dev client both report `storeClient`; only Expo Go
      // reports its own version in `expoVersion`.
      return Constants.expoVersion === null ? 'development build' : 'Expo Go';
    case ExecutionEnvironment.Standalone:
      return 'standalone build';
    case ExecutionEnvironment.Bare:
      return 'development build';
    default:
      return 'unknown';
  }
}

function describeDevice(): string {
  const model = Device.modelName ?? 'unknown device';
  // A simulator is worth naming: a bug that only reproduces there is a
  // different bug from one on a handset.
  return Device.isDevice ? model : `${model} (simulator)`;
}

function describeOs(): string {
  const name = Device.osName ?? Platform.OS;
  const version = Device.osVersion ?? String(Platform.Version);
  return `${name} ${version}`;
}

function parseDate(value: string | undefined): Date | null {
  if (value === undefined) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Resolves the running build's identity. Cheap, synchronous, no I/O. */
export function getBuildInfo(): BuildInfo {
  const manifest = Constants.manifest2;

  return {
    appVersion: Constants.expoConfig?.version ?? 'unknown',
    updateId: Updates.updateId ?? manifest?.id ?? null,
    branch: Updates.channel ?? manifestMetadata().branchName ?? null,
    publishedAt: Updates.createdAt ?? parseDate(manifest?.createdAt),
    runtimeVersion: Updates.runtimeVersion ?? manifest?.runtimeVersion ?? null,
    commitSha:
      (Constants.expoConfig?.extra?.commitSha as string | undefined) ?? null,
    runtime: describeRuntime(),
    hostVersion: Constants.expoVersion,
    // In Expo Go against a dev server there is no manifest and no update ID;
    // that absence is the most reliable "this is not a publish" signal there
    // is, since `Updates.isEmbeddedLaunch` is true for a published Expo Go
    // update as well.
    isDevelopment: Updates.updateId === null && manifest?.id === undefined,
    device: describeDevice(),
    os: describeOs(),
  };
}

/** The short form: what a tester pastes when asked "which build?". */
export function shortBuildId(info: BuildInfo): string {
  if (info.updateId !== null) return info.updateId.slice(0, 8);
  if (info.commitSha !== null) return info.commitSha.slice(0, 8);
  return 'dev';
}

/**
 * The block a tester copies into the feedback form.
 *
 * Plain text with one fact per line, because it is going into a form field and
 * then into someone's eyes — not into a parser.
 */
export function toClipboardReport(info: BuildInfo): string {
  const lines = [
    `Deep Pockets ${info.appVersion} (${shortBuildId(info)})`,
    `Update:  ${info.updateId ?? 'none — local dev bundle'}`,
    `Branch:  ${info.branch ?? 'n/a'}`,
    `Runtime: ${info.runtimeVersion ?? 'n/a'} via ${info.runtime}`,
    `Device:  ${info.device}`,
    `OS:      ${info.os}`,
  ];
  if (info.publishedAt !== null) {
    lines.push(`Published: ${info.publishedAt.toISOString()}`);
  }
  if (info.commitSha !== null) {
    lines.push(`Commit:  ${info.commitSha}`);
  }
  return lines.join('\n');
}
