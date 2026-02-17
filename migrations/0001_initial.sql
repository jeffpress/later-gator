-- Later Gator: Initial Schema
-- MVP 1: Single-user, no auth

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  original_url TEXT NOT NULL,
  domain TEXT,
  title TEXT,
  byline TEXT,
  excerpt TEXT,
  cover_image_url TEXT,
  content_html TEXT,
  r2_content_key TEXT,
  word_count INTEGER,
  estimated_read_minutes INTEGER,
  read_status TEXT NOT NULL DEFAULT 'unread' CHECK (read_status IN ('unread', 'archived')),
  parse_status TEXT NOT NULL DEFAULT 'pending' CHECK (parse_status IN ('pending', 'parsed', 'failed')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_articles_read_status ON articles(read_status);
CREATE INDEX IF NOT EXISTS idx_articles_created_at ON articles(created_at DESC);
