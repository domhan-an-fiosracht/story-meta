// Marks up text in other languages so the reader can choose how to see it.
//
//   terms       words from a language file's lexicon (see languages.mjs),
//               found anywhere in a story's prose
//   lines       spoken or written text the author wrapped by hand:
//               <span lang="x-kesh" title="Good morning">…</span>
//
// Both become <ruby class="fl" lang=…><span class="fl-src">original</span>
// <rt class="fl-tip">…gloss…</rt></ruby>; base.css decides, per reading mode,
// which half sits in the line and which appears on hover. The gloss holds the
// meaning (.fl-en) and, for a language drawn in its own script, the
// romanization as typed (.fl-rom).
import { languages, firstStory, fold } from "./languages.mjs";

const SKIP = new Set(["code", "pre", "script", "style", "rt"]);
const text = (value) => ({ type: "text", value });
const el = (tagName, properties, children) => ({ type: "element", tagName, properties, children });

function mark({ lang, kind, script, children, rom, en, ref }) {
  const tip = [];
  if (script && rom) tip.push(el("span", { className: ["fl-rom"] }, [text(rom)]));
  if (en) tip.push(el("span", { className: ["fl-en"] }, [text(en)]));
  // On the language's own page a term is a reference entry: script and romanization side by side.
  const props = { className: ref ? ["fl", "fl-ref"] : ["fl"], lang, dataKind: kind };
  if (script) props.dataScript = "";
  if (!tip.length) return el("span", props, [el("span", { className: ["fl-src"] }, children)]);
  props.tabIndex = 0;
  return el("ruby", props, [el("span", { className: ["fl-src"] }, children), el("rt", { className: ["fl-tip"] }, tip)]);
}

const flat = (nodes) => nodes.map((n) => (n.type === "text" ? n.value : n.children ? flat(n.children) : "")).join("");
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, "i"))?.[1] ?? null;
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");

// Hand-wrapped lines arrive as raw HTML siblings (<span …>, content, </span>):
// user rehype plugins run before raw HTML is parsed.
function lines(parent, byLang) {
  const kids = parent.children;
  for (let i = 0; i < kids.length; i++) {
    const open = kids[i];
    if (open.type !== "raw" || !/^<span\b[^>]*\slang\s*=/i.test(open.value.trim())) continue;
    let j = i + 1;
    while (j < kids.length && !(kids[j].type === "raw" && /^<\/span>$/i.test(kids[j].value.trim()))) j++;
    if (j >= kids.length) continue;
    const lang = attr(open.value, "lang");
    const title = attr(open.value, "title");
    const inner = kids.slice(i + 1, j);
    const l = byLang.get(lang);
    kids.splice(i, j - i + 1, mark({
      lang, kind: "line", script: !!l?.font, children: inner,
      rom: flat(inner), en: title ? unescape(title) : null,
    }));
  }
}

// Is the meaning known yet, at this point in this story? Only a chapter of the
// story the lexicon names can come too early; everywhere else it is shown.
function knows(entry, here) {
  const k = entry?.known;
  if (!k || !here || here.ch == null) return true;
  return (k.story ?? firstStory()) !== here.story || here.ch >= k.ch;
}

function terms(parent, langs, ref, here) {
  const out = [];
  for (const node of parent.children) {
    if (node.type !== "text") { out.push(node); continue; }
    // Every language's matches in this text node, leftmost first.
    const hits = [];
    for (const l of langs) {
      if (!l.pattern) continue;
      for (const m of node.value.matchAll(l.pattern)) hits.push({ l, at: m.index, word: m[0] });
    }
    hits.sort((a, b) => a.at - b.at);
    let pos = 0;
    for (const h of hits) {
      if (h.at < pos) continue;
      if (h.at > pos) out.push(text(node.value.slice(pos, h.at)));
      const entry = h.l.terms.get(fold(h.word));
      out.push(mark({
        lang: h.l.lang, kind: "term", script: !!h.l.font, children: [text(h.word)],
        rom: h.word, en: (knows(entry, here) && entry?.meaning) || null, ref,
      }));
      pos = h.at + h.word.length;
    }
    if (pos === 0) out.push(node);
    else if (pos < node.value.length) out.push(text(node.value.slice(pos)));
  }
  parent.children = out;
}

function walk(node, langs, byLang, ref, here) {
  if (!node.children) return;
  lines(node, byLang);
  terms(node, langs, ref, here);
  for (const child of node.children) {
    if (child.type !== "element" || SKIP.has(child.tagName)) continue;
    if (child.properties?.className?.includes("fl")) continue;
    walk(child, langs, byLang, ref, here);
  }
}

export default function rehypeForeign() {
  return (tree, file) => {
    const path = (file.path ?? "").replace(/\\/g, "/");
    const at = path.indexOf("/story-content/");
    if (at === -1) return;
    const repoPath = path.slice(at + "/story-content/".length);
    const langs = languages();
    // Stories, and a language's own page (so its lexicon shows the script).
    const own = langs.some((l) => repoPath === `meta/${l.id}.md`);
    if (!own && !/^(story|side)\//.test(repoPath)) return;
    const m = repoPath.match(/^(?:story|side)\/(?:\d+-)?([^/]+)\/(?:chapter-(\d+)\.md$)?/);
    const here = own || !m ? null : { story: m[1].toLowerCase(), ch: m[2] ? +m[2] : null };
    walk(tree, langs, new Map(langs.map((l) => [l.lang, l])), own, here);
  };
}
