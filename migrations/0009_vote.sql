-- HaniaVote: quick polls for a family or a group. No accounts: a device key votes once, and the poll's own secret manages it.
CREATE TABLE IF NOT EXISTS vpoll (id TEXT PRIMARY KEY, adm TEXT NOT NULL, dev TEXT NOT NULL, q TEXT NOT NULL, mode TEXT NOT NULL, anon INTEGER NOT NULL DEFAULT 0, closes INTEGER NOT NULL DEFAULT 0, closed INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, exp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS vopt (poll TEXT NOT NULL, i INTEGER NOT NULL, t TEXT NOT NULL, PRIMARY KEY (poll, i));
CREATE TABLE IF NOT EXISTS vvote (poll TEXT NOT NULL, dev TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', picks TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (poll, dev));
CREATE INDEX IF NOT EXISTS vpoll_dev ON vpoll (dev, created);
CREATE INDEX IF NOT EXISTS vpoll_exp ON vpoll (exp);
