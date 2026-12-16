import type { D1Migration } from '@cloudflare/vitest-pool-workers';
import type { RoomDO } from './room/RoomDO';

export interface Env {
  DB: D1Database;
  ROOM: DurableObjectNamespace<RoomDO>;
  ASSETS?: Fetcher;
  PBKDF2_ITERATIONS?: string;
  DAILY_QUOTA_LIMIT?: string;
  APP_VERSION?: string;
  TEST_MIGRATIONS?: D1Migration[];
}
