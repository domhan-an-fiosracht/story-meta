# Story meta structure

The layout every universe repo follows: its stories and its `meta/` folders. The goal is a repo that reads well on GitHub *and* parses mechanically for the static-site generator: predictable paths, frontmatter where a machine reads it, links everywhere.

## Layout

```
<universe-repo>/
  README.md                  # universe name; optionally a tagline. The site lists the stories itself
  story/
    NN-<story-slug>/         # one folder per story; NN = reading order
      README.md              # story name; optionally a tagline or description
      chapter-NN.md …        # a chapter story, or…
      YYYY/
        YYYY-MM-DD-NN-<pov>.md …  # …a scene story (see Story files)
        YYYY-MM-DD/               # optional day folder for big years
          YYYY-MM-DD-NN-<pov>.md …
      meta/                  # optional; recap.md, plus only what this story needs to narrow
  side/
    <story-slug>/            # optional; a side story: same files, no number (see Routing rules)
  meta/
    universe.md              # setting, factions, systems, glossary
    timeline.md              # optional event spine: a line or two per chapter
    calendar.md              # optional; school-year overlay for the site calendar
    voice.md                 # style guide + known failure modes
    threads.md               # open threads / Chekhov inventory
    <topic>.md               # optional standalone lore specs (e.g. a writing system)
    <language>.md            # optional; a language other than the narration's (see Other languages)
    documents/               # optional; in-world documents drawn as images (see Documents)
    characters/
      README.md              # the roster: every named character, linked (see Character roster)
      <slug>.md              # one file per substantial character
      <group>.md             # group pages: short, connective, link members
      supporting.md          # texture cast, one linkable heading per person
    places/
      README.md              # index of places
      <place>.md             # one file per place (or tight cluster)
  fonts/                     # optional; font files a language file names
  drafts/                    # optional; never parsed, never canon
```

## Routing rules

- **Stories live in `story/NN-<story-slug>/`.** The number prefix sets reading order, so renumbering is a rename. A universe with one story still gets a folder (`story/01-crossing/`).
- **Side stories live in `side/<story-slug>/`.** Same files as a story, but no number: a side story follows a side character and is not a step in the reading order. The site lists side stories under their own heading, after the numbered ones. Slugs are unique across `story/` and `side/` (both route to `/stories/<slug>/`), so citations work the same way: `(<story-slug> ch N)`.
- **Universe `meta/` is the default; a story's `meta/` narrows it.** Same file names and layout, but a file only exists there when that story needs to say something more specific — its own `voice.md`, `timeline.md`, or `threads.md`, or a story-only `<topic>.md` like `beats.md`. Never copy a universe file down; the one-file rule spans both levels.
- **People live in `characters/`, places in `places/`** — a place file links to its residents, never hosts them. (A settlement can have both: `places/reedsport.md` and `characters/reedsport.md`; folder-scoped routes keep slugs distinct.)
- **One slug per character: their full name.** The slug is the file name (`rebecca-reyes.md`, not `harper.md`), and the same slug appears in `characters:` lists. A scene's `<pov>` stays the short name the narration uses (`harper`); the generator matches it to the character through `name` and `aka`. The slug is only a key: the character's `name` is still their real name.
- **Substantial character → own file.** Texture character → a `###` heading in `supporting.md` or a group file, so it's still linkable.
- **Group pages** (a family, a pair) stay short: a line of context and links to the member files. `characters/README.md` lists *every* named character and links through the groups.
- **A fact lives in exactly one file**; everything else links to it. When content outgrows its host (a writing system, a language), promote it to a top-level `<topic>.md` and leave links behind.
- **A chapter's recap lives with its story**, in `story/NN-<story-slug>/meta/recap.md`: a `## Where it stands` section first (what's written, the last beat, what's next), then one `## Ch N` section per chapter, as beat-by-beat as whoever drafts next needs. Where the manuscript stands goes here and never in the story's `README.md`, which the site shows to readers. The site doesn't show it. `timeline.md` stays a spine: a line or two per chapter, so it can be read in one sitting.
- **`timeline.md` is optional.** Add it when chronology isn't already carried by the story files (scene filenames, date lines), or when stories need to agree on when something happened.
- **Drafts are not canon.** Prior drafts, sketches, planning notes, and outtakes go in `drafts/`, organized however is useful. Nothing there is parsed, cited, or checked for consistency.
- `README.md` files are indexes, not content, and `meta/` has none: the site builds the meta index from the files themselves, by their titles.
- **No preamble.** A page doesn't open by explaining what kind of page it is, how the folder is organized, or what it was built from. These rules live here, once.
- **Link text is the page's title, never its file name or path:** `[Universe](universe.md)`, `[Characters](characters/README.md)`, not `[universe.md](universe.md)`.
- Workflow docs (how a story gets written) may live at a repo's root, but never redefine this layout. Site configuration belongs to the generator, not the repo.

## Story files

A story is chapters or scenes, never both.

**Chapters** — `chapter-NN.md`, in reading order. No heading in the file: the generator renders "Chapter N" and the title. Optional frontmatter:

