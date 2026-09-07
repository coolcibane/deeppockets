/// Configuration that comes from outside the source tree.
///
/// Keys are read at compile time, from the `.env` file the README describes:
///
/// ```bash
/// flutter run --dart-define-from-file=.env
/// ```
///
/// Flutter reads a `KEY=value` file directly with that flag, which is why there
/// is no dotenv package here and nothing parses `.env` at runtime. That matters
/// for two reasons. A runtime parser needs `.env` bundled as an asset, and an
/// asset ships inside the APK where anyone can read it; and a missing file
/// would then be a startup crash rather than a compile-time default.
///
/// Every key defaults to the empty string. **Absent is a supported state, not
/// an error** — the app is offline-first and every feature that uses a key here
/// is an enhancement with a working path when the key is missing.
class Env {
  const Env._();

  /// Groq, for the optional rewrite of a recommendation's reason string.
  /// Empty when the app was built without a key, in which case the reason
  /// service uses its templates and never touches the network.
  static const String groqApiKey = String.fromEnvironment('GROQ_API_KEY');

  /// Supabase sync (NFR-08). Not read yet.
  static const String supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const String supabaseAnonKey =
      String.fromEnvironment('SUPABASE_ANON_KEY');

  /// A key that is present and is not the placeholder from `.env.example`.
  ///
  /// The example file ships with `your-groq-api-key-here` in it, and someone
  /// who copies it without editing should get the template path rather than a
  /// round trip that is going to 401.
  static bool isConfigured(String value) =>
      value.isNotEmpty && !value.contains('your-');
}
