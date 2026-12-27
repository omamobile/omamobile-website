// Every page meant for search engines. The installer itself, /install/web/app/, is left out.
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { devices } from "../lib/devices";
import { INSTALLER_WEB_ON } from "../lib/installer-web";

export const GET: APIRoute = async ({ site }) => {
  const posts = await getCollection("news");
  const paths = ["/", "/install/", "/download/", ...(INSTALLER_WEB_ON ? ["/install/web/"] : []), "/devices/", ...devices.map((d) => `/devices/${d.codename}/`), "/news/", ...posts.map((p) => `/news/${p.id}/`)];
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const urls = paths.map((p) => `<url><loc>${esc(new URL(p, site).href)}</loc></url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
