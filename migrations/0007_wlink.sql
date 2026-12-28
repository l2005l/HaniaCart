-- HaniaWatch by link: a product page from any store (clothes, electronics...) whose price we read every few hours.
CREATE TABLE IF NOT EXISTS wlink (
  dev TEXT NOT NULL, id TEXT NOT NULL, url TEXT NOT NULL, host TEXT NOT NULL, name TEXT NOT NULL,
  price REAL, cur TEXT NOT NULL DEFAULT 'ILS', target REAL NOT NULL DEFAULT 0, base REAL NOT NULL DEFAULT 0, told REAL,
  checked INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0, added INTEGER NOT NULL, PRIMARY KEY (dev, id));
CREATE INDEX IF NOT EXISTS wlink_checked ON wlink (checked);
CREATE TABLE IF NOT EXISTS wlhist (dev TEXT NOT NULL, id TEXT NOT NULL, day TEXT NOT NULL, price REAL NOT NULL, PRIMARY KEY (dev, id, day));
