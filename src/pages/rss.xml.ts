// The news as an RSS feed, from the same posts as the news pages.
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const GET: APIRoute = async ({ site }) => {
  const posts = (await getCollection("news")).sort((a, b) => +b.data.published - +a.data.published);
  const items = posts.map((p) => {
    const url = new URL(`/news/${p.id}/`, site).href;
    return `<item><title>${esc(p.data.title)}</title><link>${esc(url)}</link><guid>${esc(url)}</guid><pubDate>${p.data.published.toUTCString()}</pubDate><description>${esc(p.data.summary)}</description></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Omamobile news</title><link>${new URL("/news/", site).href}</link><description>Omamobile project news.</description><language>en</language>
<atom:link href="${new URL("/rss.xml", site).href}" rel="self" type="application/rss+xml"/>
${items.join("\n")}
</channel></rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
};
