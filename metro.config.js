const { getSentryExpoConfig } = require("@sentry/react-native/metro");

const config = getSentryExpoConfig(__dirname);

/**
 * `.sql` is a source file here.
 *
 * `src/db/migrations/migrations.js` imports the generated migrations as
 * modules, and Metro will not resolve a path it does not recognise as source.
 * `babel.config.js` holds the other half — the inline-import plugin that turns
 * each resolved `.sql` into a string. Neither half works alone.
 */
config.resolver.sourceExts.push("sql");

module.exports = config;
