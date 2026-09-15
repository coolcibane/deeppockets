// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_align_to_schema_v4.sql';

  export default {
    journal,
    migrations: {
      m0000
    }
  }
  