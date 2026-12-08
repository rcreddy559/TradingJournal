import { CURRENT_USER_STORAGE_KEY } from "../../../shared/constants";

const safeParse = <T>(value: string | null, fallback: T): T => {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

/**
 * Scopes a storage key to the currently logged-in user so that multiple
 * users on the same browser keep separate trades, strategies and settings.
 * Falls back to the bare key when no user is active.
 */
const scopedKey = (key: string): string => {
  const user = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
  return user ? `u:${user}:${key}` : key;
};

export const SCHEMA_VERSION = 1;
const SCHEMA_VERSION_KEY = "schema-version";

/**
 * Migrations keyed by the version they upgrade FROM (index 0 upgrades v0 -> v1).
 * Each receives a raw read/write pair scoped to the active user.
 */
export interface MigrationContext {
  read: <T>(key: string, fallback: T) => T;
  write: <T>(key: string, value: T) => boolean;
}
export type Migration = (ctx: MigrationContext) => void;

const migrations: Migration[] = [
  // v0 -> v1: legacy unversioned data; shape is unchanged, just stamp it.
  () => {},
];

export type StorageErrorListener = (error: unknown, key: string) => void;
const errorListeners = new Set<StorageErrorListener>();

/** Subscribe to failed writes (quota exceeded, private mode, etc.). */
const onWriteError = (listener: StorageErrorListener): (() => void) => {
  errorListeners.add(listener);
  return () => errorListeners.delete(listener);
};

const rawRead = <T>(key: string, fallback: T): T => {
  try {
    return safeParse<T>(localStorage.getItem(scopedKey(key)), fallback);
  } catch {
    return fallback;
  }
};

/** Returns true when persisted; false (and notifies listeners) on failure. */
const rawWrite = <T>(key: string, value: T): boolean => {
  try {
    localStorage.setItem(scopedKey(key), JSON.stringify(value));
    return true;
  } catch (error) {
    errorListeners.forEach((listener) => listener(error, key));
    return false;
  }
};

const migratedScopes = new Set<string>();

const migrate = (
  list: Migration[] = migrations,
  targetVersion: number = list.length,
): void => {
  const stored = rawRead<number>(SCHEMA_VERSION_KEY, 0);
  let version = typeof stored === "number" && stored >= 0 ? stored : 0;
  if (version >= targetVersion) return;
  while (version < targetVersion) {
    try {
      list[version]({ read: rawRead, write: rawWrite });
    } catch {
      return;
    }
    version += 1;
  }
  rawWrite(SCHEMA_VERSION_KEY, version);
};

const ensureMigrated = (): void => {
  const scope = scopedKey(SCHEMA_VERSION_KEY);
  if (migratedScopes.has(scope)) return;
  migratedScopes.add(scope);
  migrate();
};

const read = <T>(key: string, fallback: T): T => {
  ensureMigrated();
  return rawRead(key, fallback);
};

const write = <T>(key: string, value: T): boolean => {
  ensureMigrated();
  return rawWrite(key, value);
};

export const journalDb = {
  read,
  write,
  onWriteError,
  migrate,
};
