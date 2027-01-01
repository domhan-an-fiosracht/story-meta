// Rewrites relative links in meta/story markdown into site routes,
// so the repo's own hyperlinks work unchanged on the site.
import { visit } from "unist-util-visit";
import path from "node:path";
import { resolveMdLink } from "./routes.mjs";

export default function remarkMdLinks() {
  return (tree, file) => {
    const abs = file.path ? file.path.replace(/\\/g, "/") : null;
    if (!abs) return;
    const marker = "/story-content/";
    const idx = abs.indexOf(marker);
    if (idx === -1) return;
    const repoPath = abs.slice(idx + marker.length);

    // Links, and images of in-world documents (meta/documents/).
    visit(tree, ["link", "image"], (node, index, parent) => {
      const rewritten = resolveMdLink(repoPath, node.url);
      if (rewritten) {
        node.url = rewritten;
        return;
      }
      // A link to a repo file the site has no page for (a story's own meta/)
      // would only 404: keep its words, drop the link.
      const isRepoFile = node.type === "link" && !/^([a-z]+:|\/|#)/i.test(node.url) && /\.md(#.*)?$/i.test(node.url);
      if (isRepoFile && parent) {
        parent.children.splice(index, 1, ...node.children);
        return index;
      }
    });
  };
}
