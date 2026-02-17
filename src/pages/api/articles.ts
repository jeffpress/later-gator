import type { APIRoute } from "astro";
import { createArticle, updateArticleParsed, updateArticleFailed } from "../../lib/db";
import { parseArticle, computeWordCount, estimateReadTime, extractDomain } from "../../lib/parser";

/**
 * POST /api/articles - Save a new article
 * Body: { url: string }
 */
export const POST: APIRoute = async ({ request, locals }) => {
  const runtime = locals.runtime;
  const db = runtime.env.DB;
  const r2 = runtime.env.R2;

  try {
    const body = await request.json();
    const url = body?.url?.trim();

    if (!url) {
      return new Response(JSON.stringify({ error: "URL is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Validate URL
    try {
      new URL(url);
    } catch {
      return new Response(JSON.stringify({ error: "Invalid URL" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const domain = extractDomain(url);

    // Create article record (pending)
    const id = await createArticle(db, url, domain);

    // Parse the article
    try {
      const parsed = await parseArticle(url);

      if (parsed.content) {
        const wordCount = computeWordCount(parsed.content);
        const readTime = estimateReadTime(wordCount);

        await updateArticleParsed(db, r2, id, {
          title: parsed.title,
          byline: parsed.byline,
          excerpt: parsed.excerpt,
          contentHtml: parsed.content,
          coverImageUrl: parsed.coverImageUrl,
          wordCount,
          estimatedReadMinutes: readTime,
        });
      } else {
        // Parsing failed - save as bookmark only
        await updateArticleFailed(db, id, parsed.title);
      }
    } catch (parseError) {
      console.error("Parse error:", parseError);
      await updateArticleFailed(db, id, null);
    }

    return new Response(JSON.stringify({ id, success: true }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error saving article:", error);
    return new Response(
      JSON.stringify({ error: "Failed to save article" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};
