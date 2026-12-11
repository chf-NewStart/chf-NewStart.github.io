# Phloem status and handoff

The one place to see where Phloem stands and what's next. Every session that changes
Phloem (by hand or by a scheduled task) updates this file in the same push. Newest first
under **Log**. Keep it short; link to commits and files instead of copying them.

## Now (2026-12-10)

- **Guide icon and Guide controls, v265 (web). Goes live on houfu72.com with this push (2026-12-10). Not in the
  iPad app yet: its newest build, 1.2.11 (61), bundles v258 (Waiting for Review since 2026-11-26, manual release),
  and 1.2.10 (57, v253) is the one on sale on iPads and Apple-silicon Macs, so v259–v265 reach the app with its
  next build.** Houfu, from a screenshot of the Zen reader in Chrome on a Mac with the guide on: the Guide icon "is not
  very distinguishable", and "this side panel stays on a bit".
  (1) **Icon.** The rail's Guide button was the text glyph ▰ at .78rem with no caption, between captioned Listen,
  Night, Scroll and Contents. It is now an SVG (`.guide-icon`: a page dimmed above and below one clear band, the
  guide itself) with a **Guide** caption, drawn at 19 px like its neighbours. The same icon replaces ▰ in the Guide
  controls' on/off row, a phone's More › Reading guide, and Discuss › Start with › Guide; that panel's hint no longer
  names the glyph. The hidden `#focusBtn` and `#touchGuide` keep ▰.
  (2) **Guide controls step aside.** `#zenGuideMenu` closed only on a click or tap elsewhere (the paper, another rail
  button), Escape, Guide, turning the guide off, or a shortcut that opens another panel (/ or Cmd/Ctrl+F for Find, T
  for Contents), and while it was open the rail never rested (`zenWake` skips idle with a popout open); reading on a
  Mac with the mouse and trackpad, nothing closed it. Now (`stepAsideZenGuideMenu` in `reading.js`) they fade out
  (0.18 s; with reduced motion they just close) on a scroll of the paper or a reading key (Space, Page Up/Down, the
  arrows, with or without Option, Cmd or Ctrl; not Shift with ← or →, which in the PDF view puts the guide on one
  half; they stay for those in Reader view too, and so in an EPUB, where they leave the guide alone; Home and End
  only with the focus in the paper, the one place they can scroll it from) pressed anywhere but in the controls, a
  text field or a panel with its own keys (a dialog, the Notebook, Reading settings, Find, the Workspace, a sticky
  note), and 2.4 s after a mouse leaves them (a slider dragged off them and let go counts) unless it comes back. A
  mouse on them or focus in them (from the keyboard or assistive technology) holds off that countdown, and focus in
  them holds off reading keys too; a scroll of the paper closes them even then and hands that focus back to Guide, as
  Escape does. A slider still held holds off all three. Once they begin to fade, only the mouse coming back or a
  press on them stops it; more scrolls, a held key or the mouse leaving mid-fade do not start it over, which would
  make them flicker. **Focus.** Chrome focuses a button a mouse presses (Safari does not), and the next Space or
  arrow turns that focus into a ring. On the rail a ring keeps the rail awake (v264 too, for example after a second
  click on Guide closes them), and on one of their options the key would count as one in the controls and keep them
  open. Guide and its controls now drop the focus a press moved onto them as the press is let go, wherever that is,
  when a right-click opens a menu (a Mac swallows the release), and at the click for a tap (Chrome focuses a tapped
  button only after the finger lifts) or a click that hands it on while they are open (a label to its slider). Focus
  that a press did not move stays, and so does keyboard focus: an assistive technology focuses its button before it
  presses it (by Chrome's source, VoiceOver's press then comes as a mouse press at the button's centre; not tried
  with VoiceOver itself). The focus that turning the guide off hands back to Guide stays too, until a press somewhere
  else moves it (a click on Guide keeps it in Chrome). Six reviews found the paths: a click on Guide, a second click
  that closes them, a press on an option that does not end in a click there (slid off, released elsewhere, a
  right-click), a scroll that dropped keyboard focus, assistive technology's focus once the mouse had been used, a
  tap on Guide that closes them, and T (Contents) after a mouse opened them. An earlier try at the
  assistive-technology path kept the focus of any press with no position: VoiceOver's press has one, and a mouse let
  go in the top-left corner of a fullscreen screen has none. Night, Contents (on the rail or by T) and the Workspace
  highlighter now close the controls without handing Guide the focus (Chrome still leaves its own focus on the
  clicked button, as on v264 for every rail button). Still as on v264: a pick in the Layout, More or Annotate popouts
  hands the focus to its button, and the next reading key rings it and keeps the rail awake until a click on the
  paper (both engines); a press held through a window switch can leave Chrome's focus on Guide (a ring that keeps the
  rail awake) or on one of their options, which then keeps them open through reading keys and the countdown until a
  scroll of the paper, a click or Escape; Space on a rail button reached by Tab starts the crawl (in the Page and
  Book layouts, turns the page) instead of pressing it, and the arrows move the paper beside an option (the reader's
  own keydown). In Reader view the arrows and Page keys close them too, though there they move the paper only with
  the focus in it. On touch they close as before: a tap on the paper closes them, and no timer does.
  (3) **The rail rests while you read with the guide.** With the guide on, a mouse carrying it across the paper and a
  scroll of the paper (pinned or not) no longer wake the rail (`zenReadingMotion`); the rail wakes when the pointer
  comes within 56 px of it, on a click, a tap or a key, as before on any mouse move with the guide off or pinned (a
  pinned guide does not follow the mouse), and on any scroll with the guide off. Safari follows a scroll with a mouse
  move of its own, so there a scroll under a pinned guide still wakes the rail a moment later. Before, every mouse
  move woke it, so with the guide following the mouse it was almost never at rest. While it rests, the Guide button
  of a guide that is on stays at .46, as Undo, Annotate, the highlighter and Listen do while they are in use, so the
  rail stays findable (Reader view has no layout button to mark it). **Houfu: say if the rail should wake on every
  move again** (Open questions).
  Tests: new `tests/reading-guide-controls-step-aside.test.js` (README entry), 22 checks; it passes in Chromium and
  WebKit, four times each, and so does `reading-guide-pen-controls` (Chromium; it skips WebKit). Taken out one at a
  time, 40 of 43 parts of the change fail it in at least one engine (five focus parts only in Chromium, the engine
  that focuses a pressed or tapped button). The other three are backups neither engine needs: the hover test inside
  the countdown (a mouse that comes back has already called it off), the slider-release listener (both engines send a
  leave when a dragged slider is let go off the controls), and the keyboard-focus test when a press's focus is
  dropped (in either engine's default settings, the focus a press moves never shows as keyboard focus). All 165
  reader tests in Chromium, before the review fixes: 157 pass; reading-cloud-auto-sync, reading-gdrive-unreachable,
  reading-split-undo-browser, reading-sync-own-copy, reading-workspace-lasso-browser (a restored highlight gains
  `restoredAt`) and reading-workspace-paper-edge (1024×420 times out) fail on v264 (cc43ed6) too, and
  reading-book-curl-showthrough and reading-vertical-book-flow pass when rerun alone (the Mac was under heavy load).
  With the review fixes, which act only on the rail and the T shortcut, the 63 tests that touch the rail or the guide
  (the other 102 were not rerun): in each engine all pass but reading-split-undo-browser and
  reading-workspace-paper-edge, which fail the same way on v264. Some passed only when rerun alone: reading-pdf-ink
  (in Chromium a WebKit run held its fixed port; in WebKit one timed check of pen ink, which this change does not
  touch), and reading-book-guide in WebKit once `CHROME_PATH` is unset (the runner hands it Chrome's path).
  reading-zen-compact-browser fails in WebKit as often on v264 as on the branch, always at the same line (alone and
  alternating, over three rounds: the branch failed 5 runs of 7, v264 6 of 7).
  Not tried on a real iPad, in the Mac app or on an Android device.

- **v259–v264 (2026-12-01 and 12-02) went live without entries here;** their commit messages on `main` are the
  record (a real sample paper and Drive sync controls in the library, merged typed notes and safer Drive saves,
  merged passage highlights and exact look-ups, Wikimedia thumbnails, passage actions in rows, easier passage
  explanations). They are in no app build yet.

## Earlier (2026-11-26)

- **Workspace › More › Export PDF, v258 (web and iPad 1.2.11 (61)). Goes live on houfu72.com with this push
  (2026-11-26).** Codex wrote it on 2026-11-24 as v255 in `phloem-workspace-export`, for local app builds 59 and 60
  (what it does, how, and Codex's checks: Earlier (2026-11-24) below). It is committed here unchanged except for the
  version numbers and one review fix to the browser path (below): every `?v=` in `reading.html` (21, with v255's new `reading-workspace-pdf.js` tag) is 258,
  `reading-sw.js` is `phloem-shell-v258`, and the iPad build is 61 (`CURRENT_PROJECT_VERSION` in both configurations,
  `apps/ipad/tests/bundle.test.mjs`). It exports the arranged whiteboard (quote cards, sticky notes, Unicode text,
  pressure-sensitive handwriting beyond the visible viewport): in the iPad app as vector WebKit PDF pages through the
  share sheet, each file named with its local date/time and an 8-character export ID; in a browser through a print
  window with Save as PDF. **App 1.2.11 (61) with v258 submitted, Waiting for Review (2026-11-26 17:47 EST,
  submission 3d90d8d1; Houfu, after trying build 61 from TestFlight: "Works, submit it"). Manual release: press
  Release after approval.** Uploaded 2026-11-26 with the API key, VALID, in TestFlight for Internal Testers and
  friends2 with a What to Test note. Version record iOS 1.2.11 created (manual release, copyright "2026 Houfu Chen"),
  build 61 attached. What's New (en-CA) leads "You can now export a paper's Workspace as a PDF or as Markdown." and
  leaves out Cmd+F and Cmd+G, which nobody has pressed in the app yet. Description, keywords, screenshots, the preview
  and the review contact carried over; review notes untouched (they still name 1.2.5 (build 49); Houfu edits them).
  Archive and derived data were deleted after upload. **1.2.10 (57, v253) is still the one on sale.**
  Applying v255 onto v257 conflicted only in the stamps of `reading.html` and `reading-sw.js` (v255's lines kept, the
  number raised) and in this file (both sections kept); `reading.js` and the rest applied cleanly.
  Tests on branch `claude/phloem-v258`: `reading-workspace-pdf`, `reading-pdf-find-place`, `reading-find-close`,
  `reading-reader-place-reload`, every `reading-workspace-*` suite (Markdown export `reading-workspace-export` among
  them) and the offline and update suites (`offline-shell-slow-network`, `reading-app-update`, `reading-install-dialog`)
  pass in Chromium and WebKit: 85 of 86 runs (8 WebKit runs skip, Chromium-only touch and storage checks);
  `reading-workspace-paper-edge` still stops at 1024×420 in Chromium, the known layout bug (Earlier (2026-11-25)).
  `apps/ipad` 23/23; `www/bundle-manifest.json` lists `reading-workspace-pdf.js`; `npm run ios:sync` changed no
  tracked file; a Debug simulator build succeeds as 1.2.11 (61). Not checked on a real iPad from this branch (Codex
  checked builds 59 and 60 on one).
  Review fix: in a browser, Save as PDF from the print window kept only the first page of the board. The window copied
  the reader's body classes, and `body.reading` is fixed to the window, so cards, notes and ink lower on the board were
  left out. It now copies only the page's own (`html`) classes, keeps its body static, and prints the occupied part of
  the board (cards and ink plus a 24 px margin) over as many pages as it needs. `reading-workspace-pdf` now covers the
  print window: in Chromium the printed PDF has the near and the far note (2 pages), and in both engines every card and
  stroke is inside the printed area. Safari's own print was not tried (Playwright's WebKit cannot print to PDF). The
  iPad app's native export is unchanged.

- **Cmd/Ctrl+F opens Phloem's Find, v258 (same push, no new stamp).** With a paper open, Cmd+F (Apple: Mac, iPad,
  iPhone, the iPad app's hardware keyboard) or Ctrl+F (elsewhere), without Shift or Alt, opens Find with its field
  focused and its text selected, as `/` does, and keeps the browser's find from opening; from a note or a sticky
  too, and from a Workspace beside the paper (its card fields and board, or the page after a tap in it); never with a
  dialog open or with the Workspace over the whole paper. Pressed
  again in Find's field it is left to the browser, so the browser's find is one press away. While Find is open,
  Cmd/Ctrl+G and Shift+Cmd/Ctrl+G step to the next and previous match (what Enter and Shift+Enter do); closed, G is
  the browser's. Both work from a Workspace beside the paper too; with the Workspace over the whole paper (which
  hides the Find bar) F and G are both the browser's. Ctrl+F on a Mac is a text-editing key and is never taken. The library and settings keep the
  browser's find. `/`, plain `f` (reader full screen) and Escape are unchanged. The Find buttons' tooltips and
  `aria-keyshortcuts` name the platform's key. Apps that host a browser may take Cmd+F before the page (Codex's
  built-in browser, for one, as the user was told; not tried); `/` still works there.
  Review fixes in the same push: (1) from a note or the Ask field, with the notes opened by a click, Find's first match
  closed the sheet and gave focus back to the More button, so typing went to the reader's one-letter keys (`f` asked
  for full screen); the sheet now leaves focus in Find's field. (2) Escape with focus in the Workspace (on the board,
  in a card, or on the page after a tap in it) closes an open Find once the Workspace's own menu, selection or gesture
  has had it; on `main` it did nothing there. (3) Closing Find now forgets a search still waiting from typing, so the
  first Enter or Cmd/Ctrl+G after reopening steps on instead of starting again at match 1. (4) With the Workspace
  over the whole paper (a short window), Cmd/Ctrl+G from the board stepped the Find hidden under it and scrolled the
  hidden paper; G there is now the browser's, as F was, and `reading-find-shortcut` checks it at 844×390. The iPad app has no native key commands (no `UIKeyCommand`, `pressesBegan`
  or `findInteraction` in the app or Capacitor 8.5.2), so the page gets Cmd+F. In `reading.js` only; new test
  `reading-find-shortcut` (Mac, Windows and iPad user agents) fails on `20738da` and passes after, in Chromium and
  WebKit. Also passing in both engines: `reading-pdf-find-place`, `reading-find-close`, `reading-find-highlight`,
  `reading-pdf-find-contents`, `reading-zen-find-clearance` and the suites that press reader keys (`pdf-ink-hold`,
  `pdf-links`, `sync-quiet`, `workspace-view`, `highlights`, `pencil-highlight`, `split-undo-browser`,
  `workspace-ink-view`, `zen-default-browser`, `zen-ipad`, and in Chromium the three Chromium-only Workspace ones);
  `reading-workspace-paper-edge` stops at its known 1024×420 spot. `apps/ipad` 23/23.

- **Find's highlights stay on the words, and Find closes, v257 (web). Live on houfu72.com since 2026-11-26,
  together with v256. In the iPad app from 1.2.11 (61), in review; earlier builds have v254.**
  Houfu on the iPad, two-column paper, Find "degradat": right in the abstract, but in the introduction every
  highlight sat about 237 px up and 40 px left of its words; and "no way to close the search box easily not by esc
  not by clicking x". (1) Find brought a match into view with `scrollIntoView`, which scrolls every scrollable
  ancestor; the page's text and highlight layers clip their overflow, so they are scroll boxes, and on a dense page
  (PDF.js ends each line with a `<br>`, and in Chromium those pile down the layer past its bottom) a match in the
  lower half scrolled the text layer inside its own box. A new `revealInPane` scrolls only `#documentPane` (Find in
  PDF and Reader view, and the reviewer comment anchor); the layers are `overflow: clip` where supported, `hidden`
  still first for iOS 15, and any layer that scrolls is put back to 0. (2) The bar had no close button, the field's
  built-in X only emptied the text, and Escape closed Find only with focus in the bar, which a tapped ↑ or ↓ on the
  iPad doesn't give; in Zen that Escape closed the paper. The bar now ends with a 44 pt ✕ ("Close Find"), the field's
  own X is hidden, and Escape closes an open Find bar wherever focus is in the reader, after a dialog, the reference
  card, a sticky note being edited, the Zen popouts and the cards, and before reader modes and the paper.
  Tests: new `reading-pdf-find-place` (29 checks; 12 fail on 156aa71 in Chromium; Playwright's WebKit lays the line
  breaks out without overflow, so there only the clip check fails on 156aa71) and `reading-find-close` (17 checks;
  the ✕ checks and Escape from the page fail on 156aa71, which closed the paper). Around them, 22 suites
  pass in Chromium and 20 of 21 in WebKit (`reading-find-highlight` runs only in Chromium; `reading-zen-compact-browser`
  fails in WebKit on 156aa71 too, at its text-layer selection), `apps/ipad` 22/22.
  Not checked on a real iPad or in the app's web view.
  **Shipped:** pushed to `main` on 2026-11-26 together with v256, replayed unchanged onto that day's fun-fact commit
  (the reviewed branch heads are `156aa71` and `05e3cb9`). The iPad app has it from 1.2.11 (61), in review
  (see above). Codex's v255 (Workspace › Export PDF) landed next as v258 (see above), with the
  same stamp conflicts as v256's: the higher number kept, with v255's `reading-workspace-pdf.js` lines.

## Earlier (2026-11-25)