```yaml
---
title: The Crossing
episode: The Ferry Job    # optional; this chapter opens an episode
season: 1                 # optional; this chapter opens a season
---
```

**Episodes and seasons** are for a story told as cases or installments. `episode:` goes on the first chapter of an episode only: the chapters after it belong to that episode until another chapter opens the next. `season:` works the same way and restarts the episode count. Chapter numbers stay continuous across the whole story, so citations don't change. The site numbers the episodes, groups the contents page under them, and names the episode above each chapter's title. The recap keeps one `## Episode N` section per episode where that serves better than one per chapter.

**Scenes** — for stories told by date and point of view: `YYYY/YYYY-MM-DD-NN-<pov>.md`. `NN` orders events within a day; the same date and `NN` under a different `<pov>` is the same event retold. `<pov>` is the short name the narration uses for the point-of-view character, or a short label when no one character holds the scene (`montage`). Date and POV come from the filename and nowhere else. A year with too many scenes to browse (GitHub lists at most 1,000 files per folder) may file them in day folders, `YYYY/YYYY-MM-DD/YYYY-MM-DD-NN-<pov>.md`; the filename stays the same and the folder never reaches a URL. Frontmatter:

```yaml
---
characters: [rebecca-reyes, cassandra-king]   # full-name slugs of everyone on page
title: First Day               # optional
until: 2035-03-17              # optional; last day of a scene spanning several
arc: harper-first-week         # optional; the thread of scenes this one belongs to
prompt: Harper's first day…    # optional; the beat this scene drafts
next: 2035-03-18-01-harper     # optional; override the reading order (also prev:)
---
```

The site reads a scene story in timeline order. With `arc`, it follows the arc instead (then the same point-of-view character, then the timeline), shows "N of M" in the arc, and lists other arcs' scenes from the same day. Scenes sharing a `prompt` of eight words or more are shown as alternate renditions of the same beat; an arc ending `-take-N` is a re-run of that arc.

**Inside either:** `---` is a scene break. An optional `<!-- scene: slug -->` marker directly after a break (or at the top of the file) names the scene, so it can be addressed for rewrites and anchored by the generator. In-world date lines (*Day three. The last evening with power.*) are prose and stay in the text.

## Other languages

Text in a language other than the narration's is written as it sounds, and the site lets the reader choose how to see it: the original with English on hover (the default), English above the original, or English with the original on hover.

A language gets a lore file, `meta/<language>.md`. Having one turns the switch on:

```yaml
---
name: Kesh
type: language
lang: x-kesh            # the code chapters use; x-<name> for an invented language, es/fr/… for a real one
font: kesh.woff2        # optional; a file in the repo's fonts/ folder
---
```

- **Lexicon.** Any table in the file headed `| Term | Meaning |` lists the language's words, one per row; further columns (notes, citations) are the author's. The generator finds those words anywhere in a story's prose, whole words only and in any case, and attaches the meaning. Leave Meaning empty for a name or a word the text hasn't explained. An optional `Known` column says where the point-of-view character learns the meaning, as a citation without brackets (`ch 5`, or `<story-slug> ch 5`): in earlier chapters of that story the word is still marked, and drawn in its script, but its meaning is withheld. No `Known` means known from the start. A language she can't follow at all gets no meanings and no `title`s.
- **Lines.** Something said or written in the language is wrapped by hand, inline: `<span lang="x-kesh" title="Good morning">…</span>`. `title` is the English; leave it off when the text never says what the line means. Lexicon words inside a line are not marked again.
- **Script.** With `font`, the site draws the language in that font, and the text as typed becomes its romanization: shown with the meaning on hover and above the script, and in place of the script in the English mode. The manuscript never changes. In the English mode, only lines with a `title` turn into English; single words stay as typed.
- Words the narration uses as ordinary English (the name of the people, say) stay out of the lexicon.

## Documents

An in-world document the reader should see (a note, a drawn map) is an image in `meta/documents/` (`.svg`, `.png`, `.jpg`, `.webp`). Link it from the sentence that shows it: `[✉](../../meta/documents/<name>.svg "What it is")`. On the site the link opens the image in place; the link text is the icon, the title its caption. A meta page can also show one inline: `![What it is](documents/<name>.svg)`.

## Character roster

`characters/README.md` is the roster, and the generator renders it as the site's `/characters/` page. Every universe writes it in the same shape ([template](templates/characters-README.md)):

```markdown
# Characters

One or two lines of intro.

## The crew ([group](crew.md))

| Who | What | First |
|---|---|---|
| [Wren](wren-holt.md) | One line: who they are. | ch 1 |
| [The twins](crew.md#the-twins) | Texture characters link their heading. | ch 4 |

## Not yet on page

| Who | What | First |
|---|---|---|
| [Ines](ines-varga.md) | Planned. | |
```

