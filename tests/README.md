# Phloem reader tests

Headless regression tests for `reading.html` (the Phloem reader). They serve the
repo over a local HTTP port, seed `localStorage` with a small paper, and drive a
real Chromium through the highlight workflows: marker strokes, explicit
edit-card erasure, recoloring, per-highlight notes, and undo/redo.

`reading-workspace-escape-after-tap.test.js` checks Escape after a tap in the Workspace when
nothing is focused (Safari and the iPad don't focus tapped buttons): it drops a lasso
selection and never closes the paper, while Escape after a tap on the paper still goes back
to the library. Run it with `PHLOEM_BROWSER=webkit` too.

`reading-two-tabs.test.js` opens the reader in several tabs of one browser: only the tab in
use saves. A second tab shows "Phloem is open in another tab", saves nothing (its highlight
does not overwrite the first tab's newer one), and its "Use Phloem here" makes the first tab
save a waiting stroke and step aside. A tab opened while the writer is in the background
takes over, the background tab shows the bar when it returns, and after the tabs close or
reload the next one saves as usual. A tab that does not save makes no Drive request either,
even from Sync now. Run it with `PHLOEM_BROWSER=webkit` too.

`reading-sync-own-copy.test.js` checks that a sync after a stroke skips the copy this
device just uploaded (iCloud and Drive) and never re-reads stored originals.

`reading-ai-providers.test.js` covers the AI provider router: keyless on-device
Gemini, the removal of DeepSeek (keys deleted, one notice, no request), the
AI data note, the provider settings UI, and AI-key transfer through a private
device setup link even when GitHub sync is not configured.

`reading-selection-note-ai.test.js` covers the compact, note-first selection
card: no immediate AI shortcut, automatic highlight support for a note, and an
AI thread that appears only after the note contains text. It also covers the
thread itself: opening one sends the note as the question with nothing to
retype, a note that already has a thread offers to open it rather than start
one, reopening a note — even an edited one — returns to that thread instead of
starting another, and the reply renders its Markdown and LaTeX as
formatted prose rather than raw stars and backslashes.

`reading-library-stack.test.js` covers the wall's shelf pills and soft reading wall:
the two-column clean-by-default sticky grid, optional persisted handwritten
typography, plain DM Sans pills that wrap onto rows (scrolling down, never
sideways), shelf creation/renaming, searchable and scrollable move picker,
drag-to-reorder shelves, drag-to-file sticky notes, the reorder arrows on the
open shelf, persisted shelf order, selection, search, and mobile fit.

`reading-library-list.test.js` covers the persisted Wall/List switch, one compact
global list with shelf filters, row metadata, existing search and sort
controls, multi-select moves onto existing or new shelves,
one-click opening, and a non-clipping phone layout. On a phone it also holds the
rail label to scrolling away with the pills instead of floating over them, and
checks that no control in the library can be zoomed by a double tap, including
inside its scrollers (iOS starts `touch-action` afresh at each one), while the
reader and the figure viewer keep their own touch rules. Playwright can't send
iOS's double tap, so this reads the rule rather than the gesture.

`reading-shelves-state.test.js` (`node --test`) covers the shelf rules in
`reading-shelves.js`: old categories mapped onto shelves (`academic` → Papers,
`non-academic` → Personal & admin) and topics told apart, the signals a paper
carries (DOI, journal lines, ISBN check digit, Europe PMC, a course code with
lecture words, meeting and admin titles, Word drafts, pasted text, page count),
duplicate groups by DOI, fingerprint or specific title (never generic titles or
review work), placeholders, grouping by reading list, the tidy plan and when a
tidy is offered. Since v251 it also holds the documents a check of a real
library shelved wrongly (a title ending in "form", "Transcript Levels", a
publication number taken for a course code, a proposal chapter and textbook
chapter excerpts) and ones that must not change, each with and without its
opening text; the narrower form, transcript, course-code, chapter, CV and
permit rules; DOIs a reading list cites; a PDF's own page count; a placeholder
never suggested as the copy to keep; and topics already on reading lists.

`reading-shelves-browser.test.js` drives shelves end to end: pills that wrap
with controls only on the open shelf, the one-time tidy offer, a preview that
writes nothing, a tidy that applies only what is ticked (a changed shelf, a topic
kept as a shelf, a topic made a reading list, one merge, one placeholder
removed) with its backup in IndexedDB, the card's shelf picker, an undo made of
new changes (copies back under new ids, list entries re-pointed), grouping by
reading list or not at all (persisted, also in List view), a shelf for each new
PDF, Word draft and pasted note, and a tidy and undo with localStorage full.
The preview reads PDFs stored with no cached page text (a DOI on the first
page, a stale stored page count against the file's own), shows its progress and
keeps none of it; a recovered placeholder of the same file is never the
suggested keep; a topic whose papers are all on lists defaults to just shelving.
Run it with `PHLOEM_BROWSER=webkit` too.

`reading-define-lookup.test.js` (`node --test`) covers Define: an abbreviation in
the selection (EC, pH, K) must appear in the article offered, so "Solution EC" can no
longer be answered with "Ammonia solution", and the paper's own spelling of an
abbreviation ("electrical conductivity (EC)") is found and looked up instead.

`reading-pdf-find-contents.test.js` covers a guide read only as a PDF: Find searches
every page without Reader view having run first, and a mouse click on a contents
entry goes to that page while Backspace returns. Its fixture PDF is written by hand,
so it needs no pdf-lib.

`reading-contents-one-tap.test.js` covers Contents one tap away: a paper with contents shows a
Contents button in the Zen dock (and T opens it); on a phone it is the first item under More; a
paper without contents shows neither. More's page controls are named "Pages & zoom", and the
dock keeps every button on screen, short windows included. Run it with `PHLOEM_BROWSER=webkit` too.

`reading-contents-reader-view.test.js` covers Contents in Reader view: the list stays through the
switch (dock, a phone's More, Pages & zoom, T), and an entry moves within Reader view to its heading,
from bookmarks and from a printed contents page; a title not in the text goes to its page, and PDF
view keeps its page jumps. A generated book of hard cases checks a page with no text, a two-part
number, a heading that ends its page or starts the page after its bookmark, one run into its text,
one after a sentence opening with the same word, spaced-out letters and a title that only opens the
heading, and that the PDF then opens on the heading's page. It also taps an entry while Reader view
is being built (the test's server stretches the build, in memory only), after a rebuild on open,
with no page marks, with Listen running (fake speech) and in a read-only second tab, and in Chromium
lands below a faked 59 px notch. A second generated book holds what real books turned up: a running
head ("Some Words of Advice 143") above "6.4 Some Words of Advice", the next page's running head ("67
References") standing in for a heading, a next page opening with the heading fused to its subheading,
"Water, nutrients..." above "3 Water", a heading that opens with the title after one that only
contains it, C4 after C3, a sentence on the bookmark's page with the heading on the next, and "and"
for "&". A third holds a section run into its text above a heading that only holds its title, "References
68" opening the next page, "3 Results" opening it for a bookmark with no number, "+" for "&", a sentence
opening "I think" for a part "I", a running foot "Conclusions 143", "Civil works" with only "Works" on its page, "ss" for
the German sharp s, "Appendix 1", a numbered heading below a caption opening with its title, and picking up
from the PDF on a page of one line. A 170-page book checks that a place
under 1% of the way through survives a flip to the PDF and back, and a reload. It also checks that the saved
page stays with a heading that ends its page through a figure loading above, with and without scroll
anchoring, a text size step and a reload; an open Find bar; leaving within 600 ms of a scroll and refreshing
from the library; a search hit opening on its page whatever the saved place; a paper whose PDF is not on the
device still saving its place; Listen's page turn after a nudge in Page view; with no page marks, the saved page following a jump and
a repeated title showing its page; and in Chromium, Listen after a jump under a 62 px notch and a long
list clear of a 59 px one. Every PDF is generated in the test; no real paper goes in the repo. Run it
with `PHLOEM_BROWSER=webkit` too.

`reading-text-size-phone.test.js` covers text size on a phone: More → Text size opens a sheet above
the bar (small A, the size, big A; tap the size to reset). On text and in Reader view it changes the
type from 70% to 190% in 10% steps, shared with Reading settings and kept after a reload, and the
paragraph being read stays on its line. On a PDF the same buttons zoom the page (small A is off at
Fit) and the sheet offers Reader view and back. A two-finger pinch on text resizes it (Chromium
only: Playwright's WebKit cannot send two touches). Reading settings' A+ on a laptop keeps the
reading spot too. Run it with `PHLOEM_BROWSER=webkit` too.

`reading-daily-reading.test.js` covers daily reading on a phone and an iPad. A two-column PDF whose
print is too small on a phone offers Reader view once, above the bar (never on an iPad, never twice
for one paper). Each paper reopens in the view it was last read in on that device, and Reader view
and the PDF share one place: the page read last in either is where the other opens, and Reader
view reading moves the library's "Page N of M". A Reader view figure opens on its own (title,
caption, a one-time zoom tip, a Back layer), redrawn from the PDF at screen sharpness, double-tap
zooms and fits, Escape and Back close it, View on page shows its PDF page. Pinch and swipe-down
in the viewer run in Chromium only. Split accents ("Le´o", TeX's "L´eo") are checked without a
browser, lifted out of `reading.js`. Run it with `PHLOEM_BROWSER=webkit` too.

`reading-library-long-press.test.js` covers the wall on a touch screen: one tap
opens a paper, holding a note only selects it for the card without opening its
Move menu, and the note's own Move button still opens the menu.

`reading-paper-details-sync.test.js` (`node --test`) covers hand-edited paper
details in the library merge: a rename on one device survives a later highlight
on another, the later of two renames wins, and category and tags merge the same
way. Duplicate cleanup, PDF/Word reimports, and delayed metadata extraction
preserve manual values and explicit clears; equal-time edits converge. It also
covers PDF titles that are prepress IDs ("14683958683096 1..16") or
repository banners ("NIH Public Access") rather than the paper's own title.

`reading-pdf-title-diacritics.test.js` covers metadata-only recovery of an
overlapping diaeresis in publisher PDF text runs, including the eLife paper's
"Münch", while preserving original PDF text and selection offsets.

`reading-workspace-paper-edge.test.js` covers the paper beside Workspace on an
iPad-sized touch screen: the page fits beside the Zen dock instead of under it,
the layout control is a compact circle there, and Pencil highlights are exact from
the end of a line, from a citation link (holding still on the link still opens its
preview), and across an accent the PDF draws as its own glyph ("Münch"). Its
fixture PDF is written by hand, so it needs no pdf-lib.

`reading-library-thinking-search.test.js` covers library search across ordinary
page notes, highlighted passages, reviewer work, paired highlight notes, exact
page opening, responsive results, and List-mode category and bulk-move controls.

`reading-find-highlight.test.js` covers exact, persistent in-paper Find ink,
individual-occurrence arrows, saved-marker cleanup, PDF/Reader switching, Page
rebuilds, and phrases split between PDF.js text-layer spans.

`reading-pdf-excerpt-text.test.js` covers actual PDF line-break spaces and hyphens,
preserved inline compounds and exact native endpoints, and a normalized highlight
saved into Workspace, reloaded, and located back across its original PDF lines.
`reading-pencil-boundaries.test.js` also checks grouped numeric endpoints with
and without `Intl.Segmenter`, including numbers split across touching style runs.

`reading-cloud-auto-sync.test.js` runs the real PDF/Word import and cloud functions
against delayed storage and mocked private cloud APIs. It covers original-ready
uploads, in-flight imports, replacement-byte races, silent native Google renewal,
and recoverable transfer failures. `reading-sync-quiet.test.js` checks bounded
retries, foreground/online refresh, and waiting for Pencil lift even past the
normal sync deadline. These tests do not connect to a real cloud account.

`reading-cloud-provider-status.test.js` covers Drive-only, iCloud-only, and
combined per-paper status on native and browser clients. Disabled providers
cannot show stale success, and failures or pending work remain visible when
another provider has finished.

`reading-pdf-links.test.js` covers real pointer hit-testing for PDF annotations,
phone-sized superscript citations, safe external URLs, blocked script actions,
safe text-only external URL previews without third-party requests, the persisted
preview switch, destination-aware reference previews, exact named `/FitR` line
jumps, a temporary box around the complete referenced entry, and Backspace
return to the citation.

`reading-ipad-touch-dock.test.js` covers the coarse-touch iPad dock, 52px Guide,
Highlight, Notes, and More targets, persisted left/right placement, temporary
notes that preserve PDF size and position, the explicit wide-landscape pinned
panel, portrait fallback, keyboard-safe page-note editing, adaptive settings,
dialog focus/return, and 44px touch targets. Set `PHLOEM_BROWSER=webkit` to run
the same workflow against Playwright WebKit.

`reading-pdf-position-state.test.js` (`node --test`) deterministically checks
keyboard dismissal during the PDF restore settling frames, unchanged-size
completion, and cancellation by reader interaction. It preserves the intended
passage until the resized PDF geometry is ready.

`reading-ipad-header.test.js` covers tablet masthead button fit, separation from
the reader's Library row and landscape Settings sheet, root viewport offsets,
and Zen/phone/library transitions.

`reading-zen-ipad.test.js` covers the iPad Zen control dock, its responsive Find
panel and search highlighting, Escape/focus behavior, guide and layout popouts,
Marker controls and selection-first saving, paper appearance, and
software-keyboard-safe note editing. Set
`PHLOEM_BROWSER=webkit` to exercise the same flow in WebKit.

`reading-book-guide.test.js` covers dragging the guide between facing pages,
holding its page through the gutter, matching page-note context, and retaining
Page and Scroll behavior. Both tests also accept `PHLOEM_BROWSER=webkit`.

`reading-selection-touch.test.js` covers exact partial native selections across
adjacent PDF.js text spans in Chromium and WebKit, the absence of release-time
or delayed touch auto-save, cancelled fine-pointer Marker strokes, explicit
pending-selection saves through Mark, the idle Mark color palette, and color
choices that remain independent from desktop marker mode. It also covers
edit-card-only erasure of saved PDF highlights plus mouse, keyboard, and touch
input separation on hybrid hardware while desktop Marker remains on.

`reading-pencil-highlight.test.js` covers coordinate-driven Pencil highlights in
PDF and Reader views with Marker off: live color ink, reverse multiline strokes,
discarding a previous pending selection, cancellation, tap/deduplication safety,
undo/redo, reload persistence, guide-click suppression, and unchanged explicit
finger highlighting. It also exercises the iPad stylus TouchEvent fallback and
palm input separation. Run with `PHLOEM_BROWSER=webkit` for WebKit coverage;
synthetic pen events supplement, but do not replace, a physical Apple Pencil test.
Pencil-only partial-overlap and tap-jitter checks prevent stacked ink without
changing explicit finger selections. Eraser tests cover whole-highlight removal,
legacy overlapping layers, cancellation, paired stylus events, palm/finger
separation, grouped Undo, and preservation of highlight identities and notes.

`reading-pdf-continuity.test.js` covers exact PDF-point cursor persistence across
reload and rotation-like resizing, explicit Left/Right/Full column states,
vertical passage preservation while changing column widths, the keyboard page
jump, and independent interface and paper appearance. It runs in Chromium by
default and in WebKit with `PHLOEM_BROWSER=webkit`.

`reading-library-return-offline.test.js` covers the three-item Continue reading
row, `lastOpenedAt` ordering, durable IndexedDB-backed Offline filtering, and
separate local-reading and Drive-backup states.

`reading-pdf-zoom.test.js` covers the one-time migration from the legacy 50%
initial PDF scale to Fit while preserving deliberate per-paper zoom choices.

`reading-vertical-book-flow.test.js` covers the uncropped Page and Book layouts,
old-setting migration, phone fallback, conventional cover/spread parity, final
blank leaves, the center seam, automatic midpoint curls from arrows and keys,
physical single-page stacks, direct mouse page curls with a real backside and
under-page, spine-bound diagonal folds, and iPad-style Page/Book touch curls that
follow the finger without an artificial fingertip halo, visible-edge tap turns,
native vertical scroll ownership, full-width Book zoom, pinch/horizontal-pan
preservation, OS touch-cancel cleanup and zoom-edge curl
handoff, curl cancel/commit thresholds, mid-drag cleanup,
left-to-right arrows and edge pulls, rapid-turn queuing and cancellation, internal-
link return, independent PDF/Guide choices, reduced motion, and switching back
to Scroll.

`reading-pdf-authors.test.js` covers full page-one author extraction, repair of
older blank credits, and preservation of manually edited author fields.

`reading-pdf-title.test.js` covers publisher job codes masquerading as PDF
titles, page-one title recovery for new imports and older saved papers, and
preservation of a normal curated title.

`reading-pdf-toc.test.js` covers navigation inferred from a printed contents
page when the PDF has no embedded bookmark tree, including printed-to-PDF page
offsets and numbered section hierarchy.

`reading-typography.test.js` covers the Reflow-only Book/Clean typeface control,
its immediate effect on long-form text, and persistence across reloads.

`reading-gdrive-large-pdf.test.js` covers automatic Google Drive roaming for
large books: the 200 MB ceiling, resumable chunk uploads, saved checkpoints,
resume probing, and honest per-paper transfer states.

`reading-docx-review.test.js` covers the unified PDF/Word Add flow, its explicit
one-file and paper-plus-comments reviewer paths, DOCX archive extraction, Word
comment-range highlights, lossless numbered-concern segmentation, automatic
Under review filing, scope/topic classification, persistent clickable PDF review
marks, multi-passage grounding, legacy-import refresh notices, strict AI passage
validation, the reviewer sidebar, response and resolved state, and original
Word-file roaming.

`reading-extension-local-pdf.test.js` covers extension imports for local
`file://` PDFs, Chrome's permission-denied path, HTTP errors, APS browser-check
recovery, acknowledged app handoff, stale receiver upgrades, and the direct file
picker fallback.

`reading-app-update.test.js` keeps the reader bundle and offline worker on one
version, bypasses the browser's worker-script cache, and upgrades already-open
older copies without making first-time visitors reload twice.

`reading-persistence.test.js` covers reload-safe library metadata, isolation of
malformed saved records, IndexedDB safety-copy restoration, and recovery of an
original PDF whose metadata disappeared.

`reading-review-fail-closed.test.js` covers the passage-quality boundary: weak
AI matches remain unhighlighted, rejected matches become manual-only, corrected
passages override AI, and unsafe locations are omitted from shared layers.

Run with Node 18+ and Playwright's bundled Chromium:

```sh
npm install playwright pdf-lib
node tests/reading-highlights.test.js
node tests/reading-ai-providers.test.js
node tests/reading-selection-note-ai.test.js
node tests/reading-library-stack.test.js
node tests/reading-library-list.test.js
node tests/reading-library-long-press.test.js
node --test tests/reading-define-lookup.test.js
node tests/reading-pdf-find-contents.test.js
node --test tests/reading-paper-details-sync.test.js
node --test tests/reading-pdf-title-diacritics.test.js
node --test tests/reading-cloud-provider-status.test.js
node tests/reading-workspace-paper-edge.test.js
node tests/reading-library-thinking-search.test.js
node tests/reading-find-highlight.test.js
node tests/reading-pdf-links.test.js
PHLOEM_BROWSER=webkit node tests/reading-pdf-links.test.js
node tests/reading-ipad-touch-dock.test.js
node tests/reading-ipad-header.test.js
node tests/reading-zen-ipad.test.js
PHLOEM_BROWSER=webkit node tests/reading-zen-ipad.test.js
node tests/reading-book-guide.test.js
PHLOEM_BROWSER=webkit node tests/reading-ipad-touch-dock.test.js
node tests/reading-selection-touch.test.js
PHLOEM_BROWSER=webkit node tests/reading-selection-touch.test.js
node tests/reading-pencil-highlight.test.js
PHLOEM_BROWSER=webkit node tests/reading-pencil-highlight.test.js
node tests/reading-pdf-continuity.test.js
PHLOEM_BROWSER=webkit node tests/reading-pdf-continuity.test.js
node tests/reading-pdf-links.test.js
node tests/reading-library-return-offline.test.js
node tests/reading-pdf-zoom.test.js
node tests/reading-vertical-book-flow.test.js
node tests/reading-pdf-authors.test.js
node tests/reading-pdf-title.test.js
node tests/reading-pdf-toc.test.js
node tests/reading-typography.test.js
node tests/reading-gdrive-large-pdf.test.js
node tests/reading-docx-review.test.js
node tests/reading-extension-local-pdf.test.js
node tests/reading-app-update.test.js
node tests/reading-persistence.test.js
node tests/reading-review-fail-closed.test.js
```

Exit code 0 means every check passed. If your Chromium lives in a nonstandard
place, set `CHROME_PATH` when running the AI provider test or pass it via
`chromium.launch({ executablePath: ... })` in the highlight test.

`reading-icloud-web.test.js` covers iCloud on the website through a fake CloudKit JS: hidden until an API token is set, Apple ID sign-in, merging the library the iPad app wrote, uploading the browser's originals under the native record names and field types, and downloading an iPad-only original when it is opened.

`reading-pdf-ink-render-cache.test.js` checks that adding one stroke preserves
existing SVG paths, while equal-clock merges, in-place edits, page geometry,
erasing and Undo still update the correct outlines and stacking order.
`reading-pdf-derived-persistence.test.js` checks that extracted PDF text reaches
IndexedDB without rewriting the main library, while repaired review anchors
still save immediately and survive reopening.

`reading-reader-place-reload.test.js` covers Reader view keeping its place over reloads and cold
starts. Two generated 24-page papers are read in Reader view to 60% and 40%; the first has figures
on its first four pages. Four reloads in a row bring the open paper back at 60% with its toast, the
saved place stays exactly as it was, and neither paper's stored Reader text (`readerText`,
`pageLines`, `pageParagraphs`, `readerV` in IndexedDB) is lost; the paper not opened since startup
opens from the library at 40%. Where each reload lands is checked only as far as the app can hold
it: the place is a fraction of the text's length, and a figure's picture may or may not have loaded
when the place is set. The test watches each start at the moment the place is set (the toast goes up
in that frame) and notes where the pane is, how far it can scroll, and which figures had their
pictures loaded then and later. At that moment the pane must be at the saved fraction of how far it
can scroll then, within 4 px, on every start of the open paper and of the third paper below: nothing
can load between the two, so a start that lands the same distance from the saved place every time
fails here (the 4 px allows for rounding). The saved place itself is checked against where the reader
really is: after each of the three papers is read to its place, and after the reads to 44.8% and
53.2% below, once the saves have stopped and the pane's position and length have not changed for a
second, the saved fraction of how far the pane can scroll must be where the pane is, within 4 px.
Together the two checks mean that a start of those papers that puts the reader the same distance
from where they stopped every time fails, whether the offset is in the save or in the restore (the
save is checked at those five moments only; after a reload, the saved place must stay as it
was). What they leave open is a different length of text above the place at the two moments, which
comes from figures. Two landings, measured later, may differ by the larger of the saved
fraction and the rest of it times the height (measured from the stored pictures) of each figure that
had its picture, or had been given one, at one start and not at the other, except that a figure
loaded after the place was set at one start and not loaded at all at the other counts with its full
height; plus 4 px. That is the test's allowance, not a promise about the app, which can land a few
paragraphs off on papers with figures throughout (PHLOEM-STATUS.md, known limit). A third paper has
a figure on every page, so pictures load right at the place after it is restored and the text grows
while the reader has not moved. Over four reloads its saved place must stay exactly as it was:
measured again after the text has grown, it slipped back with every start.
Two more places in that paper (44.8% and 53.2%) are read to and reloaded once each, and the saved
place must not change. They were picked as places where, in Chromium, a figure on screen above the
reading line and figures above the screen load together, but whether they do depends on load
timing, so they catch a careless hold only some of the time. The hold itself (`readerHoldMarks`,
`holdReaderPage`, `readerPageHeld`, taken from `reading.js` by name) is checked on a page the test
builds: a figure above the screen and one on screen get their height in the same frame, with the
scroll position following the first (as Chromium's scroll anchoring makes it) and without; the hold
must stay, and it must let go once the reader scrolls a few lines. With the pdf.js request held
back (a big file, Drive, iCloud) the cached text is already at 60% before the PDF loads, and
leaving meanwhile keeps the place, the page and the library's page. On that start the figures'
pictures are slow to come out of IndexedDB as well (the test holds back each read's success event
for 400 ms): the place must be set only once every figure has been given its picture, where the
first reload set it, not in the shorter text of the first frame. Stored text marked as an older
build is rebuilt and lands on the saved page, not the top. `putDerived`, taken from `reading.js` by
name, is run against a real IndexedDB store: a save that holds only some fields keeps the rest, and
term lookups merge and stay capped at 120. Run with `PHLOEM_BROWSER=webkit` too.

`reading-pdf-find-place.test.js` checks that Find's ink sits on the words it found. A generated
three-page paper has a two-column page 2 set as two text blocks with line breaks, as typeset papers
are, so in Chromium its text layer's `<br>`s run past the layer's bottom; most of its matches are in
the lower half. Find steps down through every match, back up, and zoomed in, and each time every
`.text-layer` and `.highlight-layer` has `scrollTop` and `scrollLeft` 0 and the current highlight lies
over the glyphs where the canvas drew them (the fixture's PDF coordinates mapped onto the canvas
box). Zoomed in, the match is centred across. With `overflow: hidden` forced, as on iOS 15, Find still
scrolls only the pane and a layer scrolled by anything else goes back to 0. Playwright's WebKit lays
the breaks out without overflow, so the bug shows only in Chromium. Run with `PHLOEM_BROWSER=webkit` too.

`reading-find-close.test.js` covers closing Find. The bar ends with a 44 pt ✕ labelled "Close Find"
and the search field's own clear X is hidden. The ✕ closes the bar, clears the find highlights and
returns focus outside it; Escape closes it with focus on the page (what a tapped ↑ or ↓ leaves on the
iPad), on ↑, on ↓ and in the field, and never closes the paper. With a dialog or the reference card
open, Escape closes that first and the next one closes Find. Find then opens and finds again. Run with
`PHLOEM_BROWSER=webkit` too.

`reading-find-shortcut.test.js` covers Find's keys, with a Mac, a Windows and an iPad user agent. Cmd+F (Ctrl+F on
Windows) on the paper, from the page or from a note, opens Phloem's Find with its field focused and its text
selected, and its keydown is `defaultPrevented`; a second press in the field is not, so the browser's find is one
press away. Cmd/Ctrl+G and Shift+Cmd/Ctrl+G step through the matches and update the counter while Find is open, and
are left alone while it is closed. Ctrl+F with a Mac user agent (a text-editing key there), Alt with it, the library,
an open dialog and the reader after it is left are never taken. `/`, plain `f` (reader full screen), Enter, ↓ and
Escape still do what they did. Run with `PHLOEM_BROWSER=webkit` too.

`reading-workspace-restore-group-state.test.js` checks bulk lasso move/restore
compatibility, timestamps, exact optional metadata, validation and input
immutability. Its 1,000-stroke fixtures bound point-copy work rather than relying
on machine-specific timing thresholds. Run these state checks with `node --test`;
the PDF checks also require the browser dependencies described above.

`monet-studio-worker.test.mjs`, `monet-studio-workerd.test.mjs`, and
`monet-studio-browser.test.js` are site tests for the self-serve Monet studio.
The first runs `monet-studio/src/worker.js` and its `PaintQuota` Durable Object
over in-memory storage with a fake OpenAI. It covers:
allowed origins; the per-visitor and total daily allowance; free refunds for
failures before OpenAI starts; at most one mid-stream refund per visitor and
five per day; refusals and delivered paintings never refunded; owner-side
problems reported as "closed"; the upload cap for chunked bodies; visitor IDs
that cannot be reversed; the skill-based request; and canvas sizing. The second runs the same Worker in
Cloudflare's runtime through `wrangler dev` (`npx wrangler@4`, or the binary in
`MONET_WRANGLER`). The third drives `/monet/` in Chromium through the Worker:
choosing a photo, partial previews, download, compare, language switch, the
daily limit, the phone layout, and the unchanged Dropbox flow when no Worker is
configured. Run them with `node --test tests/monet-studio-worker.test.mjs`,
`node --test tests/monet-studio-workerd.test.mjs`, and
`node tests/monet-studio-browser.test.js`.

`daily-fun-fact.test.js` is a site test, not a reader test. It checks
`scripts/add-daily-fact.js` (run by the daily fun-fact workflow) against the real
queue and both queue entry shapes, and needs no browser:
`node --test tests/daily-fun-fact.test.js`.

`reading-pdf-accent-text.test.js` verifies separate accent glyph composition without
losing real word spaces or native selection offsets. `reading-zen-find-clearance.test.js`
checks responsive Find controls against the full Zen rail and resized Workspace paper.
`reading-workspace-paper-edge.test.js` also covers minimum paper splits and short
landscape rails in Scroll, Page and Book.

`reading-guide-thickness-percent.test.js` covers the guide's thickness as a percent slider
(40–250%) in the reading settings and the Zen guide menu: an older saved S/M/L carries over
once (S 60%, M 100%, L 160%), both sliders agree, the band grows with the value, and it persists.

`reading-highlight-crisp-text.test.js` covers highlight rendering: words under a PDF
highlight stay black (the highlight layer blends with the page instead of tinting the words),
and the Highlight strength slider lightens or deepens the colour without fading the words.
In Zen's docked colour column the slider stands upright and follows the finger or mouse up
and down. Run with `PHLOEM_BROWSER=webkit` too.

`reading-selection-workspace-drag.test.js` covers dragging a fresh (unsaved) selection into
the open workspace by finger on Android-style touch screens: a short hold picks the passage
up, a quick tap keeps the selection, a hold let go anywhere but the workspace leaves the
selection as it was, and an iPad keeps its native behaviour untouched.

`reading-export-annotated-pdf.test.js` covers Export annotated PDF: highlights (words still
dark under them), handwriting and notes are written into the original at the spots shown on
screen, including on a cropped page and a rotated page; notes become standard PDF comments.
The Zen ••• menu downloads it on the web; in the iPad app it goes to the share sheet (a
second tap shares the finished file if iOS says the first tap expired) and stays hidden
without one. Run with `PHLOEM_BROWSER=webkit` too.

`reading-pdf-sticky-notes.test.js` covers sticky notes on PDF pages: Sticky note in the ✎
menu (also the toolbar and touch dock), placing one with a mouse, Pencil or finger tap (in
Scroll and on a Book leaf, without highlighting or turning the page), typing, editing, a
second tap closing it, colors, dragging to move, deleting, Undo/Redo of each, an empty new
note leaving nothing behind, the Notebook list and its jump, every note staying on its spot
across zoom, Page/Book layouts, a rotated and a cropped page and a reload, and Export
annotated PDF writing each as a PDF comment centred on that spot. It also runs the frozen
v206 merge code (`fixtures/reading-merge-v206.js`) as an older installed Phloem through a
sync round trip: it drops the unknown notes field when its own copy is newer, this version
restores the notes and stamps the paper newer so the old copy takes them, and tombstones
keep deleted notes deleted. Run with `PHLOEM_BROWSER=webkit` too.

`reading-android-touch.test.js` covers Galaxy (Android) feedback: dragging a selection over
the blank gap between lines or past a line's end stays with the nearest words instead of
jumping to the page's start or end (PDF.js's end-of-content guard; the iPad text layer is
unchanged), and a selection extended with the handles onto more lines highlights only those
lines, not the whole page; a hovering pen no longer drags the reading guide (a pen tap places it, a mouse
still carries it); and holding a citation opens its card when Android's own long-press
(contextmenu, or the pointer taken at ~400 ms) arrives before the half-second timer, for
a finger and an S Pen, while an early cancel (scroll) and a mouse right-click stay quiet.
Run with `PHLOEM_BROWSER=webkit` too.

`reading-zen-second-tap.test.js` covers the Zen rule from readers' feedback: tapping the
button that shows something open closes it and opens nothing else. That includes the dock
popouts, the Workspace, the highlighter (via ✎ and the Highlight button beside the
Workspace), the pen (via ✎), and Find, Reading settings and the Notebook (via •••). Run
with `PHLOEM_BROWSER=webkit` too.

`reading-guide-controls-step-aside.test.js` covers Houfu's "the guide icon is not very
distinguishable" and "this side panel stays on": Guide is a captioned icon (19 px, like Listen)
on the rail, in its controls, on a phone's More and in Discuss, with its accessible name
unchanged. Guide controls stay while a mouse rests on them (a scroll there too), survive a
mouse that leaves and returns within 2.4 s or comes back while they fade, and fade away after
it (a slider dragged off them and let go counts as leaving); a press on them stops a step-aside
on its way. A scroll of the paper closes them at once, and a trackpad's stream of small
scrolls, or a mouse leaving mid-fade, fades them once without flicker (a fade, not a cut; with
reduced motion a scroll closes them at once, timed against the countdown). ArrowDown, Space and
PageDown close them right after a click on Guide, and ArrowDown, again and again or held, after
a click on an option, before the keys stop, because the focus a mouse press moves onto Guide or
an option is dropped (Chrome focuses a pressed button and Safari does not, so the focus checks
bite in Chromium); the rail then rests again with no focus ring, the Guide that is on still
showing at .46. Neither a second click on Guide that closes them, a press that slides off an
option or Guide, a right-click, nor a click on a slider's label leaves focus behind, and a
slider still held keeps them through a key. Night, the Workspace highlighter and Contents (on a
paper with bookmarks, from the rail or by T after a mouse opened them) close them without
handing the focus to Guide. Focus moved in without a pointer, by its own click or by an
assistive technology's press as Chrome builds it (a focus, then a mouse press at the button's
centre), stays where it lands, on an option or on Guide; on an option it keeps them when a
mouse leaves and goes back to Guide on a scroll of the paper. Shift with ← or → (placing the
guide), and Home and End from the rail, keep them; End from inside the paper (where it moves
it) and an arrow with Option close them. Keyboard focus in them keeps them, through a mouse on
a slider, a reading key and a mouse passing by, and Escape or a scroll of the paper closes them
back onto Guide; reopened from the keyboard after a step-aside they show fully; keyboard focus
on Guide alone does not keep them once a mouse leaves; turning the guide off closes them and
hands the focus back to Guide as before. With the guide on, a mouse carrying it, or a scroll of
the paper, lets the rail rest, coming near the rail wakes it, and so does a mouse once the
guide is pinned. On an iPad no timer closes them and a tap on the paper does, and a tap on
Guide, opening or closing them, leaves no focus there. Run it with `PHLOEM_BROWSER=webkit` too.

`reading-workspace-fast-ink.test.js` covers writing speed on a full Workspace (Galaxy tablet
feedback): the stroke being written draws in its own layer above the saved ink, a pen lift
adds one path without re-reading every saved stroke, and the eraser tests only nearby
strokes yet erases exactly the one it crosses. Run with `PHLOEM_BROWSER=webkit` too.

`reading-workspace-scroll-mid-stroke.test.js` covers writing while the Workspace paper scrolls
under the Pencil (the end of a flick, a resting palm): the stroke keeps going, the samples after
the scroll land on the paper under the Pencil, the whole line saves, and an eraser sweep keeps
erasing across a scroll. Run with `PHLOEM_BROWSER=webkit` too.

`reading-workspace-dark-ink.test.js` covers Workspace ink in the dark theme: the black pen
writes and shows white on the dark sheet (its swatch reads "White ink") and the same
handwriting is black again in the light theme. It is still saved as black, so older app
versions sync it unchanged; writing on a light sticky note stays dark, and white ink that
runs onto a note it doesn't belong to stays visible there. Run with `PHLOEM_BROWSER=webkit` too.

`reading-paged-zoom-turn.test.js` covers zoomed-in page turns in Page/Book layout: turning
forward from a page's bottom-right opens the next page at the same zoom on its top-left,
turning back opens the previous page on its bottom-right, and a page jump opens on the
top-left. Not zoomed in, pages stay centred. Run with `PHLOEM_BROWSER=webkit` too.

`reading-workspace-bottom-dock.test.js` covers the Workspace docked below the paper, the
default in portrait and tall windows (iPad portrait 820×1180 with touch and an iPad user
agent, and a 390×844 phone): the horizontal divider's drag, keys and saved split; rotation
to side by side and back; carrying the divider to the bottom edge (docks below) or the
right edge (docks beside, or says it is too narrow); the ⋯ menu's Dock below / Dock beside,
remembered per orientation; the Zen rail, pen and highlight toolbars, Find and the
selection card staying on the paper half; a saved highlight dragged down into the
Workspace; writing and sticky notes below; and the full-screen Workspace on a phone on
its side. Run with `PHLOEM_BROWSER=webkit` too.
