import type { Article } from "./types";

const CONTENT_SIZE_THRESHOLD = 100 * 1024; // 100KB

/**
 * Generate a simple unique ID
 */
function generateId(): string {
  return crypto.randomUUID();
}

/**
 * Save a new article (initially as pending)
 */
export async function createArticle(
  db: D1Database,
  url: string,
  domain: string
): Promise<string> {
  const id = generateId();
  const now = Math.floor(Date.now() / 1000);

  await db
    .prepare(
      `INSERT INTO articles (id, original_url, domain, parse_status, created_at, updated_at)
       VALUES (?, ?, ?, 'pending', ?, ?)`
    )
    .bind(id, url, domain, now, now)
    .run();

  return id;
}

/**
 * Update article with parsed content
 */
export async function updateArticleParsed(
  db: D1Database,
  r2: R2Bucket,
  id: string,
  data: {
    title: string | null;
    byline: string | null;
    excerpt: string | null;
    contentHtml: string | null;
    coverImageUrl: string | null;
    wordCount: number;
    estimatedReadMinutes: number;
  }
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  let contentHtml = data.contentHtml;
  let r2ContentKey: string | null = null;

  // If content is large, store in R2
  if (contentHtml && new TextEncoder().encode(contentHtml).length > CONTENT_SIZE_THRESHOLD) {
    r2ContentKey = `articles/${id}/content.html`;
    await r2.put(r2ContentKey, contentHtml);
    contentHtml = null; // Don't store in D1
  }

  await db
    .prepare(
      `UPDATE articles
       SET title = ?, byline = ?, excerpt = ?, cover_image_url = ?,
           content_html = ?, r2_content_key = ?,
           word_count = ?, estimated_read_minutes = ?,
           parse_status = 'parsed', updated_at = ?
       WHERE id = ?`
    )
    .bind(
      data.title,
      data.byline,
      data.excerpt,
      data.coverImageUrl,
      contentHtml,
      r2ContentKey,
      data.wordCount,
      data.estimatedReadMinutes,
      now,
      id
    )
    .run();
}

/**
 * Mark article as failed to parse
 */
export async function updateArticleFailed(
  db: D1Database,
  id: string,
  title: string | null
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      `UPDATE articles SET title = ?, parse_status = 'failed', updated_at = ? WHERE id = ?`
    )
    .bind(title, now, id)
    .run();
}

/**
 * Get all articles sorted by newest first
 */
export async function getArticles(
  db: D1Database,
  status?: "unread" | "archived"
): Promise<Article[]> {
  let query = `SELECT * FROM articles`;
  const params: string[] = [];

  if (status) {
    query += ` WHERE read_status = ?`;
    params.push(status);
  }

  query += ` ORDER BY created_at DESC`;

  const result = await db
    .prepare(query)
    .bind(...params)
    .all<Article>();

  return result.results;
}

/**
 * Get a single article by ID
 */
export async function getArticle(
  db: D1Database,
  id: string
): Promise<Article | null> {
  const result = await db
    .prepare(`SELECT * FROM articles WHERE id = ?`)
    .bind(id)
    .first<Article>();

  return result || null;
}

/**
 * Get article content (from D1 or R2)
 */
export async function getArticleContent(
  db: D1Database,
  r2: R2Bucket,
  id: string
): Promise<{ article: Article; content: string | null } | null> {
  const article = await getArticle(db, id);
  if (!article) return null;

  let content = article.content_html;

  // If content is in R2, fetch it
  if (!content && article.r2_content_key) {
    const obj = await r2.get(article.r2_content_key);
    if (obj) {
      content = await obj.text();
    }
  }

  return { article, content };
}

/**
 * Delete an article
 */
export async function deleteArticle(
  db: D1Database,
  r2: R2Bucket,
  id: string
): Promise<void> {
  const article = await getArticle(db, id);
  if (!article) return;

  // Clean up R2 content if exists
  if (article.r2_content_key) {
    await r2.delete(article.r2_content_key);
  }

  await db.prepare(`DELETE FROM articles WHERE id = ?`).bind(id).run();
}

/**
 * Toggle article read status
 */
export async function toggleArticleStatus(
  db: D1Database,
  id: string
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      `UPDATE articles
       SET read_status = CASE WHEN read_status = 'unread' THEN 'archived' ELSE 'unread' END,
           updated_at = ?
       WHERE id = ?`
    )
    .bind(now, id)
    .run();
}