- **Sections** are `##` headings (factions, groups, "Mentioned only"); `###` nests a subsection under a `##` part. A trailing `([group](<group>.md))` on the heading links the group page.
- **Who** is the link and nothing else: the character's full name, as in their file's `name`. The site shows that name as the link and puts the file's first `aka` beneath it, as the name people actually use, so list the everyday name or code name first in `aka`. Everyone with their own file is bold. For a texture character with a real name and no file, link the everyday name and write the real one after a colon, `[Mags](crew.md#mags): Margaret Doyle`; it is shown the same way, full name first.
- **What** is one line, optional. **First** is a citation, optional; when a table has a First column, an empty cell means not yet on page and the row is dimmed.
- One person per row, so every row links somewhere. Rows render alphabetically by the full name (a leading "The" is ignored), so write them in any order.
- Text that isn't a `Who` table (a paragraph of one-line extras, a note) renders as-is inside its section.
- The build warns about any character file the roster never links.

## Frontmatter

Every content page in `characters/`, `places/`, and top-level lore specs opens with:

```yaml
---
name: Alyssa            # real name, never a nickname
type: character         # character | place | group | lore | language | script | story
aka: [Muninn, the quartermaster]   # every OTHER name; never the character's own first name
group: ravens           # optional; slug of the group page
---
```

A story's `README.md` carries `name` and `type: story`.

A **place** file may also carry `map` coordinates, which put it on the site's territory map (the page appears only when at least one place has them):

```yaml
map: { lat: 43.59, lng: -122.65, glyph: gate }   # one marker, named after the place
# or, for a cluster file, several markers deep-linking to its headings:
map:
  - { label: Sparta, anchor: sparta, lat: 42.93, lng: -123.28, glyph: wall }
```

`glyph` names a marker icon from the generator's set (`gate`, `wall`, `furrow`, `river`, `ear`, `tree`, `camp`, `site`, `house`, `bell`, `cross`, `cup`, `shield`, `book`); omit it for a plain pin. Coordinates are real-world anchors and can stay provisional — move them as canon firms up.

A place file may also carry `routes` — roads or trails drawn as lines on the same map:

```yaml
routes:
  - { label: The highway, kind: trail, path: [[43.28, -123.36], [42.93, -123.28], [42.26, -121.79]] }
```

`kind: trail` (the default) draws dashed, `kind: paved` solid and quieter. Hovering a line shows its label.

File names are keyed by the character's **full name** (`skylar-bakerson.md`, not `skylar.md`) when one is known; `name` carries it too. Keep it minimal — the generator themes on `type`, titles on `name`, and builds alias lookups from `aka`. Add keys only when the generator actually consumes them; descriptive facts (species, role, status) belong in the body.

## Calendar

`meta/calendar.md` (`type: lore`) turns on the site's `/calendar/` pages: the real calendar, year by year, with dated `timeline.md` rows, scene counts per day, and school years laid over it. Its body is the calendar page's intro; its frontmatter lists the school years:

```yaml
school:
  - label: District K–12, 2034–35
    track: district
    first: 2034-09-05
    last: 2035-06-08
    off:
      - { from: 2034-12-23, to: 2035-01-02, label: Winter break }
```

A `timeline.md` row counts as dated when its first cell is an exact day like `Wed Jul 14 2032` (a leading `~` means "about").

## Content conventions

- **Citations** mark where a fact was established. Facts without them are suspect.
  - `(ch N)` — chapter N of the story the file belongs to. In universe `meta/`, that's story `01`.
  - `(<story-slug> ch N)` — a chapter of any other story (slug without its number, so renumbering doesn't break it).
  - `(YYYY-MM-DD-NN)` — a scene, prefixed with a story slug the same way.
- **[implied]** / **[unconfirmed]** marks what the text points at but never states — never silently promoted to canon.
- **Short lines.** One fact per bullet; a bullet that needs three em-dashes is three bullets. Long portraits get `##`/`###` sections (Vitals / Voice / History / Arc / Open).
- **Resolved threads** are struck through in `threads.md` (`~~thread~~ — **resolved (ch N):** …`) with a link to where the resolution now lives. The strikethrough is the changelog.
- **Hyperlinks over repetition**: relative links, including `#heading` anchors into group files.
- Quote the manuscript sparingly — short fragments as voice anchors, not paragraphs.
- Spoiler policy: meta is written for the author; it spoils everything it knows. The generator decides what's public.

## Checks

The site build checks the universe after it builds, so there is nothing to install or run in a story repo.

- **Errors stop the build**, and with it the deploy: a link on a built page that leads nowhere, a markdown link to a file that doesn't exist, frontmatter that doesn't parse, and a character or place file without `name` and `type`.
- **Warnings only show in the build log:** a `characters:` entry with no matching file, a character file not named for the full name, link text that is a file name, a `meta/README.md`, and manuscript status in a story's `README.md`.

## Maintenance loop

When a chapter or scene lands:

1. Update touched character/place files; cite it.
2. Move resolved threads out of `threads.md`; add new ones.
3. Add the chapter's section to the story's `meta/recap.md` and its line to `timeline.md`, if the universe keeps them; update the recap's "Where it stands" section.
4. New named character → roster entry in `characters/README.md`, plus a file or heading.
5. `voice.md` only changes when the book's voice does — drift goes in its failure-modes list instead.
