# Security posture (NFR4)

*Written 2026-09-28, when the NFR4 wording was agreed. For the team and the deck.*

## What NFR4 says now

> Credentials are held in the platform keystore (iOS Keychain / Android Keystore). Data at rest is protected by the operating system's file-based encryption (AES-256 on current iOS and Android), which is tied to the device lock screen. The app PIN controls access to the app and is stored as a salted, iterated hash. Traffic is HTTPS over TLS 1.2 or higher, with TLS 1.3 negotiated with the backend. Row-level security limits every server row to its owner.

The deck's earlier wording ("AES-256 on local files tied to PIN/biometrics; TLS 1.3 in transit") could not be met in Expo Go, and claiming it would not be honest.

## What is built

| Part | What it is | Where |
| --- | --- | --- |
| Session credential | The Supabase session in SecureStore (iOS Keychain, Android Keystore-backed storage), chunked to fit | `src/lib/secureSessionStorage.ts` |
| The PIN | Salted PBKDF2-SHA256, 10 000 iterations, 16-byte salt, stored `pbkdf2-sha256$<iterations>$<salt>$<key>`; the old unsalted SHA-256 still opens and is replaced on the next right PIN | `src/lib/pinHash.ts`, `src/lib/pin.ts` |
| Wrong PINs | The fifth wrong PIN in a row — on the lock, the override, Change PIN or Delete account, and across restarts — signs the student out; the password is the way back and clears the count. A warning shows at two left | `src/lib/pinAttempts.ts` |
| Data at rest | The SQLite file sits in the app's sandbox under the operating system's file-based encryption, which unlocks with the device lock screen, not the app PIN | platform |
| In transit | HTTPS to Supabase; the endpoint negotiates TLS 1.3 by default and still accepts 1.2 (probed 2026-09-28) | platform |
| Server | Row-level security on every table the app writes; the welfare table has no user column and no client access at all | `supabase/schema_v4.sql`, migrations |
| What never leaves the phone | The PIN hash, the biometric choice, what a spend was bought at, welfare codes | `src/db/schema.ts`, `src/lib/welfareCodes.ts` |

## What is not possible in Expo Go, and why

- **An encrypted database file (SQLCipher).** expo-sqlite's SQLCipher build needs a native (development) build; Expo Go ships the standard one.
- **Certificate pinning, and refusing TLS 1.2.** Both need native network configuration Expo Go does not load.
- **A PIN that resists an offline attack.** A four-digit PIN is ten thousand guesses. Salt and iterations make each guess cost something and stop one pre-computed table serving every phone; they do not make ten thousand guesses slow for someone holding the database file. So the PIN is described as controlling access to the app, never as encrypting anything, and the on-phone guessing limit is the five-wrong-PINs sign-out.

## The PIN's cost

10 000 iterations take about 40 ms on a development laptop (V8). A phone's JavaScript engine has no JIT and is several times slower. Settings → Measure performance times one PIN check on the handset ("PIN check"), and that figure is what should set `PIN_ITERATIONS`: the stored format carries its own iteration count, so raising it re-hashes each PIN on its next right entry without breaking any.
