// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://omamobile.org",
  output: "static",
  trailingSlash: "ignore",
  // docs/INSTALL.md in the main repository, which every release bundle carries,
  // sends people to /download.
  redirects: { "/download": "/install/" },
  vite: {
    build: {
      // Never inline scripts into the page: the server's Content-Security-Policy
      // (script-src 'self') blocks inline scripts, so they must ship as files.
      assetsInlineLimit: 0,
    },
  },
});
