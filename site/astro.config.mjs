import { defineConfig } from "astro/config";
import remarkMdLinks from "./src/lib/remark-md-links.mjs";
import rehypeForeign from "./src/lib/rehype-foreign.mjs";

export default defineConfig({
  output: "static",
  trailingSlash: "always",
  markdown: {
    remarkPlugins: [remarkMdLinks],
    rehypePlugins: [rehypeForeign],
  },
  vite: {
    resolve: { preserveSymlinks: false },
    server: { fs: { allow: [".."] } },
  },
});
