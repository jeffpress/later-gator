export interface Article {
  id: string;
  original_url: string;
  domain: string | null;
  title: string | null;
  byline: string | null;
  excerpt: string | null;
  cover_image_url: string | null;
  content_html: string | null;
  r2_content_key: string | null;
  word_count: number | null;
  estimated_read_minutes: number | null;
  read_status: "unread" | "archived";
  parse_status: "pending" | "parsed" | "failed";
  created_at: number;
  updated_at: number;
}

export interface ParseResult {
  title: string | null;
  byline: string | null;
  excerpt: string | null;
  content: string | null;
  coverImageUrl: string | null;
}
