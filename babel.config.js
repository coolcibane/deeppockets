/**
 * Babel, which exists in this project for exactly one reason: `.sql` files.
 *
 * `src/db/migrations/migrations.js` — written by `drizzle-kit generate` and
 * read by `drizzle-orm/expo-sqlite/migrator` — imports each migration as a
 * module. A React Native bundle has no filesystem to read them from at
 * runtime, so `babel-plugin-inline-import` turns each `import … from './x.sql'`
 * into the file's contents as a string literal at build time. Without it the
 * import resolves to nothing and the device applies no migrations.
 *
 * `metro.config.js` has the matching half: Metro will not resolve a `.sql`
 * path at all unless `sql` is in `resolver.sourceExts`. Both are needed, and
 * changing one without the other fails silently rather than loudly.
 *
 * Everything else is `babel-preset-expo`'s default, which is what this project
 * had before this file existed.
 */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
