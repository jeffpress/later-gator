import type { APIRoute } from "astro";
import { deleteArticle, toggleArticleStatus } from "../../../lib/db";

/**
 * PATCH /api/articles/:id - Toggle read status
 */
export const PATCH: APIRoute = async ({ params, locals }) => {
  const runtime = locals.runtime;
  const db = runtime.env.DB;
  const id = params.id;

  if (!id) {
    return new Response(JSON.stringify({ error: "Article ID is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    await toggleArticleStatus(db, id);
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error toggling article:", error);
    return new Response(JSON.stringify({ error: "Failed to update article" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};

/**
 * DELETE /api/articles/:id - Delete an article
 */
export const DELETE: APIRoute = async ({ params, locals }) => {
  const runtime = locals.runtime;
  const db = runtime.env.DB;
  const r2 = runtime.env.R2;
  const id = params.id;

  if (!id) {
    return new Response(JSON.stringify({ error: "Article ID is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    await deleteArticle(db, r2, id);
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error deleting article:", error);
    return new Response(JSON.stringify({ error: "Failed to delete article" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
