-- A group of product pages from different stores that are the same product: one price to watch, the cheapest of them.
CREATE TABLE IF NOT EXISTS wgrp (dev TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, target REAL NOT NULL DEFAULT 0, base REAL NOT NULL DEFAULT 0, told REAL, added INTEGER NOT NULL, PRIMARY KEY (dev, id));
ALTER TABLE wlink ADD COLUMN grp TEXT NOT NULL DEFAULT '';
