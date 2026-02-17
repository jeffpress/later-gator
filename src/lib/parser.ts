import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";
import type { ParseResult } from "./types";

/**
 * Extract readable content from a URL using linkedom + Readability.js
 */
export async function parseArticle(url: string): Promise<ParseResult> {
  // Fetch the page HTML
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; LaterGator/1.0; +https://latergator.zestlabs.dev)",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
  }

  const html = await response.text();

  // Parse with linkedom
  const { document } = parseHTML(html);

  // Set the document URL for Readability
  // linkedom doesn't support setting documentURI directly,
  // so we create a base element
  const base = document.createElement("base");
  base.setAttribute("href", url);
  document.head.appendChild(base);

  // Extract cover image before Readability strips meta tags
  const coverImageUrl = extractCoverImage(document, url);

  // Run Readability
  const reader = new Readability(document as unknown as Document);
  const article = reader.parse();

  if (!article || !article.content) {
    return {
      title: extractTitle(document),
      byline: null,
      excerpt: null,
      content: null,
      coverImageUrl,
    };
  }

  return {
    title: article.title || null,
    byline: article.byline || null,
    excerpt: article.excerpt || null,
    content: article.content,
    coverImageUrl,
  };
}

/**
 * Extract cover/og image from meta tags
 */
function extractCoverImage(document: any, baseUrl: string): string | null {
  const selectors = [
    'meta[property="og:image"]',
    'meta[name="twitter:image"]',
    'meta[property="og:image:url"]',
  ];

  for (const selector of selectors) {
    const el = document.querySelector(selector);
    if (el) {
      const content = el.getAttribute("content");
      if (content) {
        try {
          return new URL(content, baseUrl).href;
        } catch {
          return content;
        }
      }
    }
  }

  return null;
}

/**
 * Fallback title extraction
 */
function extractTitle(document: any): string | null {
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) return ogTitle.getAttribute("content");

  const titleEl = document.querySelector("title");
  if (titleEl) return titleEl.textContent;

  return null;
}

/**
 * Compute word count from HTML content
 */
export function computeWordCount(html: string): number {
  // Strip HTML tags and count words
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return 0;
  return text.split(/\s+/).length;
}

/**
 * Estimate reading time in minutes (average 238 wpm)
 */
export function estimateReadTime(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 238));
}

/**
 * Extract domain from URL
 */
export function extractDomain(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
