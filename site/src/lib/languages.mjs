// Languages other than the narration's. A universe declares one with a lore
// file, meta/<name>.md, whose frontmatter says `type: language`:
//
//   name: Kesh
//   type: language
//   lang: x-kesh          # the code chapters use: <span lang="x-kesh">
//   font: kesh.woff2      # optional; a file in the repo's fonts/ folder
//
// Any table in its body headed "| Term | Meaning |" is the lexicon: one term
// per row, meaning optional. A "Known" column (`ch 5`, or `<story-slug> ch 5`)
// says where the point-of-view character learns the meaning: before that
// chapter of that story the word is marked but its meaning is withheld. Read straight from disk (not the content layer)
// because the markdown plugin needs it while pages are being rendered.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseFrontmatter } from "@astrojs/markdown-remark";

let cached;

const plain = (s) =>
  s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\\\|/g, "|")
    .trim();

// Straight and curly apostrophes are the same letter.
export const fold = (s) => s.replace(/[\u2019\u02BC]/g, "'").toLowerCase();

// "ch 5" -> { story: null, ch: 5 } (null = the first story); "crossing ch 5" names one.
function knownFrom(cell) {
  const m = plain(cell ?? "").match(/^(?:([a-z0-9-]+)\s+)?ch\.?\s*(\d+)$/i);
  return m ? { story: m[1]?.toLowerCase() ?? null, ch: +m[2] } : null;
}

function lexicon(body) {
  const terms = new Map();
  let inTable = false;
  let knownCol = -1;
  for (const line of body.split("\n")) {
    const cells = line.trim().startsWith("|") ? line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim()) : null;
    if (!cells) { inTable = false; continue; }
    if (!inTable) {
      inTable = /^term$/i.test(cells[0]) && /^meaning$/i.test(cells[1] ?? "");
      knownCol = cells.findIndex((c) => /^known$/i.test(c));
      continue;
    }
    if (/^:?-+:?$/.test(cells[0])) continue;
    const term = plain(cells[0]);
    if (term) terms.set(fold(term), { meaning: plain(cells[1] ?? ""), known: knownCol > 0 ? knownFrom(cells[knownCol]) : null });
  }
  return terms;
}

// The story a bare "ch N" means: the first in the reading order.
let first;
export function firstStory() {
  if (first !== undefined) return first;
  const dir = resolve(process.cwd(), "story-content/story");
  const dirs = existsSync(dir) ? readdirSync(dir).filter((d) => /^\d+-/.test(d)).sort() : [];
  return (first = dirs[0]?.replace(/^\d+-/, "") ?? null);
}

export function languages() {
  if (cached) return cached;
  cached = [];
  const dir = resolve(process.cwd(), "story-content/meta");
  if (!existsSync(dir)) return cached;
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
    const { frontmatter, content } = parseFrontmatter(readFileSync(resolve(dir, f), "utf8"));
    if (frontmatter?.type !== "language" || !frontmatter.lang) continue;
    const terms = lexicon(content);
    const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['\u2019\u02BC]");
    const alt = [...terms.keys()].sort((a, b) => b.length - a.length).map(esc).join("|");
    cached.push({
      id: f.replace(/\.md$/, ""),
      name: frontmatter.name ?? f.replace(/\.md$/, ""),
      lang: String(frontmatter.lang),
      font: frontmatter.font ? String(frontmatter.font) : null,
      terms,
      // Whole words only; a trailing possessive ('s) stays outside the match.
      pattern: alt
        ? new RegExp(`(?<![\\p{L}\\p{N}'\u2019-])(?:${alt})(?![\\p{L}\\p{N}])(?!['\u2019-](?!s(?![\\p{L}]))\\p{L})`, "giu")
        : null,
    });
  }
  return cached;
}
