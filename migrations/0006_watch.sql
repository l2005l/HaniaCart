-- HaniaWatch: follow products across every chain we load prices for. A device key, no household and no sign-in.
CREATE TABLE IF NOT EXISTS wdev (id TEXT PRIMARY KEY, created INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS wlist (
  dev TEXT NOT NULL, code TEXT NOT NULL, name TEXT NOT NULL, target REAL NOT NULL DEFAULT 0, base REAL NOT NULL DEFAULT 0,
  told REAL, added INTEGER NOT NULL, PRIMARY KEY (dev, code));
CREATE INDEX IF NOT EXISTS wlist_code ON wlist (code);
-- the lowest price seen each day, only for products somebody follows
CREATE TABLE IF NOT EXISTS whist (code TEXT NOT NULL, day TEXT NOT NULL, min REAL NOT NULL, chain TEXT NOT NULL DEFAULT '', PRIMARY KEY (code, day));
CREATE TABLE IF NOT EXISTS wpush (id TEXT PRIMARY KEY, endpoint TEXT NOT NULL, dev TEXT NOT NULL, msg TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL);
