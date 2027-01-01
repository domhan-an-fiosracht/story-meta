// Checks a universe after its site is built (npm runs this as "postbuild").
//
// Errors fail the build, so a broken site is never deployed:
//   - a link on a built page that leads nowhere
//   - a link in the repo's markdown to a file that doesn't exist
//   - a character or place file without `name` and `type`
//
// Warnings are printed and never fail the build. They flag drift from
// STRUCTURE.md that the site can live with: a `characters:` entry with no
// matching file, file names, link text, and text that belongs elsewhere.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, posix, relative } from "node:path";
import { parseFrontmatter } from "@astrojs/markdown-remark";

const SITE = process.cwd();
const DIST = join(SITE, "dist");
const REPO = join(SITE, "story-content");
const SKIPPED_FOLDERS = new Set([".git", "node_modules", ".story-meta", "chatgpt", "drafts", "dist", ".wrangler"]);

const errors = [];
const warnings = [];

function walk(folder, extension, found = []) {
  for (const name of readdirSync(folder)) {
    if (SKIPPED_FOLDERS.has(name)) continue;
    const path = join(folder, name);
    if (statSync(path).isDirectory()) walk(path, extension, found);
    else if (name.endsWith(extension)) found.push(path);
  }
  return found;
}

const inRepo = (path) => relative(REPO, path).replace(/\\/g, "/");

function frontmatterOf(text) {
  try {
    return parseFrontmatter(text).frontmatter ?? {};
  } catch {
    return null;
  }
}

// 1. Every link on a built page leads somewhere.
function checkBuiltLinks() {
  const missing = new Map();
  for (const page of walk(DIST, ".html")) {
    const html = readFileSync(page, "utf8");
    for (const [, target] of html.matchAll(/\s(?:href|src)="(\/[^"/][^"]*|\/)"/g)) {
      const path = decodeURI(target.split(/[?#]/)[0]);
      const file = join(DIST, path);
      const exists = existsSync(file) && (statSync(file).isFile() || existsSync(join(file, "index.html")));
      if (!exists && !missing.has(path)) missing.set(path, `/${relative(DIST, dirname(page)).replace(/\\/g, "/")}/`);
    }
  }
  for (const [target, page] of missing) errors.push(`${page} links to ${target}, which doesn't exist`);
}

// 2. Every relative link in the repo's markdown points at a real file.
function checkSourceLinks(files) {
  for (const file of files) {
    const text = readFileSync(file, "utf8").replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
    for (const [, label, href] of text.matchAll(/\[([^\]]*)\]\(([^)\s<>]+)(?:\s+"[^"]*")?\)/g)) {
      if (/^([a-z]+:|\/|#)/i.test(href)) continue;
      const target = join(dirname(file), decodeURI(href.split("#")[0]));
      if (!existsSync(target)) errors.push(`${inRepo(file)} links to ${href}, which doesn't exist`);
      else if (/^(meta|story|side)\//.test(inRepo(file)) && /^[\w./-]*(\.md|\/)$/.test(label)) warnings.push(`${inRepo(file)}: link text "${label}" is a file name; use the page's title`);
    }
  }
}

// 3. Character and place files say who or what they are.
function checkFrontmatter(files) {
  const characters = join(REPO, "meta", "characters");
  for (const file of files) {
    const path = inRepo(file);
    const data = frontmatterOf(readFileSync(file, "utf8"));
    if (data === null) {
      errors.push(`${path}: frontmatter doesn't parse`);
      continue;
    }
    const isDossier = /^meta\/(characters|places)\/(?!README\.md$)[^/]+\.md$/.test(path);
    if (isDossier && !(data.name && data.type)) errors.push(`${path}: needs \`name\` and \`type\``);
    if (/^(story|side)\//.test(path) && Array.isArray(data.characters)) {
      for (const slug of data.characters) {
        if (!existsSync(join(characters, `${slug}.md`))) warnings.push(`${path}: \`characters:\` lists ${slug}, which has no file`);
      }
    }
    if (isDossier && data.type === "character" && data.name) {
      const wanted = fullNameSlug(String(data.name));
      if (wanted && wanted !== basename(file, ".md")) warnings.push(`${path}: named "${data.name}", so the file should be ${wanted}.md`);
    }
  }
}

// First and last name; a placeholder ("The Human") or a qualified name keeps whatever it has.
function fullNameSlug(name) {
  if (/^the\s/i.test(name) || name.includes("(")) return null;
  const words = name.split(/\s+/);
  if (words.length > 2 && /^(van|von|de|del|della|di|da|la|le)$/i.test(words[words.length - 2])) return null;
  const kept = words.length <= 2 ? words : [words[0], words[words.length - 1]];
  return kept.join(" ").toLowerCase().replace(/['\u2019]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// 4. Text that belongs somewhere else.
function checkPlacement() {
  if (existsSync(join(REPO, "meta", "README.md"))) warnings.push("meta/README.md: the site builds the meta index; delete this file");
  for (const kind of ["story", "side"]) {
    const folder = join(REPO, kind);
    if (!existsSync(folder)) continue;
    for (const story of readdirSync(folder)) {
      const readme = join(folder, story, "README.md");
      if (!existsSync(readme)) continue;
      const body = readFileSync(readme, "utf8");
      if (/\b(chapters? \d|drafted|committed|is the latest|last beat)\b/i.test(body)) {
        warnings.push(`${posix.join(kind, story, "README.md")}: where the manuscript stands belongs in meta/recap.md`);
      }
    }
  }
}

const markdown = walk(REPO, ".md");
checkBuiltLinks();
checkSourceLinks(markdown);
checkFrontmatter(markdown);
checkPlacement();

for (const warning of warnings) console.warn(`warning  ${warning}`);
for (const error of errors) console.error(`error    ${error}`);
console.log(`check: ${errors.length} error(s), ${warnings.length} warning(s)`);
if (errors.length > 0) process.exit(1);
