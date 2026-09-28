// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_align_to_schema_v4.sql';
import m0001 from './0001_pocket_template_icon_key.sql';
import m0002 from './0002_catalogue.sql';
import m0003 from './0003_shopping_lists.sql';
import m0004 from './0004_sync_deletion.sql';
import m0005 from './0005_sponsored_offers.sql';
import m0006 from './0006_user_preference.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003,
m0004,
m0005,
m0006
    }
  }
  