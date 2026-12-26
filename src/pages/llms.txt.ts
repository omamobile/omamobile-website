// A plain-text guide to the site for AI tools (llmstxt.org), built from the
// same data as the pages, so its scores can't drift from theirs.
import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { ordered, score, REPO_URL } from "../lib/devices";

export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const doc = (path: string) => `${REPO_URL}/blob/main/${path}`;
  const posts = (await getCollection("news")).sort((a, b) => +b.data.published - +a.data.published);
  const line = (s: string) => s.replace(/\s+/g, " ").trim();
  const text = `# Omamobile

> Native Omarchy on phones: Arch Linux ARM, Hyprland and Omarchy's own apps on a mainline Linux kernel, with no Android underneath.

Omamobile is an independent community project built on Omarchy, not an official Omarchy project. Its code is MIT licensed. Each phone below has a score: how many of its parts work, as verified on real hardware. "Partial" and "testing" parts don't count as working.

## Phones

${ordered.map((d) => {
  const { works, more } = score(d);
  return `- [${d.title}](${url(`/devices/${d.codename}/`)}): ${d.codename}, ${d.soc}. ${works}${more && ` (${more.replace(" · ", ", ")})`}.`;
}).join("\n")}

## Documentation

- [Compare every phone](${url("/devices/")}): the status of each part on each phone, and the phones the project would like to support
- [Install](${url("/install/")}): the ways to install it, what each one needs, and what happens to the phone
- [Download](${url("/download/")}): the phones with a finished release, and its files
- [Install guide](${doc("docs/INSTALL.md")}): how to install it, and the way back to stock Android
- [Device status source](${doc("docs/DEVICES.md")}): the file every score on this site is built from
- [Roadmap](${doc("docs/ROADMAP.md")}): what is still missing and the order it is planned in
- [Contributor guide](${doc("CONTRIBUTING.md")}): how to help, or bring it to another phone
- [Source code](${REPO_URL})

## News

${posts.map((p) => `- [${line(p.data.title)}](${url(`/news/${p.id}/`)}) (${p.data.published.toISOString().slice(0, 10)})${p.data.summary && `: ${line(p.data.summary)}`}`).join("\n")}

## Optional

- [RSS feed](${url("/rss.xml")})
- [Sitemap](${url("/sitemap.xml")})
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