- **Reader view keeps its place over reloads and cold starts, v256 (web). Live on houfu72.com since
  2026-11-26, together with v257. App builds still have v254 until the next one.** It was the first open question below; a
  portfolio review raised it again. One change in `reading.js`, three causes:
  (1) Every start saved each PDF's derived data over its whole IndexedDB record while memory held only an empty
  `termLookups`. That wiped the stored Reader text of every paper, so the open paper rebuilt on alternate starts and
  dropped its saved place. `putDerived` now reads the stored record and merges into it in one transaction (duplicate
  and sync merges go through it too), and startup skips papers with nothing to save.
  (2) The place was restored only after the PDF had loaded. Cached Reader text is now put at its place as soon as it is
  on screen and its figures have been given their pictures, so a slow Drive or iCloud download no longer sits at the
  top, and leaving meanwhile keeps the place, the page and the library's page.
  (3) After a rebuild, which drops the saved fraction, Reader view lands on the saved page, not the top. Papers already
  wiped on a device rebuild once on their next open and land that way.
  (4) Found in review of the branch: with figures near the place, the saved place slipped back with every start. The
  place is restored, the figures around it then get their pictures, the text grows, and the scroll listener saved the
  place again as a smaller fraction though the reader had not moved (24-page paper with a figure on every page, 8
  reloads: about 2,500 px back in Chromium, about 560 px in WebKit). v254 took the same first step and then lost the
  place altogether. A restored place now keeps its saved fraction until the reader moves (`holdReaderPage`,
  `saveCurrentReadingPosition`). Telling that the reader moved is stricter too (`readerHoldMarks`): in Chromium a
  figure loading above the screen moves the scroll position and one loading on screen moves the text, and the two
  together passed for the reader. The hold now remembers where every paragraph from the top of the pane to the reading
  line sits and lets go only when the scroll position and all of them have moved. Same paper: 8 reloads at 60% in both
  engines, and 21 places from 40% to 64% with 3 reloads each in Chromium: the saved fraction never changes (holding
  the fraction alone, 2 of those 21 places still took one step).
  Tests: new `reading-reader-place-reload` (68 checks; 42 fail on v254 in both engines, where the `putDerived` and hold
  checks are one each, and on db47601, the commit before the review fix, 12 in Chromium and 13 in WebKit) passes in
  Chromium and WebKit. Each start is put at the saved fraction of the text as it is at that moment within 1 px, and
  once the reader has stopped, the saved fraction is where the pane is (0.0 px at the 5 places checked, 10 runs). Around
  it, 32 suites in Chromium and 14 in WebKit pass, `apps/ipad` 22/22. `reading-pdf-ink` in WebKit is flaky on a
  loaded Mac: 72/72 in 2 of 4 runs here and in 3 of 4 on the commit before, one stroke-timing check in PDF view each
  time. Not checked on a real iPad or in the app's web view.
  **Known limit, old and still there: where a start lands is exact only for papers without figures.** The place is a
  fraction of the text's length, and a figure gets its height only when its picture loads, which happens near the
  screen. So the same fraction is a different line when different pictures are loaded: the landing is off by what the
  pictures loaded when the place was saved, and not yet when it is restored, add to the text above and below it.
  Measured on generated papers, 1280×800. Four figures on the first four pages, read to 60%: 464 px off in Chromium
  and 424 px in WebKit (v254's working reloads: exact in Chromium, 318 px in WebKit). A figure on every page (5 starts
  at each of 8 to 14 places from 35% to 70%): a start can land up to 3 to 4 paragraphs from where the reader stopped,
  and two starts at the same place can land up to about 700 px apart in Chromium and about 400 px apart in WebKit,
  depending on which pictures had loaded when the place was set (the same spot at most places, about 130 to 200 px apart
  at some, and 386 to 737 px at a few).
  The saved place itself no longer moves: while the reader does not scroll, none of this adds up from start to start,
  and a scroll saves the place afresh from where the reader is.
  Real papers were not measured. Giving each figure its box before its picture loads would fix all of it. Not done
  here: the stored figure box (`fb`) gives a figure's shape, but its width on screen also needs the scale it was
  cropped at, which is not stored, and papers built before v245 have no box.
  **Shipped** to `main` on 2026-11-26 with v257 (see Now). Codex's v255 (`phloem-workspace-export`, now v258) stamped
  the same files: `reading.js` merged cleanly; in `reading.html`, `reading-sw.js` and this file the higher number
  and v255's `reading-workspace-pdf.js` lines were kept.

- **Four stale browser suites repaired, tests only (same branch).** `reading-workspace-paper-color`,
  `reading-split-undo-browser` and `reading-pdf-ink` still listed the Zen dock without Listen and Night, which have been
  in it since about v221 and v236. `reading-workspace-browser` compared a Workspace card with the library card of the
  open paper, which wears the selection ring; it now compares with that card unselected. All four pass in Chromium and
  WebKit (`reading-pdf-ink` 72/72).
  **`reading-workspace-paper-edge` still fails in both engines, and is left that way: it catches a real layout bug.**
  It stops at 1024×420 at the minimum split. Beside Workspace in a short window the Zen rail folds into more columns
  (`reading.css`, at max-height 544 and 325) and with today's 10 or 11 buttons is about 140 px wide, but
  `reading-workspace.css` reserves a 114 px gutter for it (max-height 440; 162 px at 325), so the dock covers the ends
  of lines. Widening the gutter alone makes page mode worse: its fit takes the gutter off both sides and the page
  shrinks to almost nothing. Needs Houfu's layout decision (page mode centred beside the rail, or a shorter dock
  beside Workspace). Widths are from the 2026-11-25 read-only check, not measured again here.

## Earlier (2026-11-24)

- **Dated PDF exports, local app build 60.** Each native whiteboard PDF now has a local date/time and eight-character export ID in its filename, while retaining a separate temporary export directory. Continuing to draw changes the editable board; it does not modify an earlier exported PDF. Build 60 was installed and verified on Cloud without uninstalling, retaining Production CloudKit. No App Store/TestFlight upload or public deployment was performed then; it went to the website as v258 on 2026-11-26 (see Now).

- **Workspace > More > Export PDF, local app build 59 / reader v255.** The new action exports the arranged whiteboard, including quotes, sticky notes, Unicode text and pressure-sensitive handwriting beyond the visible viewport. The iPad app captures vector WebKit PDF pages, keeps ordinary notes and drawings together where they fit, skips empty gaps, and opens the system share sheet for Save to Files or sharing. Existing Markdown export remains available. The browser action opens a print window with Save as PDF. The live board, note text, zoom and stored ink are preserved; portrait keeps its existing bottom dock and landscape keeps its side dock.
  Implementation: `reading-workspace-pdf.js` is the temporary DOM capture surface; `PhloemWorkspacePDF.swift` and `PhloemWorkspaceExportPlugin.swift` provide native PDF assembly and sharing. The native reader allowlist includes the new local module. Dark-theme black ink is rendered dark on the PDF's white paper. No network service is involved.
  Validation: 23/23 native bundle/security tests; `reading-workspace-pdf` passes in Chromium and WebKit (offscreen content, Chinese notes, ink, portrait bottom dock, native menu routing and unchanged saved state); existing Markdown export passes desktop/iPad/phone in WebKit; offline cache checks pass v255. The shared native PDF service passes its three simulator export checks, with PDFKit and Poppler visual inspection.
  **Local installation status:** Phloem 1.2.11 (59) installed successfully on Cloud and the installed bundle/version was verified. The existing app was updated without uninstalling it. No App Store/TestFlight upload or public website deployment was requested or performed then; the website gets it as v258 on 2026-11-26, and iPad 1.2.11 (61) bundles v258 (see Now). The connected iPad is Cloud; the development provisioning profile covers it. A temporary build entitlement explicitly retains the Production CloudKit environment used by the existing TestFlight app; source entitlements are unchanged.

## Earlier (2026-11-17)

