# Distribution — Phase 1

Seven testers, their own phones, their own networks. No Apple Developer
account, no TestFlight, no development build. The client is **Expo Go** and the
"build" is the publish itself.

---

## The one thing that will surprise you

Since **12 May 2026**, Expo Go will only load a project published to EAS Update
if the signed-in Expo account **owns the project or belongs to the organisation
that owns it**
([changelog](https://expo.dev/changelog/expo-go-loading-changes-may-2026)).

A bare link to a stranger's phone no longer works. Each tester needs:

1. A free Expo account.
2. An invitation to the organisation that owns `deep-pockets`, accepted.
3. Expo Go installed, signed in with that account.

That is three minutes per tester, once. It costs nothing — Expo's free tier
covers organisation members — and it still avoids everything the phase was
meant to avoid: no Apple Developer Program, no TestFlight review, no APK to
sideload.

> If inviting seven people to the org is unacceptable, the alternative is a
> development build distributed internally, which needs an Apple Developer
> account for the iOS half. That is a Phase 2 decision, not a Phase 1 one.

---

## One-time setup (maintainer)

### 1. Log in and create the EAS project

```sh
npx eas-cli login
npx eas-cli init
```

`eas init` prints a project ID. Because `app.config.ts` is a *dynamic* config,
the CLI cannot write that ID into it — paste it in by hand:

```ts
// app.config.ts
const EAS_PROJECT_ID = 'the-uuid-eas-init-printed';
const EAS_PROJECT_OWNER = 'your-expo-account-or-org-slug';
```

Confirm it took:

```sh
npx expo config --type public | grep -A2 updates
# updates: { url: 'https://u.expo.dev/<your project id>' }
```

### 2. Put the runtime configuration on EAS

The published bundle needs the `EXPO_PUBLIC_` variables inlined at publish
time. Defining them as EAS environment variables means CI holds no secret but
`EXPO_TOKEN`, and that a local `eas update` behaves identically to a CI one.

```sh
npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_URL \
  --value 'https://<project>.supabase.co' \
  --visibility plaintext --environment preview --environment production

npx eas-cli env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
  --value 'sb_publishable_...' \
  --visibility plaintext --environment preview --environment production
```

`plaintext` is the honest visibility for both: each is inlined into a
JavaScript bundle that ships to handsets. Marking them `secret` would imply a
protection that does not exist.

The Sentry DSN needs no variable — it is committed in
[`src/lib/sentry.ts`](../src/lib/sentry.ts), for the same reason: a DSN is
write-only, so committing it costs nothing and means error reporting works on
the very first publish. `EXPO_PUBLIC_SENTRY_DSN` overrides it if a fork needs a
different project.

### 3. Invite the testers

expo.dev → your organisation → **Members** → invite each tester's email.

### 4. Publish

```sh
npx eas-cli update --branch preview --environment preview --message "first publish"
```

The command prints a QR code and a URL. Send that to the testers.

### 5. Wire CI

Create a token at <https://expo.dev/settings/access-tokens>, then add it to the
repository at **Settings → Secrets and variables → Actions** as `EXPO_TOKEN`.

After that, every push to `main` runs
[`.github/workflows/eas-update.yml`](../.github/workflows/eas-update.yml):
typecheck, tests, then `eas update --branch preview`. No reinstall, nothing for
a tester to do beyond reopening the app.

---

## What a tester does

1. Install **Expo Go** from the App Store or Play Store.
2. Sign in with the Expo account that was invited to the org.
3. Open the link. The project appears under **Projects** in Expo Go thereafter.
4. Sign in to Deep Pockets with the Supabase credentials they were given.

**To get the newest publish, fully close and reopen the app.** Expo Go fetches
on launch, so a backgrounded app can sit on yesterday's bundle indefinitely.

## Reporting a bug

Settings → **Copy build info** → paste into the
[feedback form](https://tally.so/r/kdorrJ). Every individual value on that
screen is tap-to-copy as well. Without the update ID a report cannot be tied to
a bundle, and with seven phones on seven publish states that matters.

---

## Known limits in Expo Go

| | Status |
|---|---|
| Camera, biometrics, SQLite, secure store | Work |
| JavaScript errors → Sentry | Work |
| Native crashes → Sentry | **Not captured.** Needs native code Expo Go lacks |
| Sentry offline caching | **Off.** Events are lost if raised while offline |
| Sentry Session Replay | **Off.** The integration disables itself and warns |
| Sentry feedback widget, logs, tracing | Work |
| `expo-updates` API (`Updates.updateId`, `.channel`) | **Returns `null`.** See below |
| Skia, `expo-glass-effect` | Present in `package.json`, unused. See below |
| Web | **Not a target.** Dropped from `platforms`. See below |
| Expo Go's floating dev button | **Expo Go's, not ours.** See below |

### The floating gear over the content is Expo Go's

Expo Go draws its own small floating launcher over whatever the app renders.
It is most obvious on the placeholder screens — pocket detail, Log spend, the
override gate — because those are a centred `NothingState` with empty space
around it, so there is nothing for it to sit against.

**It is not in the bundle and no app code draws it.** The icon set in
`src/theme/primitives/Icon.tsx` has no gear, cog or sliders glyph, and no
screen passes a `headerAccessory`. Reported once as a defect on those three
screens, and worth writing down so the next person does not go looking for it
in `ScreenShell` as well.

Testers see it too, because Phase 1 distributes through Expo Go — it is the
client's chrome, not the publish's. It goes when Phase 2 produces a
development or production build, and not before.

### Why Settings still shows an update ID

`expo-updates` is disabled in Expo Go, so its constants return `null`. Expo Go
does still expose the manifest it loaded, and `Constants.manifest2` carries
`id`, `createdAt`, `runtimeVersion` and `metadata.branchName`.
[`src/lib/buildInfo.ts`](../src/lib/buildInfo.ts) reads `Updates` first and
falls back to the manifest, so the screen is correct in both worlds.

### Why `runtimeVersion` is the `sdkVersion` policy

Expo Go only runs updates whose runtime matches its own SDK — `exposdk:57.0.0`.
The `sdkVersion` policy produces exactly that string. A custom runtime version,
or the `appVersion` and `fingerprint` policies, all produce updates Expo Go
refuses to load.

The trade-off: that policy only changes when the Expo SDK does, so it cannot
protect against an update calling native code a build does not have. Acceptable
here precisely because there are no builds — Expo Go's native layer is fixed by
the SDK version. **Move to `fingerprint` the day this project gains a
development build.**

### The unused native dependencies

`@shopify/react-native-skia`, `expo-glass-effect`, `@expo/ui` and `moti` are in
`package.json` but imported nowhere in `src/`, so they do not affect Expo Go
today. `@expo/ui` is bundled in Expo Go; Skia and `expo-glass-effect` are not.
If Phase 2's visual work reaches for Skia or the glass effect, that is the
point at which a development build stops being optional.

### Why web was dropped

`eas update` failed in the web static-rendering pass with
`TypeError: SecureStore.getValueWithKeyAsync is not a function`, raised from
`secureSessionStorage` while Supabase restored a session. Static rendering runs
the app in Node, so the tempting fix is `web: { output: 'single' }` to switch
that pass off.

That would have been a lie. `expo-secure-store` declares
`"platforms": ["apple", "android"]` and its web implementation,
`ExpoSecureStore.web.js`, is literally `export default {}`. There is no keychain
in a browser. The crash is not an artefact of prerendering — it is what happens
anywhere this app's auth runs off iOS or Android. Disabling static rendering
would have moved the failure from build time to first page load and shipped a
web bundle that cannot work.

So `platforms: ['ios', 'android']` in `app.config.ts` states the real
constraint. `eas update` accepts only `android`, `ios` or `all` anyway, so no
publishable target is lost.

The `.web.tsx` component variants the template shipped have since been deleted.
The `npm run web` script is still there and will not start. Bringing web back
is a decision, not a config toggle: it means giving `secureSessionStorage` a
browser branch backed by something that exists there — and accepting that it
is not a keychain.
