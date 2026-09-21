/**
 * The shape of `migrations.js`, which `drizzle-kit generate` writes as
 * JavaScript and therefore ships without types.
 *
 * It matches `MigrationConfig` in `drizzle-orm/expo-sqlite/migrator`, which is
 * not exported from that module — so it is restated here rather than imported.
 * The migrator looks each migration up by a key built from the journal entry's
 * index (`m0000`, `m0001`, …), which is why `migrations` is keyed by string and
 * not by tag.
 */
declare const migrations: {
  journal: {
    entries: {
      idx: number;
      when: number;
      tag: string;
      breakpoints: boolean;
    }[];
  };
  migrations: Record<string, string>;
};

export default migrations;
