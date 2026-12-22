-- One counter row per UTC day and environment. Never store event records or user keys.
CREATE TABLE IF NOT EXISTS daily (
  day TEXT NOT NULL,
  site TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  streams INTEGER NOT NULL DEFAULT 0,
  relayed INTEGER NOT NULL DEFAULT 0,
  grants INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(day,site)
);