- **Workspace › More › Export Markdown, v254 (web; Houfu's overnight list: "Phloem Workspace export").** Until now only
  reading lists (Markdown/BibTeX) and a paper's annotated PDF could be exported; the Workspace had nothing. The new menu
  item (desktop, iPad and phone, in the Workspace's own ⋯ menu) downloads `Workspace - <paper title>.md` (the iPad app
  opens the share sheet instead): every quote card and note on the board in board order (rows top to bottom, left to
  right within a row, 40-unit row tolerance), each quote with its paper (title, authors, year, venue, DOI link, else a
  web link) and its page ("p. 4", or "paragraph 5" for a Reader view clip), then its note; note cards as notes.
  **Handwriting is left out** and the file says so with a count (drawing it as an image was not cheap enough to be
  worth it in Markdown). Clips that are only in Clips, not on the board, are left out. Year and DOI come from the paper
  if it has them, else from a reading-list entry linked to it (the reading list stores DOIs lowercased; DOIs are
  case-insensitive). Reads only: no stored data shape changed (`PhloemWorkspaceState.exportMarkdown` in
  `reading-workspace.js`, `exportWorkspaceMarkdown` in `reading.js`).
  Tests: new `reading-workspace-export` (pure checks plus desktop, iPad and phone windows, Chromium and WebKit, all
  pass; checks order, citation, page, notes, the handwriting line, the status line, the menu staying on screen and that
  saved data is unchanged); `reading-workspace-state` pins the new API name. All `*workspace*` suites,
  `reading-app-update` and `reading-lists-browser` in both engines: the only failures are `reading-workspace-browser`
  `reading-workspace-paper-color` and `reading-workspace-paper-edge`, in both engines, which fail the same way on live.
  **App 1.2.11 (58) with v254 uploaded 2026-11-17 with the API key, VALID, on TestFlight with a What to Test note. Not
  submitted for review** (needs Houfu's own words; review notes untouched). 1.2.10 (57) is Ready for Sale. No version
  record for 1.2.11 was created. Archive and derived data were deleted after upload.

## Earlier (2026-11-06)

- **App 1.2.10 (57) submitted, Waiting for Review (2026-11-06 00:43 EST, submission 3a591809; Houfu: "put that as the
  new App Store build and push"). Manual release: press Release after approval.** Build 57 replaces 56 on the same
  version record: 56's submission (efd3af93) was cancelled before review. It bundles reader **v253** and the app's
  `maximum-scale=1` (commit 95da859; `apps/ipad` 22/22). Archive
  `~/Library/Developer/Xcode/Archives/2026-11-06/Phloem 1.2.10 (57).xcarchive`, uploaded with the API key, **VALID**, in
  TestFlight for Internal Testers and friends2 with a What to Test note. What's New gains one line for the iPhone fixes;
  description, keywords, screenshots and review contact carried over; review notes untouched (Houfu edits them).
  **1.2.9 (55, v250) is still the one on sale.**

- **iPhone: a double tap no longer zooms the library, and the Lists label no longer floats, v253 (web; Houfu's screen
  recording: "the double tap is strange zooming. Also scrolling the category will have list floating").**
  The label: the phone rule made it `position: sticky` with its own background, so it stayed put and the pills slid
  under it. It now scrolls away with them (`reading.css`).
  The double tap: `* { touch-action: manipulation; }` at the top of `reading.css`. iOS starts touch-action afresh at
  every scroller, so a rule on the root misses what is inside one. Any rule of an element's own still wins, so the
  reader's, the ink tools' and the figure viewer's are unchanged. The website keeps pinch zoom. In the app the viewport
  also gets `maximum-scale=1` (`nativeHtml` in `apps/ipad/scripts/build-web.mjs`): Capacitor turns pinch off
  (`scrollViewWillBeginZooming` in `WebViewDelegationHandler.swift`), so a zoomed page had no way back, and now nothing
  can zoom it, a focused field with small type included. The reader's own pinch is its own code and still works.
  **What switches double-tap zoom on, on Houfu's phone, was not found.** In the app on a simulator a double tap at
  normal zoom does nothing in every state tried (no page overflow, after a pinch, after Wall then List). The recording
  shows it right after Wall to List. With the viewport forced to `width=402`, real double taps zoom the page 1.6x, which
  looks like the recording, and that is how before and after were compared. The fix blocks it however it starts.
  Checked with real touches through an XCUITest remote on a throwaway iPhone 18 Pro simulator, iOS 27 (test tool only,
  not in the repo), not on a real iPhone. Zoom forced on: v252 zooms on Wall, Offline and the Library tab, v253 stays at
  1 on all 10 targets. The app as built: all 10 stay at 1. A real swipe on the list row: v252's label stays at x=40,
  v253's leaves with the pills (x=-255). Same on v252 and v253: PDF pinch zooms the PDF (402 to 501 wide), Reader pinch
  changes the text size (25.92 to 18.14 px), swipes scroll, double-clicks still reach the page, and flipping between
  PDF and Reader lands on the same spots. A throwaway iPad Pro 11-inch M5 simulator, iOS 27: all 10 double taps stay
  at 1, and PDF pinch (834 to 1035 wide) and swipes match v252. Reader pinch is phone-only by design. Apple Pencil can't
  be driven this way; the ink rules are unchanged and `reading-pdf-ink` fails only where it fails on live.
  Tests: `reading-library-list` gains the label check (fails on the old CSS) and the touch rule checks;
  `apps/ipad/tests/bundle.test.mjs` pins the app's viewport and that the website's has no `maximum-scale`. Full run:
  Chromium 161 of 169, WebKit 99 of 103. The failures are the ones that also fail on live (`reading-split-undo-browser`,
  `reading-pdf-ink`, `reading-workspace-browser`, `reading-workspace-paper-color`, and in Chromium
  `reading-workspace-paper-edge`), and in Chromium three that passed alone on a re-run under less load
  (`reading-book-guide`, `reading-contents-one-tap`, `reading-library-stack`).
  Seen and left: on the website at phone width some text fields are under 16 px, so iOS Safari may zoom on focus
  (notebook editors, page note, list add and others); pinch undoes it there. The simulator's hardware keyboard could
  not confirm that zoom either way.

## Earlier (2026-11-05)

- **App 1.2.10 (56) submitted, Waiting for Review (2026-11-05 22:55 EST, submission efd3af93; Houfu: "check and push
  the newest to the store pls"). Replaced by build 57 before review (see Now).** Build 56 bundles reader **v252**
  (Contents stays in Reader view) and v251's shelf rules. Commit 267f3ee sets 1.2.10 / 56 (`bundle.test.mjs` pins them;
  `apps/ipad` 22/22). Archive `~/Library/Developer/Xcode/Archives/2026-11-05/Phloem 1.2.10 (56).xcarchive`, uploaded
  with the API key, **VALID**, for Internal Testers and friends2 with a What to Test note. Version record iOS 1.2.10:
  What's New leads "Contents now stays in Reader view."; description, keywords, screenshots and review contact carried
  over; review notes untouched (Houfu edits them). **1.2.9 (55, v250) is Ready for Sale.**
  Checked in the app's real web view, in the simulator, on a test copy of the Debug build with a script injected into
  its bundle (not shipped, not in the repo): iPad Pro 11-inch M5 on iOS 26.5 and iPhone 15 Pro on iOS 18.2. Contents
  shows in both views (first under More on the iPhone) and a tap there reaches it; the list stays inside the real safe
  areas (32/20 and 59/34); the heading lands below the status bar; the PDF opens on that page; closing and reopening
  the paper and a reload both keep the heading. Taps were scripted with hit tests, so a real finger, momentum scrolling
  and a real device are still unproven.
  **That check confirmed an older bug, not fixed here: kill and relaunch the app and Reader view is back at the top of
  the paper** (page 6's place is kept for the PDF; the text scroll is gone). On start `putDerived` replaces each PDF's
  stored reader data with whatever is in memory, so Reader view rebuilds, and a rebuild deletes `readerScroll` and
  `focusPara`. See Open questions.
- **Contents stays in Reader view, v252 (web; Houfu: "where the fk did contents go after changing to reader view").**
  Why it was gone: a rule hid the Contents button outside PDF view, at least since Oct 27; v243 reworked the dock and
  kept it, and the tests split the same way (Contents was only checked in PDF view, Reader view's tests never looked
  for it). The new test generates its PDFs in code; no real paper goes in the repo.
  What it does now: Contents is in the dock on iPad, first under More on iPhone, in Pages & zoom and on the T key, in
  both views. In Reader view an entry moves to its heading and stays in Reader view (`contentsGoTo`,
  `readerParaForContents`); a tap during the text build waits for it and lands. The two views keep one place: back on
  the PDF it opens on that heading's page (`holdReaderPage`), and that page survives a late figure, a text size step and
  a reload. A jump lands clear of the notch, the "Use Phloem here" bar and an open Find bar. Listen doesn't pull the
  page back right after a jump.
  The matcher (`contentsFind`, `contentsParaOnPage`) copes with numbering, spaced or fused letters, running heads in
  either order ("Title 143", "67 References"), a heading on the page after its bookmark, a heading that runs into its
  text, and a sentence that opens with the title. On 20 of Houfu's real PDFs, offline: 802 of 864 entries land on their
  heading (first version 699), none worse, 422 of 540 on the bookmark's own line (first version 377). No PDF body text
  was pasted anywhere and all runs blocked non-localhost.
  Older place bugs fixed on the way, all with checks: leaving within 600 ms of a scroll zeroed the saved spot; the
  library's refresh button and "Reload to update" did the same; a place in the first 1% of a long book was lost on every
  flip and reload (the pane kept PDF view's scroll); a search hit's jump right after opening could be undone by the
  end-of-open restore; a long Contents list ran under the notch.
  Tests: `reading-contents-reader-view` 168 checks in Chromium, 160 in WebKit (its newer checks fail on each earlier version). Full run 169 suites in Chromium and 103 in WebKit: what fails also fails on live (`reading-pdf-ink`'s three dock sizes, `reading-split-undo-browser`, `reading-workspace-browser`, `reading-workspace-paper-color`, and in Chromium `reading-workspace-paper-edge`). Two WebKit flakes on a busy machine: `reading-book-guide` (also on live) and the last hold check in `reading-pdf-links`, a race in that test: it does not wait for the replacement PDF to open (with the import slowed by 1.5 s it fails on live too, in both engines; 8 of 8 on live and on v252 otherwise). Not run on a real device (see the
  simulator check above): momentum scrolling and iOS 15 are unproven.
  Tried and taken out again: skipping saves until a paper has picked up its place. It fixed "leave right after opening
  saves page 1 and fraction 0" (old, live too), but a review found it stopped saves while a PDF downloads from Drive or
  iCloud. The better fix is to restore as soon as the text is on screen, not after the PDF loads; see Open questions.
  Seen and left, all rare or old: a chapter and its first section with one title share a landing; a heading Reader view
  stripped as a running head lands at its page start; a number-first running head on the same page ("144 Some Words of
  Advice" above "6.4 Some Words of Advice") wins; Listen's bar can cover the last heading when the final section is one
  sentence; the reading guide band stays where it was on a jump (as in PDF view); landscape phone in a read-only second
  tab covers More's top row (Pages & zoom still works); rotating in Reader view loses the place; very narrow iPad
  windows overlap the rail; 1 to 1.7 s from tap to landing on a 15,000-paragraph book in WebKit; web-link bookmarks show
  "Could not open that chapter" (same as live); Contents needs the PDF on the device; after 6 s Listen follows its
  sentence again; on an iPhone the "Reader view · headers and footers removed" line at the very top of a paper sits
  under the status bar.

## Earlier (2026-11-04)

- **Shelf rules fixed after a check of Houfu's real library, v251 (web; asked for by the v250 session after a read-only
  check of his 101-paper library found 13 of 93 shelf guesses wrong).** Each rule-level cause, with the document that
  hit it: (1) a title ending in "form" was paperwork ("Computational models of plant development and form", New
  Phytologist 2012): now only a named form (application, consent, registration, request, claim, tax, enrolment,
  sponsorship… form, so "CGC-Advertising-SponsorshipForms.indd" still is one) or a form number (Form T2202, IMM 5257),
  and a journal article's DOI or journal lines win; (2) "transcript" was paperwork ("…Metabolite and Transcript
  Levels…", Carrari 2006): now academic/official/unofficial transcripts and transcripts of records only; (3)
  "PUB-836A" in `OMAFA_PUB-836A_EN_AODA-1.pdf` was a course code: publication, report, form and standard numbers are
  not, and a numbered publication counts toward Books & textbooks; (4) "chapter" made "Background reading list
  (proposal chapter 2)" a book: a proposal/thesis/manuscript chapter now counts toward My notes & meetings (with
  "reading list"/"reading guide"), and pages cut from a book ("Ch4", "Chapter 10", "book pp 47-65", the three
  Taiz-Zeiger excerpts) go to Books; (5) the suggested keep for a duplicate pair was the "Recovered paper 1"
  placeholder (added at time 0) over Wu et al. 2019: placeholders and generic titles are now ranked last; (6) topics
  whose papers are all on reading lists already (`main`, `coupling`, `fba` there) defaulted to "Make a reading list":
  they now default to "Just shelve the papers", and the preview says why; (7) no PDF in his Mac Chrome had cached page
  text, so the DOI, journal-line and ISBN rules never ran in the tidy: the preview now reads the first pages of each
  PDF stored on the device without cached text with PDF.js (as an import does; the progress line counts every paper;
  closing the preview stops it; kept in memory only, nothing written), and the file's own page count beats a stale
  stored one (a book stored as 18 pages has 544). Also, in the same rules: two or more DOIs on the opening pages are
  citations (the reading guide cites two), so none is taken as the document's own, and a DOI read from the text is
  stored only on a paper; "cv." (cultivar), "proof of concept", the verbs "permits" and "resume" no longer mean
  paperwork. A read-only check against 62 of his PDFs on disk (`~/Desktop/PhD/tomato-dfba/papers`, imported into a
  throwaway headless Phloem, not his Chrome): every document above lands right with and without its text, and no
  other paper changed shelf. Tests: `reading-shelves-state` 16 (6 fail on v250), `reading-shelves-browser` 55 (6 fail
  on v250). Houfu may already have applied the tidy by hand; these fixes are for future imports and other devices.
  Seen, not changed: "guide" as a verb ("…models can guide experimentation", Benes 2020) still counts toward Books
  when no text is read. The tidy was not run on Houfu's library. Web only: the iPad app gets v251 with its next build
  (1.2.9 (55) bundles v250); no App Store build was made.

- **App 1.2.9 (55) submitted, Waiting for Review (2026-11-04 13:59 EST, submission 77973012; Houfu: "so lets push
  the newest ver to app store then"). Manual release: press Release after approval.** Build 55 bundles reader
  **v250** (shelves and Tidy library, with v248's For my research and v249's first-tap tiles). Commit c920125 sets
  1.2.9 / 55 (`bundle.test.mjs` pins them; `apps/ipad` 22/22). Archive
  `~/Library/Developer/Xcode/Archives/2026-11-04/Phloem 1.2.9 (55).xcarchive`, uploaded with the API key, **VALID**,
  In Beta Testing for Internal Testers and friends2 with a What to Test note. Version record iOS 1.2.9: What's New
  leads "Library shelves, and For my research."; description, keywords, the 9 screenshots and the review contact
  carried over; review notes still copied from 1.2.5 (Houfu edits them). **1.2.8 (54, v247) is Ready for Sale.** It
  was built on branch `ipad-release-1.2.8-54` (worktree `~/Developer/phloem-grip`, never pushed), so main goes from
  1.2.7 (53) straight to 1.2.9 (55). Next build: v251 (the shelf-rule fixes the tidy check found). Not run in a
  simulator or on a device.

## Earlier (2026-11-03)

- **Shelves and Tidy library, v250 (web; Houfu approved the design: categories that organise themselves, a one-time
  tidy with a preview, done when the tests pass and it is live).** (1) **Shelves by kind of document**: Papers, Books
  & textbooks, Course notes, My notes & meetings, Personal & admin (`reading-shelves.js`, data only). A new paper
  lands on one from every import path (PDF and Word imports, the list's Choose PDF, pasted text, Europe PMC full
  texts, the starter guide) by rules, no AI: a DOI, journal lines on the first pages, arXiv or Europe PMC → Papers;
  an ISBN (check digit verified), guide/handbook/edition, 150+ pages → Books; a course code with lecture words →
  Course notes; meeting/supervisor/notes/plan titles, Word drafts, pasted text → My notes; enrolment, immigration,
  visa, sponsorship, forms → Personal & admin; any other PDF → Papers. The card beside the wall has a shelf menu, so
  a wrong guess is one tap. A shelf is the plain `category` (stamped like any move), so v247 and the iPad app show
  shelves as categories and lose nothing; records from older clients stay Unsorted until moved or tidied, as do
  recovered placeholders. (2) **Group**: By shelf, By reading list (a paper on two lists shows under both; "Not on a
  list" last) or All together, remembered per device (`readingRoom.libraryGroup.v1`); the wall, List view and search
  filters follow it. (3) **Tidy library**, offered once per device above the library and always in Settings › Tidy
  library: a preview that writes nothing (shelf per paper, changeable or "leave"; topic categories such as `main`,
  `coupling`, `fba`, `proj` → a reading list, kept as a shelf or just shelved; duplicates by DOI, fingerprint or
  specific title with a Keep choice, Merge for same-kind copies or Remove, all unticked, a warning when the PDFs
  differ; "Recovered paper" placeholders, unticked). Applying first saves the whole library to IndexedDB
  (`state:snapshot:tidy-backup`, works with localStorage full) and an undo record (`tidy-undo`); only what is
  ticked happens. Undo is new changes, so other devices follow: shelves go back unless moved again since, the
  tidy's lists and entries go, merged or removed copies come back under new ids with their files (tombstones are
  permanent) and list entries point at them again, and an untouched kept copy returns to its pre-merge self.
  Removed and merged copies keep their files on this device until Settings › Delete pre-tidy backup. **Not run on
  Houfu's library**: he runs it from the app. (4) **At Houfu's request mid-task**: the wall's category rail is now
  compact DM Sans pills that wrap onto rows (one swiping row on a phone), the open shelf filled in and the only one
  with ✎ ‹ ›, any shelf takes a dropped paper and drags to reorder with a mouse; "Reading wall" in Charter, no
  highlighter stroke or handwritten pill labels. The reading list's tabs wrap (phones: one swipe row that keeps the
  open list in view); at 1000px and wider each list is a table (Paper | My question, three lines, tap for the rest
  | action), cards below that. Tests: new `reading-shelves-state` (9 node tests) and `reading-shelves-browser` (49
  checks, Chromium and WebKit); `reading-library-stack` and `reading-library-list` checks for the old highlighter
  rail rewritten for the pills; `reading-docx-review` source check follows the wall's new code;
  `reading-lists-browser` checks the Europe PMC paper's shelf. Results of the related suites: see the Log entry.
  The iPad app still bundles v247 until its next build. Not tried on a real device.

- **Selection tiles act on the first tap while an answer is open, v249 (web; Houfu: "Yes, fix it here", after v248
  found it).** With a definition or an answer open in the selection card, a press on another tile closed the answer
  on pointer-down; the shorter card was placed again under the pointer, the press ended elsewhere, and the tile did
  nothing. Copy, Add note, a highlight colour, To workspace and Park question lost the first press on a laptop
  (Highlight and Save to Clips worked only by luck of where they sat), and the phone row's Copy, Highlight and More
  on a phone. Inside the card the
  answer now closes on the `click` that follows the press (`lookupCloseAfterTap`), after the tile's own handler, so
  the tile acts and the answer still closes as before; a touch that scrolls the card is no tap and leaves the answer
  open. Presses outside the card close it at once, as before. Test: new `reading-selection-tap-after-answer` (16
  checks in Chromium and WebKit; 8 fail on v248 in both). 27 selection, Define, Listen, Clips, Workspace, keeps, touch, phone,
  iPad and Zen suites pass in both engines, `reading-research-relevance` included, except main's known WebKit failure
  in `reading-zen-compact-browser` (the same assertion on main). Not tried on a real device.

- **For my research, v248 (web; Houfu: he gives a summary of his own research, and a button beside Define, Copy, Save
  to Clips, Workspace and Park question says how a highlighted passage relates to, differs from or helps it).**
  (1) **Research profile** (Settings › For my research, or the button itself while there is none): five short fields
  (research question; system / organism; methods; what I claim is new; open problems), 400 words at most (Save waits
  above that). Three ways in, each ending in an editable draft that only **Save profile** keeps: write it; **Draft from
  a paper in my library** (AI drafts from the paper's abstract and introduction: the opening pages up to a Methods or
  Results heading, at most 8,000 characters; a field the draft leaves empty keeps what was typed); **Paste from your
  AI** (Copy prompt for ChatGPT or Claude with the manuscript attached, then paste the answer back; JSON or the five
  headings, Markdown ignored). It lives in `state.researchProfile` with an `updatedAt` clock and syncs in all three
  payloads (GitHub's encrypted `reading-room.enc.json`, Drive, iCloud); the newer copy wins whole, and Delete leaves an
  emptied, newer profile so the deletion syncs too. (2) **For my research** is a slim full-width seventh row under the
  six tiles (`#selectionResearch`); on a phone it sits under More below its three tiles, and the four-button phone row
  is unchanged. The answer card, titled **For your research**, gives up to three lines (Supports / Differs / Use it
  for), each naming the profile field it bears on, or the single line "No clear link to your work." The prompt
  (`researchRelevancePrompt`) judges only the passage and its surrounding excerpt (`lookupPaperContext`), asks for NONE
  when a link would be generic or guessed, and adds the reading list's "My question" when the open paper has one; the
  parser drops any line that names no field, so a vague or rambling reply also reads as no clear link. **Keep in
  Clips** saves the passage with the answer as the clip's note (`addReadingExcerpt(selection, null, note)`).
  (3) **Privacy:** only this action reads the profile (the test checks the other AI prompts). On-device Gemini runs it
  wherever the browser has it, even with a cloud provider set up; the profile dialog says where the profile goes and
  offers the switch. The first press with a cloud provider names it and its host and waits for **Send to …** (per
  device, `readingRoom.researchRoute.v1`). The iPad app has no on-device model, so there it always goes to the chosen
  provider after that yes; `ipad.css` hides the button, the settings section and the dialog wherever cloud AI is off
  (China mainland storefront), and the iPad provider note and `phloem-ipad/privacy.html` (updated 3 Nov) name the
  profile. (4) Pressing Define, What does it mean? or For my research while an answer is open no longer moves the
  card from under the pointer, which lost the tap (the other tiles: v249, above). Test: new `reading-research-relevance` (74 checks in Chromium and WebKit: prompts and parsers, laptop, phone,
  a PDF, Drive sync, the iPad bundle's region rule; it fails on v247). 57 related suites (selection card, Define, What
  does it mean?, AI providers and the iPad AI bridge, Clips and Workspace drops, iCloud/Drive/GitHub sync,
  persistence, two tabs, reading lists, settings, phone, iPad, Zen) pass in Chromium and WebKit except main's known
  failures (`reading-pdf-ink` 69/72, `reading-split-undo-browser`, and in WebKit `reading-zen-compact-browser`), which
  fail the same way on main; `apps/ipad` 22/22. Not tried on a real iPhone or iPad. The apps get it in the next build
  after 1.2.7.

- **Glass guide handle, v247 (web; replaces v246's edge tab).** Houfu disliked the v246 tab (an edge-glued tab looks
  like a stashed Picture in Picture video), rejected handles off the guide (mocks A–D), then asked for "the handle for
  the old one glass". The round 42 px handle is back 8 px in from the guide's left on phone and iPad, but clear glass:
  no fill, a lit rim, a top shine, a faint shadow, and a frosted rim only (`.guide-grip::after`, masked
  `backdrop-filter`), so words under it read sharp through the middle. Pinned tints the rim; on a phone the pin dot
  stays hidden. The band-centre drag offset from v246 stays (no jump when grabbed off-centre). Test:
  `tests/reading-guide-phone-grip.test.js` (Chromium + WebKit). Not yet seen on a real iPhone; if he still finds it
  in the way, revert to v246 or ask him to draw again. Apps get it in the next build after 1.2.7.

## Earlier (2026-11-02)

- **Guide handle in the margin on a phone, v246 (web; Houfu, two iPhone screenshots of a Reader-view page: "the guide
  side pin the white thing is obstructing the text. Or move it only to margin so it doesn't block anything").** On a
  phone (`body.phone-ui`) the Rows guide's round 42 px handle sat 8 px in from the left, over the first letters of a
  line, and the pin dot beside it sat on the words too. It is now a slim tab (12 × 44 px) hanging off the band's
  right edge at its top, in the 14-18 px margin; its touch area reaches 2 px left of it and 12 px above and below, so
  it covers no word. Pinned shows as an accent tab instead of the dot. A drag from the tab steers by the band's
  centre (as the Spotlight lens already did), so the band does not jump and the paper and PDF column are picked under
  the words, not under the margin. iPad and desktop keep the round handle; Columns and Spotlight are unchanged.
  Test: `tests/reading-guide-phone-grip.test.js` (Chromium and WebKit). Not tried on his iPhone yet. **Open:** he
  asked whether Contents should stay in Pages & zoom as well as More (phone) / the dock (iPad); it is there on
  purpose since v243 (`reading-contents-one-tap` checks it), so it waits on his answer.

- **Daily reading on a phone and an iPad, v245 (web; Houfu: "See what else u could do to better reading experience
  on phone and on iPad. Make urself a daily user, and a designer").** Claude read two real papers (Plant Physiology
  2022 kiab548, two columns; Frontiers 2016) through a day's use on an emulated iPhone and iPad (WebKit) and fixed
  what got in the way most. (1) **Small print offer:** at a phone's width a two-column page sets body type near 6 px,
  and Reader view was three taps away (More → Text size → Reader view). The first time such a PDF opens on a phone
  (median word height on screen under 9 px, measured from the text layer), a chip above the bar says "Text too
  small? **Aa Reader view** ×". Once per paper (`readingRoom.readerOffer.v1`); × or any bar button or two screens of
  reading put it away; never on an iPad, nor on a phone on its side (type near 12 px there). (2) **The view is
  remembered:** each paper reopens in the view it was last read in on that device (`readingRoom.readerView.v1`, set
  in `updateReaderMode`), so the phone keeps Reader view while the iPad keeps pages. (3) **One place across views:**
  Reader view now saves the page under its reading line (`ch.readerPlace {page, at}`, plus `readPage` and
  `readThroughPage`, so the library's "Page N of M" counts Reader view reading; it stayed at "Page 1" before).
  Switching views or reopening lands on the page read last in either view (`newerPdfPage`, `newerReaderPage`; page
  level, and the same page keeps each view's exact spot). Reader view spots saved before v245 (a fraction only) stay
  as they were. (4) **Figure viewer:** a Reader view figure or equation is now a button (corner badge on figures); a
  tap opens it full screen on a dark stage. Pinch, double-tap, the wheel or + − 0 zoom it (1–6×), a drag pans, a
  swipe down, Escape or Back closes it (its own history layer, `{phloem:'figure'}`), the caption sits below (beside it
  on a phone on its side), a one-time tip says how to zoom, and **View on page** opens its PDF page. Reader view built
  from v245 on keeps each crop's box (`fb` on caption and equation paragraphs, `figureCropBox`), so the viewer redraws
  the figure from the PDF at screen sharpness and again when zoomed (at most 4096 px a side, about 12 MP). Papers
  whose Reader view is older zoom the saved JPEG (1.6× the page) until it is rebuilt. (5) **Accents:** publisher fonts
  set an accent as its own glyph ("Le´o", "Universite´", TeX's "L´eo"); Reader view swaps it for the combining mark
  after its letter (same length, so highlight, note and Listen offsets stay), only on letters that accent belongs on
  ("don´t" and a "3´ UTR" stay), the side the paper uses elsewhere breaking ties. Display only; stored text unchanged.
  Test: new `reading-daily-reading` (37 checks in Chromium, 34 in WebKit; fails on v244), including that the chip waits
  while a card is open (it fails without that guard). 65 related suites (phone, text size, Zen, iPad dock, Workspace, ink,
  contents, find, Listen, citations, Define, library, persistence, PDF position and zoom, iCloud web) pass in both
  engines except main's known failures (`reading-pdf-ink` 69/72, `reading-split-undo-browser`,
  `reading-workspace-paper-color` and `-edge`, and in WebKit `reading-zen-compact-browser`). Not tried on
  a real iPhone or iPad: the Simulator is still blocked on this Mac. Seen on the way but not changed (ideas for
  next): Reader view repeats the title at the top, split in two; Oxford fonts' "þ" for "+" ("NHþ4"); Frontiers' editor
  and reviewer block comes before the abstract; italics (species names) are lost in Reader view; on an iPad in
  portrait Reader view lines run about 82 characters.
  **App: 1.2.6 (52) released 2026-11-02 (Ready for Sale) after approval; 1.2.7 (53) submitted 13:32 EST, Waiting for
  Review (submission bb770ef8; Houfu: "review passed, push new"). Manual release: press Release after approval.**
  Review notes still name 1.2.5 (build 49) (copied forward; Houfu edits them).
  Build 53 bundles reader **v245** (archive `~/Library/Developer/Xcode/Archives/2026-11-02/Phloem 1.2.7 (53).xcarchive`),
  uploaded with the API key, **VALID**, In Beta Testing for Internal Testers and friends2 with a What to Test note. No
  1.2.7 version record yet. App tests 22/22 (`bundle.test.mjs` pins 53 and 1.2.7; `package.json` follows 1.2.7).

## Earlier (2026-11-01)

- **Text size on a phone, v244 (web; Houfu: "Also try to make the text size changeable is that doable for the
  phone?").** On a phone a PDF page is fitted to the screen's width, so its body text is tiny. Type size existed only
  for articles and Reader view, two menus deep (More → Reading settings → Text), in a tall sheet that covered the
  words being sized, and a pinch on text did nothing (the pane only pans). (1) **More → Text size** (phone only,
  right after Contents) opens a short sheet above the bar: small A · size · big A; tap the size to reset. On text it
  changes the type 70–190% in 10% steps, the same `comfort.size` as Reading settings, kept across reloads. (2) **The
  paragraph being read stays on its line** when the size changes (`setTextSize` anchors the paragraph 180 px down the
  pane, or the one under a pinch); Reading settings' A−/A+ use it on every device. (3) On a PDF the same buttons
  **zoom the page** (Pages & zoom's −/Fit/+; small A is off at Fit). The sheet explains that a page cannot rewrap
  and offers **Reader view**, staying open so the rewrapped text can be sized at once; **PDF pages** goes back.
  (4) **Two fingers on text** step its size by 10%, the words between them held in place, with a short toast; phone
  only, because on an iPad a palm beside a finger or the Pencil must never resize the words. PDF pinch-to-zoom is
  unchanged. New ids `zenPhoneText` and `zenTextMenu` (inside `#zenMoreTool`; closed by ×, More, Escape or the other
  sheets). Test: new `reading-text-size-phone` (38 in Chromium, 32 in WebKit, which cannot send two touches; fails
  on v243). The 33 related suites (phone, Zen, iPad dock, zoom, paged, guide, Listen, find, Workspace dock) pass in
  Chromium; WebKit fails only `reading-zen-compact-browser`, as on main (its scripted selection comes back empty).
  Not tried on a real iPhone: the iOS Simulator will not start until Xcode 27.2 installs its newer simulator
  component (`xcodebuild -runFirstLaunch`, which needs Houfu's password).
  **App: 1.2.6 (52) submitted, Waiting for Review (2026-11-01 23:57 EST, submission f1e2cc5c; Houfu: "ok submit.").
  Manual release: press Release after approval.** Build 52 bundles reader **v244** (archive
  `~/Library/Developer/Xcode/Archives/2026-11-01/Phloem 1.2.6 (52).xcarchive`), uploaded with the API key, **VALID**,
  In Beta Testing for Internal Testers and friends2 with a What to Test note. It replaced 51 on iOS 1.2.6, and What's
  New leads with Text size on iPhone. App tests 22/22 (`bundle.test.mjs` pins build 52). The App Review notes went as
  they were: Houfu said submit without editing them, so they still name 1.2.5 (build 49) and "What's new in 1.2.5"
  (checked by substring; the reviewer key was not read or re-sent).

- **Contents one tap away, and "This paper" renamed "Pages & zoom", v243 (web; Houfu: "this paper button what it's
  doing. User might think it's paper info. Contents hiding too deep").** More's "This paper" (▤) opened page jumps,
  zoom, column view, Reader view and the rename, not information about the paper, and a paper's Contents sat a level
  below it (More → This paper → Contents → list). (1) **Contents** is now a dock button (list icon, captioned like
  Listen and Workspace) right after the page layout, shown only when the PDF has contents (bookmarks or a printed
  contents page read from the pages); **T** opens it on a keyboard. On a phone the bar stays Library · Look up ·
  Listen · Find · More and Contents is the **first item under More**. One tap opens the list itself. (2) The More item
  and its dialog are now **Pages & zoom** (stacked-pages icon); Contents stays in that dialog too. (3) The extra
  button made the dock run off short windows (441–495 px tall; with the Workspace open it needs 544 px, and main
  already clipped at 441–495 there), so the rail folds into columns at **544 px** instead of 440 px. IDs are
  unchanged (`zenReadingControls`, `readerControlsDialog`, `tocBtn`); new ones are `zenContents` and
  `zenPhoneContents`, kept in step by `showContentsButtons`. Test: new `reading-contents-one-tap` (31; fails on v242,
  where the button does not exist). Ran 44 related suites (Zen, dock, phone, iPad, Workspace, ink, contents, Night
  light) in Chromium and WebKit: only main's known failures (`reading-pdf-ink` 69/72, `reading-split-undo-browser`,
  `reading-workspace-paper-color`/`-edge`), plus `reading-zen-compact-browser` in WebKit, which fails the same way on
  main (b2dc0c9: its scripted text selection comes back empty).
  **iPad/iPhone app 1.2.6 (51) prepared, not submitted (Houfu: "Pushed? And to AppStore?").** 1.2.5 (49) is Ready
  for Sale. Build 51 bundles reader **v243** (archive `~/Library/Developer/Xcode/Archives/2026-11-01/Phloem 1.2.6
  (51).xcarchive`), uploaded with the API key, **VALID**, in TestFlight for Internal Testers and friends2, with a What
  to Test note. **Version record iOS 1.2.6 created** (manual release, copyright "2026 Houfu Chen"), build 51
  attached (replaced by 52 the same night, see above), What's New (en-CA) set: Contents one tap away, "Pages & zoom", Workspace strokes through a scroll (v242).
  App tests 22/22 (`bundle.test.mjs` now pins build 51). Not checked in a simulator. **App Review notes were copied
  from 1.2.5 and still name 1.2.5 (build 49)**; Houfu edits them himself (they hold the reviewer key). Submitting
  needs his "submit Phloem 1.2.6".

## Earlier (2026-10-23)

- **Workspace writing no longer stops mid-line, v242 (web; Houfu: "sometimes i write in workplace mode, the writing
  will stop, then once i lift the pencil and write again, it will be back to normal").** Any scroll of the Workspace
  paper ended the gesture in progress, pen strokes included: the line vanished and the Pencil drew nothing until it
  was lifted. On the iPad the end of a finger flick, or a resting palm, scrolls the paper a little just after the
  Pencil touches down. Pen and eraser strokes now keep going through a scroll; each sample is placed through the
  board's live position, so it lands on the paper under the Pencil. Drags, lasso and pinch still end on a scroll.
  **Not reproduced on a device** (the iOS Simulator has no Pencil): the cause is read from the code, as the everyday
  event that ended a stroke while the Pencil stayed down. A system pointercancel still drops the stroke, deliberately
  (v212). Test: new `reading-workspace-scroll-mid-stroke` (fails on v241 in both engines). The 53 Workspace,
  ink, Zen iPad, Night light and two-tab suites pass in Chromium and WebKit except main's known failures
  (`reading-pdf-ink` 69/72, `reading-split-undo-browser`, `reading-workspace-paper-color`/`-edge`).
  **iPad app: 1.2.6 (50) in TestFlight, not submitted (Houfu: "if so yea build").** Universal, reader **v242**,
  commit 5b0095b2, archive `~/Library/Developer/Xcode/Archives/2026-10-23/Phloem 1.2.6 (50).xcarchive`, uploaded
  with the API key: **VALID**, In Beta Testing for Internal Testers and friends2 (both get every build), with a What
  to Test list; not sent to the external "friends" group. No 1.2.6 version record was created. 1.2.5 (49, v240)
  stays Pending Developer Release, so pressing Release ships the version without this fix. App tests 22/22; not
  checked in a simulator (no Pencil there; the change is web-only).

- **Two tabs no longer overwrite each other, v241 (web; Houfu: "phloem should also work if i want to put 2 papers
  side by side idk", then "dont do this task if its gonna mess things up").** Each tab saved its whole in-memory library,
  so the tab that saved last quietly undid the other's highlights, notes, strokes or newly added papers. Now **one tab
  saves**: the writer is named by a small mark (`readingRoom.writer.v1`) and tabs talk over a BroadcastChannel
  (`phloem-tabs`). A tab opened while Phloem is in use elsewhere can still be read, but saves nothing, syncs nothing
  (its older copy could otherwise win a cloud merge) and cannot remove papers; a bar says "Phloem is open in another
  tab, so changes here are not saved" with **Use Phloem here** (the other tab saves what is waiting, steps aside, and
  this one reloads). A single tab, a reload, or a tab opened while the writer is in the background or closed takes over
  at once, with no delay or bar; a shown writer renews its mark every 5 s. Every save checks the mark first, so a tab
  waking from sleep never writes over a newer one. Reading-position and sync-merge saves are skipped quietly; edits say
  "Not saved". **Not in the iPad app** (`PHLOEM_NATIVE`: one window; nothing changes, no new build needed). Test: new
  `reading-two-tabs` (20; on v240 the first tab's newer highlight is lost). Full reader suite in Chromium and WebKit: only
  main's known failures (`reading-pdf-ink` 69/72, `reading-split-undo-browser`, `reading-workspace-paper-color`/`-edge`);
  persistence, sync and iPad suites pass in both; `apps/ipad` 22/22. A per-item merge version was also built and
  tested, then set aside as the bigger change (local branch `phloem-two-tabs-merge`, not pushed).
  **Two papers side by side: plan only, not built** (see Open questions).

- **1.2.5 (49) approved, waiting for Release (submitted 2026-10-22 16:11 EDT ; Houfu: "submit Phloem 1.2.5").** iPad + iPhone, reader v240, Waiting for
  Review (submission e7e06bc9), **manual release: press Release after approval**. Houfu edited the App Review notes
  himself (now 1.2.5 (build 49), "What's new in 1.2.5", providers line; 3,823 characters); Claude checked them by
  substring without reading the key back. If the reviewer key was not rotated before saving, rotate it after review.
  **Approved: Pending Developer Release** (checked 2026-10-23 through the API). Nothing is public until Houfu presses
  Release in App Store Connect, or tells Claude to release it.

- **Listen resumes at the right sentence, v240 (web; Houfu, testing v239: "it jumps to the next sentence after i exit and
  enter listen mode").** Two causes: a long sentence is spoken in pieces (`MAX_CHUNK` = 240), so leaving inside it
  resumed mid-sentence; and leaving a moment after the voice moved on resumed at the new sentence, skipping the one just
  heard. Each piece now records whether it begins a sentence (`first`, from `sentencePieces`), Listen resumes at the
  start of the sentence being read, and if that sentence had begun less than `VOICE_JUST_BEGAN` = 1.2 s before leaving,
  at the one before. `reading-voice-exit-resume-browser` now 8 checks (the skip-ahead case fails on v239). All Listen,
  phone and iPad suites pass in both engines. **Native build waits for Houfu's "ok"** ("after everything, just push the
  newest ver, after i say ok then make the build and make to app store connect"): 1.2.5 (48), prepared below, bundles
  v239; he said ok and build 49 with v240 is now on the 1.2.5 record (see below).

- **Phloem 1.2.5 (49) prepared for the App Store, not submitted (Houfu: "for phloem shall we publish the newest on
  iphone and mac and ipad too? the build 45 went through").** 1.2.4 (45) is Ready for Sale. **Version record iOS 1.2.5
  created** (manual release, copyright "2026 Houfu Chen"), **build 49 attached** (2026-10-22, after Houfu's "ok"):
  universal, reader **v240** (b7548124; Listen resumes at the start of the sentence it was reading), commit 1b36385d,
  VALID, with a What to Test list. Builds 47 (v238) and 48 (v239) stay in TestFlight only. What's New's Listen line now
  reads "Close Listen and open it again: it picks up at the start of the sentence it was reading." Commits 40edf019 (47) and 529c4dfd (48). Checked before upload: `apps/ipad` 22/22; `reading-zen-ipad`,
  `reading-workspace-bottom-dock`, `reading-phone-browser`, `reading-ipad-touch-dock`, `reading-workspace-move-tool`,
  `reading-night-light`, `reading-voice-exit-resume-browser` pass in Chromium and WebKit; in the simulators the iPad
  app's Zen dock has **Night** under Listen and its Workspace tools are Pen (default), Eraser, Lasso with **no Move**
  (the Move button is removed when `PHLOEM_NATIVE`), and the iPhone keeps Library · Look up · Listen · Find · More
  with Night light under More. **Listing:** the iPad 13" set (5 screenshots and the preview) carried over; the four
  **6.9-inch iPhone screenshots** are uploaded (`APP_IPHONE_67`, 1320×2868, processed). **What's New (en-CA)** drafted:
  iPhone, Night light, Listen resumes, the mirrored one-page turn, the whole-page highlight fix. **Description:** first
  line now "…research papers on iPad and iPhone." plus one iPhone sentence; the rest unchanged. Subtitle unchanged
  ("Read papers. Stay focused."). **App Review notes not changed:** the copy on 1.2.5 still says 1.2.4 (build 45) and
  still holds the reviewer Anthropic key; the API only replaces the whole text, so the edits are written out for Houfu
  (fits: 3,845 of 4,000 characters). The macOS 1.0 draft is untouched. No review submission was created.

- **Listen leaves no marks behind and resumes where it stopped; the lamp switch only where it lights paper, v239 (web;
  Houfu: "the speakers highlight wont go when i exit the speaker mode, also if i reenter the speaker mode, dont make it
  speak elsewhere"; "the night mode and night light mode in library are the same it seems").** (1) The Zen dock's
  Listen paused on a second tap, so the sentence stayed marked and the paper dimmed with the bar open; it now **opens
  and closes** Listen like the close button (play/pause stay on the bar; the phone's Listen stays play/pause).
  (2) After closing, Listen restarted at the top of the page; it now **remembers the sentence** (`voiceResume`) and
  resumes there when that sentence is still in view (a selected passage still wins; after moving to another page it
  starts where the reader is). (3) The top-bar lamp is hidden in the library (`body:not(.reading)`), where it only
  repeated the dark theme. Tests: new `reading-voice-exit-resume-browser` (4); `reading-night-light` 33. All Listen,
  phone, iPad dock and Zen iPad suites pass in both engines.

- **Workspace Move tool on laptops, v238 (web; Houfu: "same issue for workplace scroll"; then "on ipad app or browser,
  idont think we need a move button for the workplace section").** On a laptop every Workspace tool claimed the mouse
  drag (Pen, the default, drew; Lasso selected; Eraser erased), so the paper moved only with the trackpad. A **Move**
  tool (four-arrow icon, first in the toolbar) now exists **only on laptops** (`laptopPointer`: fine pointer with hover,
  no touch points, no iPhone/iPad/iPod/Android user agent, not the native app) and is their default: dragging blank
  Workspace paper moves it 1:1 and a flick glides (same feel as the PDF paper, v237); notes, grips and the selection
  keep their own drags; a stylus still writes while Move is on, as the Pencil does on the iPad. Picking Pen makes the
  mouse draw. On iPad (app or Safari) and phones the button is removed and the Pen stays the default, exactly as before.
  Also: a flick on the PDF paper now glides if released within `GLIDE_REST` = 100 ms of the last move (was 60 ms, too
  tight under load). Test: new `reading-workspace-move-tool` (7). The 45 Workspace-related suites pass in both engines
  except `reading-pdf-ink`, `reading-split-undo-browser`, `reading-workspace-paper-color`/`-paper-edge`, which fail as
  on main.

- **Natural dragging at any zoom, v237 (web; Houfu, after v236: at the normal zoom "dragging down" was "sometimes not
  respondant ... maybe you should mimic natural dragging").** At the normal zoom in Scroll layout a drag never moved the
  paper (v236 only grabbed a zoomed-in paper): from a word it selected, from blank paper it started a selection that
  the browser autoscrolled at its own pace. Now blank paper can be grabbed whenever the paper runs off the pane
  (`.paper-movable`; thin Zen scrollbars stay for zoomed-in paper only, `.paper-zoomed`), it follows the hand 1:1, and a
  flick **glides** on and slows like trackpad scrolling (`GLIDE_TAU` = 325 ms exponential decay; a drag that came to rest
  before release does not glide; any click, scroll, key or touch stops it). The grab begins only after `GRAB_SLOP` = 4 px
  of movement, so a plain click on the paper is still a click (it clears a selection, closes a card). Words still
  select (they cover only 14–20% of a typical page, so most presses land on blank paper). Page and Book at Fit have
  nothing to move. `reading-zoomed-paper-grab` now 37 checks (5 of the new ones fail on v236).

- **Zoomed-in paper moves on a laptop, and Night light is one tap, v236 (web; Houfu: "i cannot move the paper around
  once i zoom them in, on laptop, i have to zoom out and zoom back in", in Chrome, Page or Book layout, by click-and-drag
  and by scrollbars or keys; and "shall we make night light a button outside instead of inside?").** Trackpad
  two-finger scrolling was never broken (checked in Chromium and WebKit, all layouts, the guide and a 15-page paper);
  what was missing: (1) **click-and-drag** did nothing but select text, so a press on **blank paper** now grabs a
  zoomed-in paper and moves it (hand cursor; words keep the text cursor and still select; links, saved marks, stickies,
  the outer-edge page curl, Pencil, ink, eraser and sticky placing keep their presses); (2) **← →** always turned the
  page, so they now move a zoomed paper that runs off the side first and turn the page only at that edge (↑ ↓ already
  scrolled); (3) **Zen hid the scrollbars**, so a zoomed paper (`.document-pane.paper-zoomed`, kept current by a
  ResizeObserver) shows thin scrollbars on laptops. Zoomed means: Page/Book, any overflow; Scroll, wider than the pane.
  **Night light** is now a dock button ("Night", lamp icon, amber when on) under Listen and a lamp in the top bar next
  to the theme button; the More menu keeps it only on phones (`phone-only`), whose tidy bar stays as it is; the Reach
  slider stays in Reading settings. Tests: new `reading-zoomed-paper-grab` (29; 16 fail on v235), `reading-night-light`
  now 31 (dock and top-bar buttons). The dock has nine controls; at 1024×768, 768×1024 and 1024×390 all stay on screen
  (`reading-pdf-ink`'s dock check still expects seven ids, as on v235). Build 46 bundles v235, so these need build 47.

- **iPhone and Mac: universal 1.2.5 (46) in TestFlight, not submitted (Houfu: "also make sure phloem app is on
  iphone and mac too... idk").** (1) **iPhone:** `TARGETED_DEVICE_FAMILY = "1,2"`, version 1.2.5 / build 46, reader
  v235 bundled. The shared reader's phone layout (`body.phone-ui`, v224) needed no change; `isIpad()` still sees the
  iPad's desktop user agent with touch, so the iPad keeps its layout. The native shell now names the device
  (`window.PHLOEM_DEVICE`, a document-start user script in `PhloemBridgeViewController.swift`), so the adapter
  (`native/ipad.js`) and the iCloud plugin's messages say "this iPhone" / "this Mac"; iPad copy is word for word as
  before. **Checked in the iPhone 18 Pro Max simulator (iOS 27) in the real WKWebView**, driven through the simulator's
  Web Inspector socket (`output/phloem-iphone-1.2.5-2026-10-21/tools/sim-webinspector.py`, Debug builds only; the
  Simulator panel had no device access): portrait 440×956 and on its side 956×440 (bar becomes a right rail, text
  clears the Dynamic Island, landscape forced with a temporary Debug-only hook, not committed); Library; importing the
  eLife PDF; Look up (Wiktionary and Wikipedia over the network); Listen through `PhloemSpeech` (68 voices, the spoken
  sentence highlighted on the PDF page); select → Define · Highlight · Copy · More → Highlight; More menu; Night
  light. **iPad unchanged:** same build in the "Shots iPad 13" simulator: desktop UA, 5 touch points, no `phone-ui`,
  Zen side dock, "Phloem for iPad"; `reading-zen-ipad` 45/45 and `reading-workspace-bottom-dock` 2/2 (plus
  `reading-phone-browser` 5/5) in Chromium and WebKit before and after; `apps/ipad` tests 22/22 (new test pins the
  device families and the iPad orientation list). Commit 14b3f2a2; archive
  `~/Library/Developer/Xcode/Archives/2026-10-21/Phloem 1.2.5 (46).xcarchive`, uploaded with the API key: build 46 is
  **VALID**, in TestFlight for Internal Testers and friends2 with a What to Test list (iPhone, iPad, Mac); not sent to
  the external "friends" group (that needs beta review).
  **iPhone screenshots (6.9-inch, 1320×2868), ready:** `output/phloem-iphone-1.2.5-2026-10-21/UPLOAD-iphone-6.9/`
  (Listen to any paper · Look up any word · Mark what matters · Your papers, in your pocket): unedited simulator
  captures, same frame as the live iPad set, eLife CC BY credit; the Look up card is a Wiktionary text entry (credited)
  because Wikimedia photos are CC BY-SA. They go on the next version record, which App Store Connect only allows once
  1.2.4 leaves review. (2) **Mac:** already on. The public listing shows "Designed for iPad. Not verified for macOS.
  Requires macOS 12.0 or later and a Mac with Apple M1 chip or later", so the Apple-silicon availability setting is
  on (the setting itself is not in the public API, and the in-app browser has no App Store Connect sign-in). All three
  TestFlight groups have "iOS builds on Apple silicon Macs" on, so TestFlight on this Mac can install build 46: no
  device registration needed. The **macOS 1.0 draft** (created 2026-10-02, no build, no description) is untouched.
  While unreleased it does not block the iPad app on Macs; releasing a real macOS app on this record would replace it.
  (3) **Web follow-ups, not done here** (another session owns `reading.js`): the reader's own native copy still says
  "this iPad" on an iPhone (`iCloudDeviceName`, iCloud status lines, "Remove the saved … key from this iPad?"), which
  `window.PHLOEM_DEVICE` can fix; the Look up card links a Wiktionary definition as "Wikipedia article ↗"; Night light in
  a phone-sized portrait pane is barely visible.

- **Whole-page highlights on the iPad, found and fixed, v235 (web; Houfu: "i mean the entire page not the next page";
  where: iPad app and iPad Safari; how: Apple Pencil swipe and finger select + Highlight).** Reproduced in the iOS
  Simulator's Safari with a debug beacon. iPad WebKit's selection handles hit-test the empty text layer whenever they sit
  over blank paper, and the moving end snaps to the page's **first character** (or last). The end handle's knob hangs
  below the line, so the snap happens on the first move of a drag. The selection then runs from the page header
  (and, in PDFs that draw it early, the footer) to the passage; the next tap captured it and Highlight saved it as one
  highlight 0.93 of a page tall. A long-press on blank paper selects the page's first word the same way, and a Pencil
  swipe that touched down more than 12 px from the words was left to iPadOS, which makes a native selection that can
  start there. A handle drag sends the page one pointerdown and nothing else (no moves, no pointerup), and moving the
  selection mid-drag makes WebKit lose track of which end the finger holds (tried and seen in the Simulator), so the
  fix never touches a selection that may be in hand: `touchSelectionSnapGuard` (Apple touch only) keeps the last
  selection that was not a snap and hands it to `captureSelection`, and puts the visible selection back once it has
  been still for `SNAP_SETTLE` = 900 ms. A snap is an end that lands on a page's first or last character after
  skipping at least one line of text, so moving through the text onto the header line by line is kept. A fresh
  selection with an end on a page edge, far from where a press on blank paper landed, gives nothing to highlight and
  is cleared on lift. The Pencil highlighter now starts within `PENCIL_START_REACH` = 20 px of the words (was 12).
  Simulator check on the final code: the snapped drag settles back on the word, a long drag across the gap to the
  next block keeps its start, a blank long-press selects nothing. Test `reading-touch-selection-snap` (11 checks, iPad
  user agent) fails 8 on v234 and passes in Chromium and WebKit. Needs the next iPad build.

- **Night light, the page-curl underside, and selections that jumped pages, v234 (web; Houfu sent two photos of a
  paperback under a clip-on lamp: "idk if we could do a night light mode like this" / "the light doesnt have to be
  like mine, esp the orientation"; "when we flip, the filpped page is supposed to be the mirrored if look from the
  back right?"; "sometimes when trying to do highlight it will highlight the entire page").**
  (1) **Night light** (Reading settings → Night light, or ⋯ → Night light in Zen): a lamp pool over the paper in a
  dark room. One small canvas (about 430×290 px, ~30 ms to paint, repainted only when the pane's size or Reach
  changes) is stretched over `#documentPane` as a plain alpha layer (`#paneNight`, z 7, above the guide, never takes
  a touch, no blend modes or filters), so the light stays put while the paper scrolls or turns under it. The model is
  a spot lamp above the top edge: a beam plus a wider spill, cos³ fall-off, a soft knee for a broad lit plateau, and a
  seeded Neyman–Scott cluster of soft lobes (log-normal sizes) that makes the pool's edge uneven. The shade runs from
  faint amber to deep brown. **Reach** 0–100 (default 35): at 35 the far corners keep about 40% of the light and stay
  readable; at 0 about 15–20% (dramatic); at 100 it is a soft room light. The desk goes near-black with a warm spill.
  Turning it on also turns the interface dark (and back when off, unless a theme was picked by hand meanwhile) and
  moves Inverted paper to Cream. Saved in `readingRoom.comfort.v1` (`nightLight`, `nightReach`, `nightThemeAuto`) and
  applied at start-up, so a reload never flashes the light interface.
  (2) **Page-curl underside:** in the one-page (Page) layout the back of the turning leaf is the same page seen from
  behind, so its show-through must be mirrored, but the spread's extra `scaleX(-1)` on `.book-curl-back-sheet`
  un-mirrored it. One-page curls now drop that flip (the wash keeps its lighting). In Book spreads the back is the
  next page, which still reads the right way round.
  (3) **Selections that jumped pages (mouse, trackpad, Pencil):** a drag from a page's text into blank space (the
  desk beside the page, a margin) let the browser move the selection's end to the "nearest" text in document order,
  often on the next page; Highlight then refused it as spanning pages. `pageSelectionClamp` brings the end back to the
  starting page only when it escapes (below the text → its last word, above → its first, beside → the nearest words on
  that line). Finger selection keeps the native handles. **A whole-page highlight on the iPad was not reproduced**
  (on Apple touch no page-sized element can sit inside a range); if it happens again, a screen recording would show
  which path it takes. All three **need the next iPad build** (1.2.4 (45) bundles v232).

- **iCloud on the website, for use in China, v233 (web; Houfu: "make sure icloud works for everything in my web,
  including phloem and things like the journal writing" / "the goal is to allow me to use them in china").**
  Web sign-in is still the open blocker and needs Houfu's own Apple ID: Apple's sign-in page loads for this
  container (token, origin and Production schema checked read-only in CloudKit Console), so "Failed to verify
  your identity" is Apple's account check. Morning steps and leads: `apps/ipad/plans/ICLOUD-SYNC-FIX.md`,
  "Sixth round". Shipped: (1) website iCloud is an **opt-in**, `reading.html?icloud=1` (remembered,
  `?icloud=0` hides), so nobody else meets a sign-in that may fail; (2) the **token slots are empty**
  (`WEB_CLOUDKIT.apiToken` in reading.js, `ICLOUD.apiToken` in journal.html): Claude's safety check refused to
  write the CloudKit token into the site, so Houfu fills both with the "Phloem web" value or says so;
  (3) **journal.html syncs to iCloud** (same AES-GCM ciphertext as its GitHub sync, record `journal-v1` of type
  `PhloemLibrary`, no schema change; Phloem and the iPad never list that type), signs in through reading.html,
  and shares Phloem's session; (4) the journal's Google Fonts are self-hosted (`fonts/journal/`);
  (5) Drive gives up after 20 s instead of holding the sync queue in China, then rests ten minutes; (6) `reading-sw.js` and a new
  `journal-sw.js` open the cached page after 4 s of network silence (GitHub Pages is throttled in China).

- **iPad 1.2.4 (45) rebuilt with reader v232 and uploaded (2026-10-20 evening; Houfu: "do what you need to do").**
  The earlier 1.2.4 (45) archive (reader v230, the old Spotlight) was never uploaded: it waited on an Xcode sign-in.
  Re-archived from `main` a33f16f3 (iPad bundle tests 21/21; the bundle has `?v=232`, `SPOT_WASH`,
  `restoreLiveSelection`) and uploaded with the **App Store Connect API key** (no Xcode sign-in needed; key file in
  `~/.appstoreconnect/private_keys`, details in the Truco project's `asc-api-key` memory; add
  `-authenticationKeyPath … -authenticationKeyID 32QNHVX837 -authenticationKeyIssuerID …` to `-exportArchive`). Build 45
  is VALID and in TestFlight with a What to Test list (Spotlight, handwritten notes, Listen, Zen slider, dark ink).
  Version record **1.2.4 created (manual release)**, What's New set (en-CA), build 45 attached. **Submitted
  2026-10-20 ~21:00 EDT, Waiting for Review** (submission f2dce3fc; Houfu: "submit Phloem 1.2.4 for review"). Manual
  release: press Release after approval. App Review notes now say 1.2.4 (build 45) with a 1.2.4 section 2 (edited in
  place in App Store Connect so the reviewer's AI key in the notes was never retyped).

- **Four 12 Oct regressions fixed at last, v232 (web).** PR #75 (`claude/phloem-status-71ylos`, requested by Houfu on
  2026-10-13) fixed them but was closed unmerged the same night while `main` took the v207/v208 numbers, and the bugs
  stayed live. Re-landed its commit `a9991409` on v231 (the code applied cleanly; only version stamps conflicted).
  (1) **Android:** a selection extended with the handles onto more lines saved one highlight covering the whole page
  (the selection guard's page-sized block sat inside the range; geometry is now read with it out of layout).
  (2) **Android:** holding a fresh selection until it was picked up, then letting go anywhere but the Workspace, wiped
  the selection; it now comes back. (3) **Zen:** the docked, upright Highlight strength slider only followed sideways
  movement; it now follows up and down. (4) **Dark Workspace:** white ink lying on a pale sticky note vanished; a thin
  rim in the sheet's colour keeps it readable. All four checks failed on v231 and pass now on Chromium and WebKit
  (`reading-android-touch`, `reading-selection-workspace-drag`, `reading-highlight-crisp-text`,
  `reading-workspace-dark-ink`). Also: `reading.html`'s `?v=` asset stamps had stayed at 230 through v231; all are
  v232 now. **Needs the next iPad build** (1.2.4 (45) bundles v230).

- **Spotlight as a magnifying glass, v231 (web; Houfu: "for spotlight, is it gonna be dizzy for ppl to look at? if so
  change, and idk if we should make it more like the magnifiying glass").** Two things in v230 could make people
  dizzy. (1) **Scrolling:** the enlarged copy is redrawn by script each frame, but iPad Safari (and Chrome) scroll the
  page on another thread, so the copy trailed the page and caught up, and the words in the lens juddered. Now the copy
  **steps aside while the paper scrolls** (`spotScrolling`; the circle shows the real paper 1:1, like while
  annotating) and fades back in 0.12 s once the paper has been still for `SPOT_SETTLE` = 140 ms. (2) **The fog:** the
  outside had a full-pane 3.5px blur plus an 85% paper wash, so a sharp hole slid over unreadable haze. The **blur is
  gone** (also the full-pane GPU layer from v230's review point 2), and the wash is lighter: Dimness 70–100% now
  washes 42–60% (`SPOT_WASH` = .6; 85% → 51%), so the page stays readable around the glass. **Glass look:** an opaque
  5px rim in the guide colour (yellow/green/blue, light and dark) with a thin dark edge, a bright inner edge, a faint
  glare and a soft shadow. The rim sits just outside the lens edge, so it also covers the seam where 1.1x meets 1x.
  Still 1.1x (`SPOT_ZOOM`, Houfu's number). Toast and button titles say "magnifying glass … the rest dims". Test:
  `reading-spotlight-guide` 22/22 Chromium and WebKit (+3: no blur, 51% wash, steps aside mid-scroll and returns).
  Neighbours on Chromium: 14/16 pass; `reading-pdf-ink` fails the same on v230, `reading-book-guide` flaked once and
  passed on rerun. **The iPad 1.2.4 (45) archive bundles v230 (the old lens);** v231 needs a re-bundled build.
  Not checked by people or on a real iPad.

- **iPad 1.2.4 (45), reader v230 (2026-10-20; Houfu: "push to main and to App Store. And check why App Store is
  still not publishing our code").** Why the App Store lagged: the app ships a **copy of the reader bundled at build
  time** (`apps/ipad/scripts/build-web.mjs`), so a push to `main` only updates the website. 1.2.3 (44) went live on
  2026-10-16 22:27 UTC with reader v227; v228 (Listen highlight on PDF pages, pin-only), v229 (handwritten sticky
  notes) and v230 (Spotlight) were web-only until this build. Every reader change needs a new build + App Review.
  This build: PR #78 (the released 1.2.3 branch) merged into `main`, version 1.2.4 / build 45, iPad bundle tests
  21/21, `cap sync` bundles v230, Release archive signed for team DCC763A996. **Checked in the iPad 13" simulator
  (iOS 27 runtime, real WKWebView):** Spotlight from the Zen guide menu enlarges the words under the lens and
  **blurs and dims the outside** (so the v230 worry below about WebKit was Playwright's headless WebKit, which draws
  no `backdrop-filter` at all, mask or not); dragging the lens by its grip moves it and the copy follows,
  highlights included. Upload and App Store Connect state: see Log.

- **Spotlight guide, v230 (merged to `main` 2026-10-20 after review; Houfu: "for the guide make another mode …
  circular spotlight effect on a certain part, mag 1.1x … dim or blur the outside parts").** The guide's shape picker (Settings "Shape", and new Rows | Columns | Spotlight
  buttons in the Zen guide menu) gains **Spotlight**: a round lens follows the pointer (mouse) or is placed by a
  tap / dragged by its grip (touch), showing the paper under it **enlarged 1.1×** (`SPOT_ZOOM`), while the rest of the
  pane is **dimmed** (the existing Dimness slider, 70–100%) and **blurred** (3.5px backdrop blur). The Size slider
  scales the lens (150–260 px at 100%). Works on PDFs (scroll, page, book) and text/Reader view; pins with a click
  like the band; persists (`comfort.guideOrientation='spot'`, `spotX/spotY`). How: the lens holds **inert copies**
  of the page(s) under it (`paintSpotLens`): PDF pixels are copied only for the circle's patch into a small canvas
  (no full-page canvas duplicates, so iPad canvas memory stays flat); highlights, ink, sticky notes and Find marks
  come along as DOM copies, refreshed by a MutationObserver when the page changes; Listen's CSS-highlight sentence
  is redrawn as plain rectangles. Copies drop ids, `data-page`, links and the text layer, so nothing in the app can
  find them. **While the reader selects text or uses the pen/marker/eraser/sticky tools, during a pinch or a page
  turn, the copy hides and the circle shows the real paper unenlarged**, so taps and strokes land where they are
  seen. Grip drags keep the finger where it took hold (it never covers the enlarged words).
  **Review points:** (1) ~~WebKit/iPad does not blur under a CSS mask~~: resolved 2026-10-20. Playwright's headless
  WebKit draws no `backdrop-filter` at all (checked with a plain unmasked blur), so its screenshots show dim-only;
  the iPad app in the simulator blurs and dims as designed. (2) The blur sits on a
  full-pane layer; check scrolling smoothness on an older iPad. (3) Copies render with the reader's own CSS; a
  paper-level style that keys on an id would not reach them (none found). Test:
  `tests/reading-spotlight-guide.test.js` (19 checks: geometry, a red square measured at 1.08× under the centre,
  scroll alignment, pen mode steps aside, Rows restores the band, text papers, persistence), Chromium 19/19 and
  WebKit 19/19.

## Earlier (2026-10-16)

- **Handwritten sticky notes, v229 (web; Houfu: "make the note 'writable' instead of only do text … default to
  write").** A PDF sticky note now has a 4:3 writing face with **Write | Type** under it. A note placed with the
  Pencil or a finger opens in **Write** (the face is focused, so no keyboard pops up); one placed with a mouse or
  trackpad opens in Type; reopening a note picks Write unless it holds only typed words. In Write the Pencil, a
  mouse or a finger draws (PhloemInk smoothing, natural taper, dark ink); once a Pencil has touched a note, fingers
  rest: a palm neither draws nor closes the note (a Pencil tap, ✓ or Escape closes it). A Pencil on a note in Type
  goes back to Write; a key typed in Write goes to Type with that key. **Eraser** takes whole strokes; the note's
  **↶** and the paper's Undo/Redo step through strokes and erases. Handwriting alone keeps a note (only a note with
  no words and no ink is removed on close). Stored as `ink: [{color,width,style,points:[[x,y,p]]}]` on the note
  (fractions of the face; `PhloemStickies.cleanInk` validates it; merges with the note by `updatedAt`). The icon
  shows lines, its label says "Handwritten sticky note"; the Notebook shows the handwriting as a small picture;
  Markdown/NotebookLM exports say "Handwritten note"; Export annotated PDF puts a "(Handwritten note)" comment at the
  spot (the strokes themselves are not drawn into the PDF). The note is 300 px wide (was 264) and now keeps clear of
  the Zen dock. **Older Phloem copies (the iPad app 1.2.3 bundles v227) do not show the ink, and closing a
  handwriting-only note there removes it as empty** (Undo there brings it back), so write handwritten notes in the
  web reader until a build with v229 is out. Not checked with a real Pencil (Scribble, palm behaviour); tested with
  synthetic pen/touch/mouse input in Chromium and WebKit. Test: `tests/reading-sticky-handwriting.test.js` (34).

- **Listen fixes, v228 (web; Houfu's iPad Safari recording of Taiz & Zeiger ch. 4, 2026-10-15 23:06: "why still not
  highlighted where is being read", "why tapping paper would put where it reads, it's supposed to be the sole
  functionality of the pointer", "it cannot still perfectly pick up the right passages").** (1) **Highlight on PDF
  pages:** sentences are located in the page's text-layer text in reading order, but a PDF can list text in another
  order (book p. 48: the figure's labels and caption come last), and once one sentence matched there every later one
  was searched only after it, so nothing else on the page lit up. `voiceSpot` now searches the whole page when the
  next match is not after the last. The marker now covers just the spoken sentence (CSS highlight `voice-pdf`, a
  range from its first to its last word across the line spans; the old whole-line `.voice-span` class is the
  fallback without CSS highlights). `PhloemVoice.locate` joins line-end hyphens ("vol-" + "ume"), prefers the place
  where a sentence's opening words sit together (no more starting at an earlier "a"), and tolerates up to three stray
  words glued to the front. (2) **Only the pin moves the voice:** the v222 "tap a paragraph to read from there" is
  gone on every device; the toast says "drag the pin to read from elsewhere". (3) **Passages:** diagram labels glued
  to the front of a paragraph ("Across root (ΔΨw) When a soil…", one to four words and a short symbol in parentheses
  before a capital) are dropped, so a caption behind them ("Leaf air spaces (Δcwv) FIGURE 4.1 …") is recognised and
  skipped. Still imperfect on this book: a section heading merged with its first paragraph is read as one sentence,
  the left column under the figure is read after the right one, and symbol-font letters read as letters ("Ys" for
  Ψs). Tests: new `reading-voice-pdf-focus-browser` (two columns, right one first in the PDF; fails on v227),
  `reading-voice` +2, `reading-voice-browser` (a tap leaves the voice), `reading-voice-focus-browser` (speed step now
  set on the doubling slider; it had failed since v227). **The iPad app 1.2.3 (44) in review bundles v227**, so it
  still has tap-to-read and the figure-page gap until the next build.
  Suite on v228: Chromium 136/140, WebKit 135/140; every failure also fails on clean v227 (`reading-pdf-ink`,
  `reading-split-undo-browser`, `reading-workspace-paper-color`, `reading-workspace-paper-edge`; WebKit
  `reading-zen-compact-browser`, line 273: the annotation passage reads ''). Two tests stale since v225/v227 now
  match the dock: `reading-zen-default-browser` (Listen on the dock) and `reading-zen-find-clearance` (round layout
  button).
- **iPad 1.2.3 (44) in App Review, reader v227 (2026-10-15 night; Houfu, before going to sleep: "you can ship it
  once everything works ok? and put into app store as well").** 1.2.3 is the build that lets Listen use voices
  downloaded in Settings: the `PhloemSpeech` plugin (v225) plus a fix so names are not doubled ("Jamie (Premium)
  (Premium)": Apple's names already carry the quality). **Submitted 22:45 EDT, Waiting for Review, manual release:
  press Release after approval, then merge PR #78** (branch `ipad-release-1.2.3-44`, built on the merged 1.2.2
  branch). Builds 43 (v225) and 44 (v227) are in TestFlight for friends2 and Internal Testers; 44's What to Test walks
  through downloading Jamie (Premium) and Listen. **Verified:** iPad 13" simulator (iOS 26.5): the voice menu lists
  iPadOS voices through the plugin (Daniel), speech plays (AudioQueue running, utterances end at speaking pace),
  sentences advance, PDF pages turn, pause/next/back work, touch drags of the pin (also with a 2 s hold) read from the
  dropped line; Mac: `AVSpeechSynthesizer` lists Jamie (Premium) and synthesizes it by identifier, the plugin's API.
  **Not verified:** a Premium voice inside the app on a real iPad (the simulator has no Voices download; Capacitor's
  xcframeworks have no Mac Catalyst slice; running the iPad app on this Mac needs the Mac registered as a development
  device, not done). **v227** (Houfu, watching the simulator): the Listen bar's "Read from…" menu is a **play pin**
  (an arrow pointed at the speed slider and a twig looked off; Houfu picked the pin from four mock-ups). Drag it onto
  the paper: its point marks the line (lifted 44px above a finger; the nearest text on that line from the margin), the
  paper scrolls near its edges, and letting go reads from there; a tap lists sections. iOS can skip `pointerup` for a
  finger held still, so `touchend`/`touchcancel` end the drag too. **Speed** runs in doublings, 0.5×–2×, with 1× in
  the middle (notch, snaps near 1×; "put 1x as the middle, make more slower ones"), and the slider took the menu's
  space (~40 → ~200 px). The Zen **page-layout** control is a round dock button with icon + caption ("the scroll
  button is too special"). Android Chrome gets the pin and slider too (web changes); a finger drag is tested on
  Chromium through CDP touch input (no Android emulator on this Mac). Failing on main before v227 and unchanged:
  `reading-pdf-ink`, `reading-split-undo-browser`, `reading-workspace-paper-color`, `reading-workspace-paper-edge`;
  `reading-book-guide` (Chromium) and `reading-zen-compact-browser` (WebKit) flake.
- **Listen uses on-device voices only, v226 (Houfu: Listen must stay no network, no AI; their supervisor forbids AI
  for the proposal and manuscript).** `PhloemVoice.rankVoices` drops every voice with `localService === false`, and
  `naturalVoice` no longer counts a name with "Google" or "Online" as natural. Gone: desktop Chrome's "Google US
  English" / "Google UK English Female/Male" (text goes to Google) and Edge's "Microsoft … Online (Natural)" (cloud
  AI voices). Kept: Apple's voices incl. Premium/Enhanced, Windows voices on the PC (David, Zira, Mark, and a Natural
  voice if it reports `localService: true`), Android's Google engine voices (local), the iPad app's PhloemSpeech voices.
  No "online" group; with no on-device English voice the menu says "System voice". A saved network voice falls back
  to the best on-device one. The Windows guide now points to Settings > Time & language > Speech > Manage voices and
  Narrator's natural voices, not Edge. Edge case left: a browser with no on-device voice at all (Linux Chrome without
  speech-dispatcher) speaks "System voice" with whatever the browser picks. Tests: `reading-voice` 17/17 (Chrome, Edge,
  Android lists), Edge page in `reading-voice-quality-browser`.
- **Listen, v225 (Houfu, on the iPad: the voice menu "can't be clicked"; "the web ver only have those even after i
  downloaded voice, and app ver only have a greyed out system voice dropdown"; "the passage being read should be
  automatically focused"; "listen should be one of the button"; "the speed change can be made into a slide bar").**
  Cause: WebKit's Web Speech only offers the voices that ship with iPadOS (Samantha, Daniel…), never a Premium/Enhanced
  voice downloaded in Settings ([Apple forum](https://developer.apple.com/forums/thread/723503),
  [WebKit 250665](https://bugs.webkit.org/show_bug.cgi?id=250665)); in the app's WKWebView it lists none, so the menu
  was disabled. Fixes: (1) **iPad app:** new native `PhloemSpeech` plugin (`apps/ipad/ios/App/App/PhloemSpeechPlugin.swift`,
  AVSpeechSynthesizer, on-device, `.playback`/`.spokenAudio` session) lists every installed voice with "(Premium)" /
  "(Enhanced)" in the name and speaks with WebKit's rate mapping; `PhloemVoice.nativeEngine` gives it speechSynthesis's
  shape so the same player drives it. **Needs the next app build (1.2.3)**. (2) **Web:** the menu is never greyed out
  (empty list = "System voice", asked again for ~5 s); Safari on iPad says "Safari offers only the basic voices. How to
  use Jamie →" and the guide points to the app; the Mac guide notes Safari may not list downloaded voices. (3) **Focus:**
  Reader view marks the spoken sentence (CSS Custom Highlight `voice-sentence`, located in the page text with its
  citations by `PhloemVoice.locate`), dims the other paragraphs (`body.voice-focus`) and scrolls so the sentence sits a
  third of the way down; PDF view puts a highlighter on the sentence's text-layer spans (`.voice-span`) and follows
  pages. Scrolling by hand (wheel, finger, keys) pauses the following for 6 s. **With the reading guide on**, the guide
  band follows the voice instead of the pointer while Listen plays (no dimming); paused, the pointer has it again.
  (4) **Listen is a dock button** (headphones, captioned, lit while the bar is open); phones keep their bar's Listen.
  (5) **Speed is a slider**, 0.6–2×, applied when the thumb rests. Test: `tests/reading-voice-focus-browser.test.js`
  (Chromium and WebKit), `reading-voice` 13/13.
- **Phone layout (v224, Houfu: "prioritize the listening and define search, it will be hard to take notes on
  phone"; "tidy and non-burdensome"):** `body.phone-ui` = a window ≤600px wide, or a short (≤500px) touch window ≤1000px
  wide (a phone on its side), and **never an iPad** (`isIpad()`), so the iPad web reader and the iPad app keep the side
  rail. The reader's controls become one bar: **Library · Look up · Listen · Find · More** (bottom in portrait, a right
  rail on its side). Pens, marker, Undo and Workspace leave the bar; More gains Reading guide, Page layout (PDFs),
  Workspace and Undo. **Look up** opens a card with a search field; while it is open, tapping any word in the paper
  looks that word up (caret under the tap → word). The selection card shows **Define · Highlight · Copy · More**; More
  reveals Add note, colours, What does this mean?, Save to Clips, Park question. Denser text on phones (paper fills the
  width, leading ×0.9, smaller paragraph and heading gaps, no invisible "Add margin note" line); on its side the text is
  a centred column of at most 640px. Test: `tests/reading-phone-browser.test.js`; six rail tests now skip their rail
  checks at phone sizes (their iPad and desktop sizes are unchanged). Next ideas: an iPhone app (universal build) for
  Listen with the screen locked; a "cards" reading mode (one paragraph per screen) Houfu floated.
- **Reading lists (v216, Houfu asked for them for the next build):** a **Reading list** page (nav) and a **List** tab
  in the reader's notebook. Houfu's rules: it is a *reading* list, never a to-do list (no tasks, no "Email Nasser");
  reorder by **drag** (handle; arrow keys on the handle), no up/down buttons; tapping an item **opens the paper in
  Phloem** (library copy, else a free copy: arXiv PDF or Europe PMC open-access full text as a text paper, else a
  "Choose the PDF" / publisher-page fallback); a clear **＋ Add a paper** row (search Crossref, library, or as written).
  Import BibTeX/RIS/Markdown/plain lists; export Markdown/BibTeX; "＋ Reading list" on library cards; X from a paper
  opened from the list returns to the list. Lists live in the library file (`readingLists`), merge record by record,
  and sync over iCloud, Drive and GitHub. Files: `reading-lists.js` (data), `reading-lists-view.js` (UI). Next:
  iPad **1.2.2 (41)** once Houfu is happy with the design (the bundler allowlist already has both files).
- **Citation hold (v218, Jieun's Android report):** her paper is arXiv 2405.07097 (IEEE MLSP 2024), whose 91
  citations *are* links. In emulated Android Chrome a real long-press opened the card in scroll, page and book layouts,
  but the card showed the end of the previous reference (LaTeX's XYZ destination sits above the entry; v218 reads from
  the destination down). If the system selects a link's words instead (links set aside while the marker is on with a
  fine pointer, or any Android variant), the selection now opens that link's card. Not yet confirmed on her tablet.
- **Unlinked citations (v216, Jieun's Android report):** a finger/pen long-press that selects "[5]" or an author-year
  citation in a PDF without link annotations now shows the reference card from the paper's reference list instead of
  the highlight prompt. Mouse selections and marker mode still highlight. Test: `tests/reading-unlinked-citations.test.js`.
- **Listen (v221, Houfu asked for a Jamie voice-over):** ••• → **Listen** reads the paper aloud with a voice already
  on the device (Web Speech; Jamie (Premium) is chosen first when installed, then Premium/Enhanced voices; Android uses
  Google voices; nothing leaves the device). `reading-voice.js` prepares the text from the reader's labelled paragraphs:
  skips equations (layout `eq`, symbol-heavy lines, Wiley/Elsevier ¼ð þ glyphs), captions, tables and header rows,
  figure labels, citations ([12], (Smith et al., 2020), Fig. pointers), front matter (authors, affiliations, journal and
  copyright lines, arXiv stamps, e-mail/funding footnotes), back matter (acknowledgements…), and stops at References
  (resumes at a real Appendix, not "Appendix S7."). Player bar: back / play-pause / next sentence, speed 0.8–1.5×, voice
  picker (remembered), current sentence shown; PDFs turn pages, text papers mark the paragraph. Checked against arXiv
  2405.07097, Colombie 2015 and Osorio 2014 transcripts. Not yet heard on Houfu's iPad: whether WKWebView/Safari lists
  Jamie (Premium) after it is downloaded in Settings → Accessibility → Read & Speak → Voices → English, and whether speech continues
  with the screen locked (iOS pauses web speech in the background).
- **Voice guide (v222, Houfu: "people won't know where to download the voice"):** apps cannot download system voices
  (and private Settings deep links get apps rejected), so Listen detects a device with only basic voices (no
  Premium/Enhanced/Natural/Google voice) and shows "Get a more natural voice →" with steps for iPad/iPhone, Mac,
  Android (incl. Samsung's General management path) and Windows (Edge's natural voices). Android names no voice
  quality, so there the link is always shown ("Voice sounds robotic?"). Coming back to Phloem (visibilitychange /
  voiceschanged) with a new natural voice switches Listen to it and says "Jamie (Premium) is ready for Listen", unless
  the reader picked a natural voice themselves. Not in iPad 1.2.2 (41); next build.
- **What does this mean? + Copy (v221):** two new selection-card buttons. "What does this mean?" explains the selected
  passage in plain words from the surrounding excerpt, on the Define card, labelled "AI explanation · verify"; Define
  on a sentence goes there automatically when AI is set up. Hidden in the iPad app where cloud AI is off (CHN).
- **Install app (v221):** on an iPad the dialog leads with "Phloem for iPad" on the App Store (iTunes lookup shows the
  store version and date); iPhone gets the Home Screen steps (the app is iPad-only); other browsers the web install plus
  a "Have an iPad?" link. Every case says whether the web version is the newest (compares `/reading-sw.js`) and offers
  "Reload to update". The App Store iPad app still has no "update available" notice: it needs its own version in the
  bundle (do this with 1.2.2).
- **Define (v220, Houfu: "angiosperm" gave something strange from Wikipedia):** a one-word selection is a dictionary
  question: Wiktionary first (part of speech + sense, "plural of" followed once), then the Wikipedia article the word
  names (redirects followed, disambiguation skipped), then the search, ranked by Wikipedia's own order for one word.
  Abbreviations/symbols skip the dictionary. Saved answers are still kept (v213); the card has **"Not this? Look it up
  again"**, which replaces a saved answer (offline, the saved one stays). Wikipedia/Wiktionary are blocked in mainland
  China, so Define there needs AI or a VPN.
- **Web:** houfu72.com/reading.html serves **v222**: Listen's voice guide (below); v221 (Listen, Explain/Copy, Install, above); v220 (Define); v219: the list's "Look for" is now **My question**, blank until Houfu
  writes it (imports leave a list's own notes out unless a checkbox is ticked), the takeaway asks "from memory: what
  did they find, and what surprised you?", and **Peek** shows the abstract (Europe PMC, else Crossref; plain text)
  before opening. Houfu's reasoning: read first and decide yourself; his professor ruled out AI drafting, so Phloem
  never writes questions, takeaways or proposal sentences. v218: citation hold (above); v217 (v216 above; v217: two copies of one paper no longer block the
  automatic link, the most recently read copy wins); v213: saved Define answers are kept instead of refetched (from PR #72);
  v212: Escape after a tap in the Workspace no longer closes the paper (iPad keyboards); v211: DeepSeek removed, AI data note, accessibility fixes, the Workspace rail tucked under
  sheets; v210: no re-merge of the sync's own upload after a stroke. The iPad app (1.2.1, in review) bundles v211.
- **Promo kit (drafts only):** `output/phloem-school-promo-2026-10/` (local): SCHOOL-FIT, pitches, channel texts,
  social posts, flyer (HTML and PDF). Gmail drafts in houfuchen0702@gmail.com: ChemE comms, Daily Bulletin, Media
  Relations (send later). Nothing has been sent.
- **Sites and CV (2026-10-13):** houfu72.com and lifegameproject.com list Game Life first, then Qi, Plank Constant,
  Manilha (coming soon); the Phloem name story is on both. The CV has one "Shipped Software" line. Afternoon: the
  homepage hero has a "See my apps" button (app icons fan out, ring in their colours) to lifegameproject.com; the app
  tiles glow in their icons' colours; the Phloem card keeps the reading-guide loop (Houfu's call) and no longer
  mentions DeepSeek. lifegameproject.com's Phloem card plays the two new iPad recordings; Glyph Run's featured clip
  and the Grow a Tomato / Tomatoswipe / Sudoku thumbnails were re-shot from the live games.
- **App Store:** Phloem **iOS 1.2.2 (42) is live** (Ready for Distribution by the evening of 2026-10-15; PR #77 merged
  that night, so `apps/ipad` on main is 1.2.2 (42)). **1.2.3 (44) Waiting for Review**, manual release (see Now).
  Earlier: 1.2.1 (40) live 2026-10-13 14:19 EDT (PR #76). Build 42 carries reader v223 (41 had v221; both are in TestFlight for friends2 and
  Internal Testers) plus an App Store update notice (bundle-manifest.json carries the app version; Desk settings shows
  "Version 1.2.2 (42) · the newest version"; a newer store version gets a dismissible Update banner). What's New and
  review notes were rewritten for 1.2.2 in App Store Connect (notes 3,934 of 4,000 characters; the reviewer key line was
  left as it was). Houfu tested build 40 on his iPad ("works well"), and the
  freeze is gone. New listing media cut from his iPad recordings: two **silent** captioned previews (landscape
  Ask AI / Workspace / export; portrait leaf→fruit, paper→brain) and screenshots 4–5 (Ask about any passage,
  Export one PDF). Files are in `output/phloem-app-preview-1.2.1/`. The review notes carry Houfu's Anthropic test key:
  **review is done, so rotate it now**. The macOS 1.0 draft is untouched. **EU: non-trader declared 2026-10-13**, so
  every app is in the EU storefronts. Featuring nominations went in for all five apps (Phloem: 1.2.1 App Enhancements).
- **Narrated promo films** (Jamie Premium voice, "not an app feature" credit): `output/phloem-demo-2026-10-13/`
  (61 s at 1920×1080 and 1080×1920, 33 s social cut). Never use them as App Store previews.
- **Other apps (2026-10-13):** Game Life iOS 1.0 live (since 10-12; hard to find yet: see
  `~/Developer/GameLife/store/DISCOVERY.md`, rating prompt committed for 1.0.1); Qi: Go & Gomoku iOS 1.0 live;
  **Manilha 1.0 (6) resubmitted, Waiting for Review** (2.3.6 fix: "guess", 4+, no "Apuestas"/叫牌; lifegameproject.com
  now says "guess" too). **Plank Pilot is renamed Plank Constant** (Planck's constant pun; bundle ID unchanged).
  Build 26 (new pillow-vs-frying-pan icon, new name, duel copy for the kits) is attached to 1.0 with 5 iPhone + 5 iPad
  screenshots, uploaded through Claude in Chrome. **Submitted by Houfu 10-13, Waiting for Review.** Game Life **1.0.1**
  (build 10: rating prompt; new subtitle "Conway's Life, puzzles & music", sharper keywords, 元胞自动机, a new
  Spanish (Mexico) listing for US search) was **submitted 10-13 11:01, Waiting for Review**, automatic release.
- **Local checkout warning:** `~/Desktop/houfu0702.github.io` `main` has diverged from
  `origin/main` (rewritten history) and holds Houfu's uncommitted work. Work in a worktree
  from `origin/main`; do not reset or stash his checkout.

## Scheduled

Nothing scheduled. **`phloem-appstore-update-school-promo-demo`** ran on 2026-10-13 (00:55–03:00) and
finished every part. iOS 1.2.1 submission was deliberately left for Houfu (see Now and Open questions).
Its prompt and attachments stay in `~/.claude/scheduled-tasks/phloem-appstore-update-school-promo-demo/`.
Outputs (local, untracked, in the main checkout's `output/`):
- `phloem-school-promo-2026-10/`: SCHOOL-FIT, pitches, channels, social, flyer
- `phloem-ios-1.2.1-verification/`
- `phloem-demo-2026-10-13/`: 43 s demo at 1920×1080 and 1080×1920, posters, description
- `site-update-2026-10-13/`: before/after screenshots

## How to work on it

- **Where things live:** the reader is `reading.html`, `reading.js` (app, storage, sync,
  adapters), `reading-ink.js` (PDF ink and the `PhloemInk.pathData` smoothing),
  `reading-workspace*.js/.css` (Workspace state, viewport, view), `reading-stickies.js`,
  `reading-sw.js` (offline shell). iPad app: `apps/ipad` (Capacitor). Its bundler
  `apps/ipad/scripts/build-web.mjs` has an **explicit file allowlist (`readerFiles`)**, so
  any new reader file must be added there, along with `apps/ipad/tests/bundle.test.mjs`.
- **Ship the web reader:** bump `phloem-shell-vNNN` in `reading-sw.js` and every `?v=NNN` in
  `reading.html` together, push to `main` (GitHub Pages deploys in about 1 minute), and check
  with `curl -s https://houfu72.com/reading-sw.js | grep phloem-shell`. Fetch and rebase
  first, because other sessions push to `main` too.
- **Tests:** `node tests/<name>.test.js`, one file at a time (Playwright from the main
  checkout's `node_modules`; symlink it into a worktree). Most relevant to Phloem:
  `tests/*workspace*`, `tests/*ink*`, `tests/*ai*`, `tests/reading-app-update.test.js`; set
  `PHLOEM_BROWSER=webkit` for iPad's engine. Some files extract functions from `reading.js`
  by name, so state a function needs must live inside it. iPad: `cd apps/ipad && npm ci &&
  npm test && npm run ios:sync`; the user skill `ship-ios-app` covers archive, upload and
  App Store Connect (sign-in happens in the built-in browser pane).
- **Performance lessons (2026-10-12):** the Workspace adapter's `context()` used to re-validate
  the whole saved Workspace (`readingWorkspaceUnavailable` → `PhloemWorkspaceState.normalize`)
  on every call; it is now cached per saved object. Keep per-pen-sample code free of
  `context()` and whole-library work. Measure with a seeded large library (thousands of
  strokes) and count calls, not just wall time on a fast Mac.
- **App Store IDs:** Phloem `id6813510395`, Game Life `id6821541367`, Qi `id6821608519`.
- **Other places to update:** lifegameproject.com is `~/Desktop/untitled folder 3/lifegame`.
  The CV source is `~/Desktop/Career/Houfu_Chen_CV_2026/Source/Houfu_Chen_Resume_2026.md`
  (rebuild with `build_resume_ooxml.py`, copy the PDF to `resumes/` here). Homepage rules:
  bilingual `data-en`/`data-zh` on every visible string, each project appears once, no
  build step.
- **Testers:** Jieun (Android tablet, Chrome, web reader) and Houfu's iPad (App Store app or
  Home Screen web app). Jieun is credited on lifegameproject.com ("Made with friends",
  `ffd3580`); credit her too wherever Phloem lists testers or thanks people. Their videos and screenshots are in the scheduled task's folder.

## Decisions to keep

- **Name story (Houfu's words):** in his project, phloem carries sugar from carbon sources
  (leaves, roots) to sinks (fruits). "Phloem" also reads as "flow them". A paper reader
  carries knowledge from paper to brain, the way phloem carries sugar from leaf to fruit,
  and it should help readers into a flow state. Keep his original reason too: his professor
  told him to stop letting AI summarize papers and actually read them.
- **DeepSeek leaves Phloem only** (not the journal, tomato facts, or workers).
  Source: [Waterloo IST AI tools](https://uwaterloo.ca/information-systems-technology/about/policies-standards-and-guidelines/artificial-intelligence-ai/responsible-use-ai-tools-university-data/ai-tools),
  [DeepSeek advisory](https://uwaterloo.ca/information-systems-technology/news/deepseek-app-security-and-privacy-weaknesses).
- **Releases:** App Store updates are submitted with manual release. Promo messages are
  drafts that Houfu sends himself.
- **Demo document:** Knoblauch et al., eLife 2016;5:e15341, CC BY. Never use the
  "Feedback Systems" book in demos (copyrighted; it's a local test fixture only).
- **Cost:** free tools only; flag any cost first.

## Open questions for Houfu

- **Should the rail wake on every mouse move again? (v265, 2026-12-10)** With the guide on, a mouse carrying it
  across the paper, or a scroll of the paper, no longer wakes the Zen rail; the pointer near the rail, a click, a tap
  or a key does, and a guide that is on keeps its Guide button at .46 meanwhile. If the rail feels hidden,
  `zenReadingMotion` in `reading.js` is the one place to change.

- **Fixed in v256 (2026-11-25), live on houfu72.com since 2026-11-26; see Earlier (2026-11-25).** Was:
  **Reader view restores its place only after the PDF has loaded**, so leaving a paper in that window saves page 1
  and fraction 0, and on a Drive or iCloud download the reader sits at the top meanwhile. Each app start also overwrites
  a PDF's stored reader data with only `termLookups` (`putDerived` in the startup `Promise.all`), so Reader view
  rebuilds and loses its place on alternate reloads and cold starts. Both are old and are next in line, as one change.

- **iOS 15.0 to 15.3 has no dialog element**, so Contents, like every dialog in Phloem, can't open there, though the
  app's deployment target is iOS 15. Raising the target to 15.4 is a one-line change and drops those devices.

- **For my research (v248) shows on every selection card**, and opens profile setup until a profile is saved, so it
  can be found. If it should stay out of sight until there is a profile, it is a one-line change.

- **Two papers side by side in one window: recommended not to build now.** The reader holds one paper at a time
  (page, zoom, highlights, Listen are all single), so either it is reworked to hold two (a deep change touching
  everything, iPad included) or a second reader runs in a frame beside the first. The frame keeps each paper's own page,
  zoom, highlights and Listen, but takes the Workspace's place on the side (Workspace and layout code change), needs
  the iPad app's native bridge passed into the frame, and, to save highlights there, the per-item merge on every save
  that was set aside above (otherwise the paper beside is read-only). Mock-ups of the two layouts (A: side holds
  Workspace or a paper; B: both) were shown on 2026-10-22. Today on a laptop: two browser windows side by side work,
  one of them read-only. If wanted later, the low-risk start is a read-only paper beside, laptops only.

- **Web iCloud (China):** (1) fill the two empty CloudKit token slots with the "Phloem web" token, or tell
  Claude "put the CloudKit web token in"; (2) on the Mac, open `houfu72.com/reading.html?icloud=1` › Settings ›
  Sync with iCloud › Turn on, and sign in on Apple's page. If Apple again says "Failed to verify your
  identity", try a phone hotspot, then check the Apple ID's country/region (Settings › your name › Media &
  Purchases › View Account). Steps in `apps/ipad/plans/ICLOUD-SYNC-FIX.md`, "Sixth round".

- **Phloem 1.2.11 (61) is Waiting for Review (manual release); 1.2.10 is live.** After approval, press Release in App
  Store Connect, or tell Claude to release it. Its App Review notes still read 1.2.5 (build 49) and "What's new in 1.2.5": give them
  current wording before the next version (Houfu edits them, since they carry the reviewer Anthropic key, which is
  overdue for rotation; see below). Rotate it once 1.2.11's review is over, or the reviewer's copy stops working mid-review.
- Keep Listen going with the screen locked? Needs the `audio` background mode in Info.plist (iPhone and iPad alike).
- **Mac:** the iPad app is already offered on Apple silicon Macs. Optional: install it on this Mac with
  TestFlight (build 49; replaces the old "register this Mac" question: not needed), then App Store Connect › Pricing and
  Availability › Verify Compatibility to drop "Not verified for macOS". In the Mac app the Workspace has no Move tool
  (v238 keeps it to browsers), so a mouse drag there draws; the PDF paper's mouse drag (v236/v237) works. Keep or
  delete the empty macOS 1.0 draft (harmless either way; Claude left it).

- **Old open PRs:** #29 (iPad prototype) and #28 (Book guide fix) are already on main in other forms, and #30
  (calm homepage) was superseded by the current homepage. Close them? #72's Define fix is now on main (v213); its other
  half, the Zen layout control as a quiet rail circle with a first-visit hint (v201), never landed and would need
  rebasing onto v213.

- The **shared review pass** (`cloud-review-pass/` worker) still calls DeepSeek on the server. Ordinary
  readers can't pick it. Switch the worker's model, or retire the pass?

- Rotate the Anthropic key used in the 1.2.1 review notes: 1.2.1 is live, so it can go now.
- Was the iPad freeze in the App Store app or the Home Screen web app? Is iCloud or Drive
  sync on there? (v210 removes the main suspect, the sync after each save; please retry
  with the big book.)
- Manilha was rejected: read App Review's message and decide on a fix.

## Log

- **2026-12-10 v265:** Guide is a captioned page-and-band icon (the rail, its controls, a phone's More, Discuss);
  Guide controls fade away once the reader goes back to the paper, and with the guide on the rail rests while the
  mouse carries it (see Now).
- **2026-12-01/02 v259–v264:** live on the web without entries here (see Now); in no app build yet.
- **2026-11-26 1.2.11 (61) submitted:** Waiting for Review with reader v258, manual release (Houfu: "Works, submit it").
- **2026-11-26 1.2.11 (61):** v258 on TestFlight, not submitted.
- **2026-11-26 v258 Find keys:** Cmd/Ctrl+F opens Phloem's Find (a second press in its field is the browser's), and
  Cmd/Ctrl+G and Shift+Cmd/Ctrl+G step through it, from the Workspace beside the paper too; Ctrl+F on a Mac is not
  taken. Escape in the Workspace closes Find (see Now).
- **2026-11-26 v258:** Workspace › More › Export PDF, Codex's v255 (local app builds 59 and 60), live on the website
  with this push; unchanged but for the version numbers and a fix to the browser print window, which printed only the
  board's first page. iPad 1.2.11 (61) bundles v258 (see Now).
- **2026-11-26 v256 and v257 live:** pushed to `main` together, replayed unchanged onto the day's fun-fact commit
  (reviewed heads `156aa71` and `05e3cb9`). App builds still have v254.
- **2026-11-26 v257:** Find scrolls only the reader pane, so its
  highlights stay on the words lower on a page; the Find bar has a ✕, and Escape closes it wherever focus is (see Now).
- **2026-11-26 tests (branch `claude/phloem-reader-place`):** `reading-reader-place-reload` compares two landings
  allowing only for the figures whose pictures differed between them (it was as loose as its 60% check), checks the
  page hold on a page it builds, and checks that the place waits for the figures' pictures; the known limit now says
  what was measured (see Now). Later the same day: each start must also be put at the saved fraction of the text as it
  is at that moment, within 4 px, so a start that is the same distance off the saved place every time fails too (it
  passed before). Then: once the reader has stopped and the text no longer grows, the saved place must be where the
  pane is, within 4 px, so an offset in the save fails as well (100 or 200 px passed before in WebKit); together
  the two catch a start of the checked papers that is the same distance from where the reader stopped every time.
- **2026-11-25 tests (branch `claude/phloem-reader-place`):** four stale suites repaired (Zen dock lists, the selected
  library card); `reading-workspace-paper-edge` left failing, a real short-window layout bug (see Now).
- **2026-11-25 v256, review fix (same branch):** with figures near the place the saved place slipped back on every
  start; a restored place now keeps its fraction until the reader moves, and figures loading no longer pass for the
  reader moving. The landing is still exact only without figures (see Now).
- **2026-11-25 v256:** Reader view keeps its place over reloads,
  cold starts and slow PDF loads; a start no longer wipes the stored Reader text (see Now).
- **2026-11-17 1.2.11 (58):** v254 on TestFlight, not submitted.
- **2026-11-17 v254:** Workspace › More › Export Markdown (quotes with paper and page, notes, board order; handwriting left out).
- **2026-11-06 1.2.10 (57):** replaces 56 in review, on the same version record, with reader v253; manual release. Real
  touches on an iPhone and an iPad simulator, before and after.
- **2026-11-06 v253:** a double tap no longer zooms the library, the Lists label scrolls with the pills, and the app's
  page can no longer zoom at all (see Now). Checked with real touches in the real web view, before and after. What turns
  double-tap zoom on on Houfu's phone was not found.
- **2026-11-05 1.2.10 (56):** submitted for review with reader v252, manual release. Contents checked in the app's real
  web view on an iPad and an iPhone simulator; that check confirmed the older "relaunch loses Reader view's place" bug.
- **2026-11-05 v252:** Contents stays in Reader view, and an entry moves to its heading there (see Now). Independent
  reviews on real PDFs and in both engines; 802 of 864 real entries land on their heading, none worse than the first
  version.

- **2026-11-04 v251:** shelf rules fixed after the check of Houfu's library (forms, transcripts, publication numbers,
  proposal chapters and book excerpts, placeholder keeps, topics already on lists), and the tidy preview reads the
  first pages of PDFs with no cached text (see Now). Related suites, 17 in Chromium and 17 in WebKit (shelves, lists,
  wall, List view, long press, iPad width, search, Continue reading, docx review, derived persistence, persistence,
  full storage, two tabs, sync, paper details, cloud auto-sync) plus `reading-shelves-state` 16, `reading-lists-state`
  19 and `apps/ipad` 22, all pass; `reading-shelves-browser` 55/55 in both engines.

- **2026-11-03 v250:** shelves by kind of document on every import, Group by shelf / reading list / all together,
  Tidy library with preview, backup and undo, the wall's shelf pills and the reading-list table (see Now). Related
  suites, 44 in Chromium and 20 in WebKit (library, lists, import, persistence and full storage, sync, two tabs, docx
  review, iPad bundle), all pass; `reading-shelves-browser` 49/49 in both engines.

- **2026-11-03 v249:** selection tiles act on the first tap while a definition or answer is open (see Now).

- **2026-11-03 v248:** For my research: a research profile (Settings; write it, draft it from a library paper, or paste
  it from your own AI; synced) and a seventh selection action that reads a passage against it, or says there is no
  clear link (see Now).

- **2026-11-02 v245:** daily reading on a phone and an iPad (see Now): the small-print Reader view offer on a phone,
  each paper reopening in its last view, one place across Reader view and the PDF (library progress included), the
  figure viewer, and split accents joined in Reader view. Same day: 1.2.7 (53) with v245 uploaded, VALID, in TestFlight (internal
  groups). Same day: 1.2.6 released on Houfu's "review passed, push new", and 1.2.7 (53) submitted (manual release).

- **2026-11-01 v244:** a phone gets More → Text size (type size for text and Reader view; page zoom or Reader view
  for a PDF), the reading spot stays put when the size changes, and a pinch on text resizes it (see Now). Same
  night: 1.2.6 (52) with v244 uploaded, VALID, attached to iOS 1.2.6 in place of 51, and submitted for review on
  Houfu's "ok submit." (23:57 EST, submission f1e2cc5c, manual release).

- **2026-11-01 v243:** Contents is a dock button (first under More on a phone, T on a keyboard) when the paper has
  contents; More's "This paper" is now "Pages & zoom"; the dock folds into columns below 544 px (see Now). Same day:
  1.2.6 (51) with v243 uploaded, VALID, attached to a new iOS 1.2.6 record (manual release); not submitted.

- **2026-10-23 v242 + 1.2.6 (50):** a scroll of the Workspace paper no longer ends a pen or eraser stroke; build 50
  bundles it, in TestFlight (internal groups), not submitted (see Now).

- **2026-10-22 v241:** one tab saves; other tabs show a bar and save nothing (see Now). Side-by-side papers: plan only.

- **2026-10-22 1.2.5 (49):** submitted for review on Houfu's word, manual release (see Now).

- **2026-10-22 1.2.5 (49):** v240 bundled after Houfu's "ok"; archived and uploaded with the API key, VALID, attached
  to iOS 1.2.5 (manual release). Not submitted: that needs "submit Phloem 1.2.5". Tests as for 48, plus the iPad and
  iPhone simulators on v240.

- **2026-10-21 v240:** Listen resumes at the start of the sentence, or the one just heard (see Now).

- **2026-10-21 1.2.5 (47, 48) and the 1.2.5 version record:** see Now. Uploaded with the API key; screenshots
  through the API (`appScreenshotSets` / `appScreenshots`, chunked upload, MD5 commit). Not submitted.

- **2026-10-21 v239:** Listen closes from the dock and resumes at its sentence; lamp switch only in the reader
  (see Now). Voice, phone, iPad dock, Zen iPad and Night light suites pass in Chromium and WebKit.

- **2026-10-21 v238:** Workspace Move tool on laptops only (see Now) and the PDF glide's 100 ms release window. v237's
  87-suite run finished at 166/174: the only new failure was `reading-zoomed-paper-grab`'s flick under parallel load,
  fixed by the window (passes four runs at once in both engines). Workspace suites 82/90, all others as on main.

- **2026-10-21 v237:** natural dragging at any zoom (grab blank paper whenever it runs off the pane, 1:1, glide after
  a flick; see Now). `reading-zoomed-paper-grab` 37 (5 fail on v236), passing twice in a row in Chromium and WebKit.
  Pushed on Houfu's word ("puhs pls") while the 87-suite regression run was still going; its result is logged next.

- **2026-10-21 v236:** zoomed paper moves on a laptop (grab blank paper, edge-aware ← →, thin scrollbars in Zen) and
  Night light on the Zen dock and the top bar (see Now). New test `reading-zoomed-paper-grab` (29; 16 fail on v235);
  `reading-night-light` 31; the dock lists in `reading-ipad-touch-dock`, `reading-zen-default-browser` and
  `reading-zen-compact-browser` now include `zenNightDock`. Regression: 87 suites x 2 engines, 162/174 in parallel; after
  those three list updates the rest fail as on main (`reading-pdf-ink` Zen-dock checks, still 69 passing;
  `reading-workspace-paper-color`/`-paper-edge` harness exits; `reading-zen-compact-browser` in WebKit, same assertion).

- **2026-10-21 1.2.5 (46), universal:** iPhone joins the iPad app (see Now). Uploaded to TestFlight with the API key,
  not submitted; 1.2.4 (45) untouched in review. Tests: `apps/ipad` 22/22; `reading-zen-ipad`,
  `reading-workspace-bottom-dock`, `reading-phone-browser` all pass in Chromium and WebKit before and after.

- **2026-10-21 v235:** iPad whole-page highlight fixed (see Now): `touchSelectionSnapGuard` keeps the last good
  selection through WebKit's handle snaps, clears selections that start snapped, and the Pencil highlighter starts
  within 20 px of the words. Found in the iOS Simulator (iPad Pro 13-inch, Safari) with a local debug beacon (not
  committed). New test `reading-touch-selection-snap` (11; 8 fail on v234). Regression: 85 suites x 2 engines (the v234
  list plus every test with an iPad/iPhone user agent or the native flag): 162/170 in parallel; the 8 others rerun
  alone fail identically on main 66588611 (`reading-pdf-ink` Zen-dock checks, `reading-workspace-paper-color` and
  `-paper-edge` harness exits, `reading-zen-compact-browser` in WebKit) or pass alone on both (`reading-book-guide`).

- **2026-10-21 v234:** Night light, the one-page curl's mirrored underside, and the cross-page selection clamp (see
  Now). New tests: `reading-night-light` (26), `reading-book-curl-showthrough` (16; 2 failed on v233),
  `reading-selection-page-clamp` (8; the desk case failed on v233 in both engines). Regression: 45 neighbouring suites
  (selection, highlight, pencil, Android, book/curl, paged, Spotlight/guide, text layer, look-up, marker, Zen, and
  every test touching the theme, comfort or paper settings) in Chromium and WebKit: 86/90 run in parallel. The rest:
  `reading-pdf-ink` (its three Zen-dock checks expect seven controls, as on v233), `reading-zen-compact-browser` in
  WebKit (fails on main too), and `reading-vertical-book-flow` (Chromium) and `reading-pencil-highlight` (WebKit),
  which failed once under parallel load and pass alone on both v234 and main.

- **2026-10-21 v233:** web iCloud opt-in, journal iCloud sync through reading.html, Drive timeouts, slow-network
  shells (see Now). New tests: `journal-icloud` (26), `offline-shell-slow-network` (5), `reading-gdrive-unreachable`
  (4); `reading-icloud-web` adds the opt-in (25, now runs in WebKit too). Full suite: Chromium 140/144, WebKit
  139/145; the failures are `reading-pdf-ink` (3 Zen-dock checks), `reading-split-undo-browser`,
  `reading-workspace-paper-color` (they expect no `zenListen`) and `reading-workspace-paper-edge` (timeout), all
  failing the same way on origin/main 32f7ba8e, as does `reading-zen-compact-browser` in WebKit (twice on main);
  and `reading-cloud-auto-sync`, whose harness needed the new `gdriveQuietUntil` (fixed, 25/25). The sync, iCloud and
  Drive tests were rerun on the final code in both engines. iPad bundle 21/21.
  CloudKit Console: read only (Claude's safety check refused a new token and a Development record type).

- **2026-10-20 iPad 1.2.4 (45):** re-archived with v232, uploaded via API key, version 1.2.4 (manual release) submitted, Waiting for Review.

- **2026-10-20 v232:** PR #75's four regression fixes re-landed (see Now); its four checks pass on Chromium and WebKit.

- **2026-10-20 v231:** Spotlight as a magnifying glass: no blur, lighter wash, copy steps aside while scrolling, glass rim (see Now).
  `reading-spotlight-guide` 22/22 on Chromium and WebKit.

- **2026-10-20 v230 + iPad 1.2.4 (45):** reviewed `phloem-spotlight-guide` and merged it to `main` with PR #78 and
  the 1.2.4 (45) bump. `reading-spotlight-guide` 19/19 on Chromium and WebKit; guide/Zen/Listen neighbours match
  `main` (`reading-guide-pen-controls` and `reading-zen-default-browser` fail on both; `reading-zen-compact-browser`
  and `reading-voice-focus-browser` flake on both, pass or fail run to run). iPad bundle 21/21. Archive 1.2.4 (45)
  verified (version, build, reader v230 inside).

- **2026-10-16 v229:** handwriting on sticky notes, Write by default (see Now). `reading-sticky-handwriting` 34/34
  and `reading-pdf-sticky-notes` 55/55 on Chromium and WebKit; iPad bundle 21/21. Suite: Chromium 137/141, WebKit
  137/141; the four failures (`reading-pdf-ink`, `reading-split-undo-browser`, `reading-workspace-paper-color`,
  `reading-workspace-paper-edge`) fail the same way on v228. Running both engines' suites at once makes tests with a
  fixed port collide (`keeps-browser`/`pdf-ink` share 8167); run them one engine at a time.

- **2026-10-16 v228:** Listen: PDF highlight survives text-order differences and marks only the sentence; the
  pin alone moves the voice; figure labels and their captions are not read. Checked on the real Taiz & Zeiger
  chapter in WebKit at iPad size (every sentence on book p. 48 marked; none before).

- **2026-10-15 1.2.3 (43, 44):** 43 = v225 + the voice-name fix, uploaded 21:47; 44 = v227 + v226, uploaded 22:36,
  attached to the new 1.2.3 version (What's New and review notes rewritten for 1.2.3, notes 3,979 of 4,000; the
  reviewer key line left as it was) and submitted 22:45 EDT (manual release). PR #77 merged (1.2.2 live); PR #78
  open for 1.2.3. `apps/ipad` tests 21/21; archive 44 carries `app: 1.2.3 (44)` and `reading.js?v=227`.

- **2026-10-15 v227:** play pin for Listen's start, 1×-centred speed slider (0.5×–2×), round page-layout button (see
  Now). `reading-voice-browser` (mouse on Chromium and WebKit, touch on Chromium), `reading-voice-focus-browser`,
  `reading-voice-quality-browser`, `reading-phone-browser` on both engines; touch drags in the iPad simulator.

- **2026-10-15 v226:** Listen offers only on-device voices (`localService !== false`): Chrome's Google voices and
  Edge's Online (Natural) voices are hidden; Windows voice guide rewritten for voices on the PC (see Now). Voice tests
  (unit + three browser suites, Chromium and WebKit) pass.

- **2026-10-15 v225:** Listen: native voices in the iPad app (PhloemSpeech, needs build 1.2.3), never-greyed voice menu,
  Safari's voice limit explained, spoken sentence focused and followed (reader + PDF), guide follows the voice, Listen
  on the dock, speed slider (see Now). Simulator build of `apps/ipad` compiles with the plugin; not yet run on a device.

- **2026-10-14 v224:** phone layout (see Now). iPad bundle tests 19/19; the submitted iPad build 42 bundles v223 and
  is untouched.

- **2026-10-14 1.2.2 (42):** archived from the release branch merged with v223, uploaded, attached to the new 1.2.2
  version and submitted for review (manual release). `apps/ipad` tests 21/21; bundle `app: 1.2.2 (42)`, `reading.js?v=223`.
- **2026-10-14 v223:** Listen hides Apple's novelty voices (Bahh, Whisper, Bad News, Zarvox…) and the robotic Eloquence
  voices (Eddy, Grandma, Rocko…) after Houfu called them creepy; each person is listed once in their best quality, under
  Natural / Basic groups. The voice guide says Read & Speak (iPadOS/macOS 26 name). Tests: `reading-voice` 10/10 with
  Houfu's Mac voice list; voice browser tests on Chromium and WebKit.
- **2026-10-14 v222:** Listen's natural-voice guide and auto-switch. Tests: `reading-voice` 10/10,
  `reading-voice-quality-browser` (iPad, back-from-Settings, Android) and `reading-voice-browser` on Chromium and WebKit.

- **2026-10-14 1.2.2 (41):** archived and uploaded (Release, automatic signing); archive verified to carry reader v221
  and `app: 1.2.2 (41)`. `apps/ipad` tests 21/21. `cap sync` through a symlinked node_modules rewrote
  `CapApp-SPM/Package.swift` with an absolute path; restored before archiving (the relative path resolves through
  the link). Waiting on Houfu's TestFlight check: Listen voices (Jamie), lock screen, reading lists, Desk settings version.

- **2026-10-14 v221:** Listen (with "start from": a selection, a tapped paragraph, or the "Read from…" section menu;
  running heads and page counters skipped), What does this mean?, Copy, the selection card's six action tiles ("Save
  excerpt" is now "Save to Clips"), Install dialog. Real-engine check in the pane (silent): Houfu's Mac lists Jamie
  (Premium) and Listen picks it, sentences advance on real end events, PDFs turn pages, a tap jumps. Suite: Chromium
  135/135, WebKit 135/136 (`reading-zen-compact-browser` passed twice on rerun: a render-timing flake), then the 76
  affected Chromium files again on the final code; iPad bundle 19/19 (the Install dialog uses the bundled 180px icon).
  New tests: `reading-voice` (8), `reading-voice-browser`, `reading-install-dialog`. Houfu asked about using REA
  (github.com/morluto/rea) on NaturalReader: advised against (terms of service; black-box comparison instead).

- **2026-10-14 v220:** Define for one word (Wiktionary → exact article → search). `reading-define-lookup` 13/13;
  `reading-marker-actions` and `reading-selection-note-ai` pass on Chromium and WebKit.
- **2026-10-14 answers for Houfu (no code):** AI keys move with Settings → "Copy device setup link" (plain, not
  encrypted; the iPad app cannot take it). China: the iPad app hides Drive and online AI in the CHN storefront and uses
  native CloudKit (should work with China Apple IDs; untested); the website has no iCloud (hidden since 10-06) and
  Drive is blocked there.

- **2026-10-14 v219:** My question / Peek / import without notes (see Web). `reading-lists-browser` passes on
  Chromium and WebKit (Peek strips markup; a script in an abstract never runs).

- **2026-10-14 v218:** citation cards start at the cited entry (XYZ destinations read downward; `cite.` names count as
  references); a touch/pen selection over a link opens its card; plain-text "[6]" skips a "6. References" heading.
  `reading-unlinked-citations` (7 checks) and the 28 link/selection/touch test files pass on Chromium and WebKit.

- **2026-10-14 v217:** first real import, Houfu's `source_sink_feedback_reading_list.md` (7 papers) into his library
  from the browser pane: 5 linked to his PDFs on their own. Chiou & Bush 1998 has two copies in his library (now links
  to the recent one); Matsuda 2011's PDF is titled "Scientia Horticulturae / paper.pdf", so it needs the ⋯ picker.

- **2026-10-14 v216:** reading lists (see Now) and unlinked-citation cards. Tests: `reading-lists-state` (19),
  `reading-lists-browser` and `reading-unlinked-citations` on Chromium and WebKit; the whole suite passes on both
  (133/133; `reading-notebooklm-export` now expects the sixth cover action, `reading-zen-lifecycle` the list return);
  iPad bundle tests 19/19. Crossref (search, DOI details),
  arXiv and Europe PMC are free, keyless, and CORS-open; OpenAlex now meters per request, so it is not used.

- **2026-10-13 afternoon:** Phloem iOS 1.2.1 (40) is live (Houfu released it); PR #76 merged. Elsewhere today: EU
  non-trader status set; featuring nominations for every app; Manilha online rooms moved from Firebase to the new
  lifegame relay (Cloudflare Worker, deployed from houfu-sam-lifegame with its own token, locked to
  lifegameproject.com and houfu72.com), tested live from the site and the iOS app; Glyph Run b66–b67 (etymology
  checked against Houfu's references, pause on focus loss, form notes for every glyph).
- **2026-10-13 midday v212:** Workspace writing check. All 49 Workspace/ink tests on WebKit and Chromium; the only
  failure was `reading-workspace-lasso-resize` on WebKit (since v200): with nothing focused after a tap (Safari),
  Escape went to the reader and Zen closed the paper. Keys on <body> now belong to the Workspace when it was touched
  last (`reading-workspace-escape-after-tap`). Pen strokes cancelled by the system (pointercancel) are still dropped,
  as on the PDF; deliberate. Both sites pass axe WCAG 2.1 A/AA (contrast fixes).

- **2026-10-13 late morning:** promo drafts say "PhD student" (not candidate) and warn that the Gmail connector wraps
  links in google.com redirects. LinkedIn kit (headline, About, three posts, banner) and the UofT featured-alum capture
  are in `~/Desktop/Career/Houfu_Chen_CV_2026/`. Sites and other apps: see Now.

- **2026-10-13 morning:** Houfu confirmed build 40 on his iPad and submitted 1.2.1. App Store media were cut from
  his screen recordings; narration was kept off the store, so it can't be mistaken for read-aloud. Manilha's
  listing was cleaned in four languages, then resubmitted with a reply to App Review.

- **2026-10-13 demo:** 43 s name-story demo (leaf→fruit, then paper→brain) of the web reader with the eLife
  Münch paper (CC BY, credited), landscape and vertical, in `output/phloem-demo-2026-10-13/`.
- **2026-10-13 iOS 1.2.1 (40)** uploaded (not submitted). Reader suite: Chromium 84/84, WebKit 83/84; the one
  failure, `reading-workspace-lasso-resize` (WebKit), also fails on v200 and v210, so it predates this release.
  The simulator tool can't tap in scheduled sessions, so feature checks ran in Playwright WebKit (see VERIFICATION.md).
- **2026-10-13 sites/CV:** homepage strip and badges, Phloem card (new features, name story), "BASc
  Nanotechnology Engineering". lifegameproject.com reorder (`site-order-1013`). CV line on shipped apps.

- **2026-10-13 v211:** school fit (Waterloo). DeepSeek is no longer an AI provider: keys are deleted (web storage;
  iPad Keychain natively, via the known-minus-supported purge), a reader who had chosen it falls back
  to the private mode, and a one-time notice says so (`readingRoom.deepseekRemoved.v1`). An AI data note
  went into settings and the iPad consent. axe-core (WCAG 2.1 A/AA) now reports 0 violations on the
  library, settings, reader and Workspace (light and dark); the fixes were selectors that put
  `aria-pressed` on `<html>`/`<body>`/`#pdfFrame`/`#paneSpotlight` (now `button[...]`), a region role
  on the Workspace scroller, and the `--muted`/`--accent-button` contrast tokens. In the split, the Zen
  rail tucks under sheets (`reading-workspace.css`; test
  `tests/reading-workspace-divider-under-sheets.test.js`). v210 follow-up: the sync's between-step
  yields were dropped (they reordered snapshots against imports; `reading-cloud-auto-sync` caught it).

- **2026-10-13 v210:** iPad "freeze after a stroke" with the 573-page book. Each stroke's save
  started a quiet sync that downloaded, parsed and merged back the library this device had
  just uploaded, and read every original PDF's bytes (33 MB for the book) from IndexedDB.
  Seeded WebKit repro (3 MB library, 2000 Workspace strokes, book with ink, fake iPad
  iCloud): longest main-thread block after a lift 165 ms in v200 (the build inside 1.2.0),
  189 ms in v209, 83 ms after the fix. A sync now skips its own last upload (iCloud change tag,
  Drive file version), uploads only on change, and checks originals without reading them. Test: `tests/reading-sync-own-copy.test.js` (iCloud + Drive).
  Not new in v203–v209; the 1.2.0 app has it too.

- **2026-10-12 v209** (`ccbab5e6`): the Workspace ink kept falling behind the pen on Android.
  Every pen sample re-validated the whole saved Workspace twice, and paper growth re-smoothed
  every stroke. The fix: a bounds check before `context()`, a per-object validation cache,
  and outlines in sheet units. Regression test in `tests/reading-workspace-ink-cache.test.js`.
- **2026-10-12 v203–v208** (other sessions): fast Workspace ink on full sheets, white ink in
  the dark theme, export annotated PDF, the WebKit link-tap fix, the portrait Workspace dock,
  sticky notes on PDF pages.
