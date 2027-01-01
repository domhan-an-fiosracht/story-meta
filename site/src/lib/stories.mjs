import { getCollection } from "astro:content";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { storySlug } from "./routes.mjs";

// Every story: the numbered reading order (story/NN-<slug>/), then the side
// stories (side/<slug>/), which carry no number and sort by name.
export async function allStories() {
  const hasSide = existsSync(resolve(process.cwd(), "story-content/side"));
  const side = groupStories(hasSide ? await getCollection("side") : []).map((s) => ({ ...s, side: true }));
  side.sort((a, b) => a.slug.localeCompare(b.slug));
  return [...groupStories(await getCollection("stories")), ...side];
}

// Entry ids look like "01-crossing/chapter-12", "01-crossing/README",
// or "02-foo/2035/2035-03-17-01-harper" for scene stories (optionally with a
// day folder: "02-foo/2035/2035-03-17/2035-03-17-01-harper"). A scene's id is
// its filename stem, so the day folder never shows up in a URL.
export function parseStoryEntry(entry) {
  const [dir, ...rest] = entry.id.split("/");
  const slug = storySlug(dir);
  const order = parseInt(dir, 10) || 0;
  const stem = rest.join("/");
  const flat = stem.replace(/\//g, "-");

  if (stem === "readme") return { kind: "readme", dir, slug, order, entry };

  let m;
  if ((m = stem.match(/^chapter-(\d+)$/)))
    return { kind: "chapter", dir, slug, order, n: parseInt(m[1], 10), id: flat, entry };

  const file = rest[rest.length - 1];
  if (/^\d{4}$/.test(rest[0] ?? "") && (m = file.match(/^(\d{4}-\d{2}-\d{2})-(\d+)-(.+)$/)))
    return { kind: "scene", dir, slug, order, date: m[1], n: parseInt(m[2], 10), pov: m[3], id: file, entry };

  return { kind: "other", dir, slug, order, id: flat, entry };
}

// Episodes and seasons. A chapter with `episode: <title>` opens an episode, and the
// chapters after it belong to it until the next one opens. `season: <n>` on a chapter
// opens a season the same way and restarts the episode count. Chapters before the
// first `episode:` belong to none.
function markEpisodes(parts) {
  let season = null;
  let episode = null;
  let count = 0;
  for (const p of parts) {
    if (p.kind !== "chapter") continue;
    const data = p.entry.data ?? {};
    if (data.season != null && data.season !== season) {
      season = data.season;
      count = 0;
      episode = null;
    }
    if (data.episode) {
      count += 1;
      episode = { season, number: count, title: String(data.episode), first: p.id };
    }
    p.episode = episode;
  }
}

export function episodeLabel(episode) {
  return `Episode ${episode.number} \u2014 ${episode.title}`;
}

// A chapter story's contents: runs of chapters, each under its episode (or none).
export function episodeGroups(parts) {
  const groups = [];
  for (const p of parts) {
    const last = groups[groups.length - 1];
    if (last && last.episode === (p.episode ?? null)) last.parts.push(p);
    else groups.push({ episode: p.episode ?? null, parts: [p] });
  }
  return groups;
}

export function groupStories(entries) {
  const stories = new Map();
  for (const e of entries) {
    const p = parseStoryEntry(e);
    if (!stories.has(p.slug))
      stories.set(p.slug, { slug: p.slug, dir: p.dir, order: p.order, readme: null, parts: [] });
    const s = stories.get(p.slug);
    if (p.kind === "readme") s.readme = p.entry;
    else s.parts.push(p);
  }
  for (const s of stories.values()) {
    s.parts.sort((a, b) =>
      a.kind === "scene" && b.kind === "scene"
        ? a.date.localeCompare(b.date) || a.n - b.n || a.pov.localeCompare(b.pov)
        : (a.n ?? 0) - (b.n ?? 0)
    );
    markEpisodes(s.parts);
  }
  return [...stories.values()].sort((a, b) => a.order - b.order);
}

export function partTitle(p) {
  const fmTitle = p.entry.data.title;
  if (p.kind === "chapter") return fmTitle ? `Chapter ${p.n} — ${fmTitle}` : `Chapter ${p.n}`;
  if (p.kind === "scene") return fmTitle ? `${p.date} · ${p.pov} — ${fmTitle}` : `${p.date} · ${p.pov}`;
  return fmTitle ?? p.id;
}

export function bodyHasOwnHeading(p) {
  return bodyStartsWithHeading(p.entry);
}

export function bodyStartsWithHeading(entry) {
  return (entry.body ?? "").trimStart().startsWith("# ");
}
