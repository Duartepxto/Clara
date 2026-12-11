---
name: Clara Craft + Fey
description: A Windows workbench with paper, graphite and direct interaction with real content.
colors:
  bg: "#fcfcfd"
  sidebar: "#f1f2f5"
  surface: "#f0f2f6"
  surface-hover: "#e9edf3"
  stage: "#f8f9fb"
  desk-paper: "#fff"
  text: "#252a34"
  muted: "#626b78"
  line: "#e7e9ee"
  accent: "#4562cd"
  accent-hover: "#354fae"
  accent-soft: "#edf0fc"
  accent-light: "#a5b5f6"
  accent-ink: "#364ca0"
  graphite: "#555d6a"
  sage: "#39735c"
  coral: "#b94a38"
  iris: "#6650ba"
  ocean: "#286878"
  green: "#367359"
  orange: "#926328"
  red: "#b24d48"
  dark-bg: "#191b20"
  dark-sidebar: "#15171c"
  dark-surface: "#22252c"
  dark-surface-hover: "#2d313b"
  dark-stage: "#1c1f25"
  dark-desk-paper: "#202329"
  dark-text: "#edf0f5"
  dark-muted: "#a0a8b7"
  dark-line: "#333842"
  dark-accent: "#526fda"
  dark-accent-soft: "#29324b"
  dark-accent-ink: "#c2cfff"
  scene-app-iris: "#8c7aab"
  scene-app-sage: "#568c80"
  scene-app-sand: "#bd9064"
  shield-error-light: "#d99b94"
  shield-cancelled-light: "#c7ac83"
typography:
  body:
    fontFamily: "Manrope, 'Segoe UI Variable Text', 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 450
    lineHeight: 1.55
  headline:
    fontFamily: "Manrope, 'Segoe UI Variable Text', 'Segoe UI', sans-serif"
    fontSize: "27px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-.035em"
  title:
    fontFamily: "Manrope, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.4
  label:
    fontFamily: "Manrope, sans-serif"
    fontSize: "12px"
    fontWeight: 550
    lineHeight: 1.5
  measurement:
    fontFamily: "Inter, sans-serif"
    fontSize: "31px"
    fontWeight: 450
    letterSpacing: "-.035em"
  scene-headline:
    fontFamily: "Manrope, sans-serif"
    fontSize: "35px"
    fontWeight: 650
    lineHeight: 1.13
    letterSpacing: "-.055em"
  restart-headline:
    fontFamily: "Manrope, sans-serif"
    fontSize: "37px"
    fontWeight: 650
    lineHeight: 1.13
    letterSpacing: "-.055em"
  boot-measurement:
    fontFamily: "Inter, sans-serif"
    fontSize: "36px"
    fontWeight: 450
    lineHeight: 1
    letterSpacing: "-.07em"
  library-index:
    fontFamily: "Inter, sans-serif"
    fontSize: "48px"
    fontWeight: 450
    lineHeight: 1.2
    letterSpacing: "-.07em"
  scene-eyebrow:
    fontFamily: "Manrope, sans-serif"
    fontSize: "9px"
    fontWeight: 650
    lineHeight: 1.6
    letterSpacing: ".12em"
  workspace-label:
    fontFamily: "Manrope, sans-serif"
    fontSize: "10px"
  workspace-row:
    fontFamily: "Manrope, sans-serif"
    fontSize: "11px"
  workspace-metadata:
    fontFamily: "Inter, sans-serif"
    fontSize: "9px"
    fontWeight: 450
  workspace-title:
    fontFamily: "Manrope, sans-serif"
    fontSize: "21px"
rounded:
  control: "7px"
  tab: "6px"
  input: "7px"
  dialog: "13px"
  assistant: "12px"
  scene-phase: "4px"
  scene-canvas: "5px"
  scene-drive: "9px"
  scene-app: "17px"
  archive-case: "18px"
  workspace-row: "0px"
  workspace-endpoint: "12px"
  workspace-disk: "10px"
  appearance-canvas: "8px"
spacing:
  control-gap: "7px"
  nav-gap: "10px"
  button-padding: "8px 12px"
  input-padding: "9px 11px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#fff"
    rounded: "{rounded.control}"
    padding: "{spacing.button-padding}"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.desk-paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "{spacing.button-padding}"
  input:
    backgroundColor: "{colors.desk-paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.input}"
    padding: "{spacing.input-padding}"
---

# Design System: Clara Craft + Fey · 0.20.0

## Overview

**Creative North Star: "Craft + Fey"** — the user's selected references: Craft for calm hierarchy and readable content, Fey for compact controls and precise data. This is a source record, not a claim of screenshot fidelity. The historical lilac Workbench remains in `.impeccable/design-before-craft-fey.md`.

The user rejected excessive cards, text, buttons and duplicate top navigation, then the oversized Protection shield, disconnected generic form, 900px content limit and completed Pulse over the header. The 0.20 source uses direct working surfaces: choosing an object opens real contents, selecting a row exposes its evidence, and a copy is reviewed before writing. Mode is Operate, Windows desktop only, code-led with no approved visual comp; seed `clara-direct-workspaces-20261022`.

**Key Characteristics:**

- Neutral paper and graphite dark mode.
- Small icons beside visible navigation labels.
- Retained radial storage geometry and dimensional folders.
- A persistent accent shared by actions, charts and Pulse.

Source authority: `index.html` loads `interactions.css` after `pages.css` and `workbench.css`. `workspace-model.js` defines the desktop menu. `app-catalog.js` and `symptom-investigation.js` implement the app and symptom workspaces. `protection-desk.js`, `library-inspector.js`, `history-explorer.js` and `workspace-input.js` remain integrated through `local.js`. `package.json` declares 0.20.0. The direction contract is `.impeccable/direct-workspaces-20261022.md`. Earlier Orbit research remains historical; no reference source/assets were copied or executed.

Evidence for the apps and symptom workspaces is source-level. The October 0.20 review recorded five fixes for stale plan revision, completion matched to source and destination, keyboard focus, picker pagination and persistence warnings. That implementation session reported passing syntax and HTTP delivery checks and detector advisories for fonts, type and radii. Its supplied screenshot predates those fixes. Visual acceptance, DPI, keyboard and motion remain unverified in the current revision. The October review recorded no exercised copy, restore or installation cycle.

## Colors

### Primary

Cobalt is the default accent (`ink` in persisted state). It marks primary actions, chart data, selection and focus. Settings also expose Graphite, Sage, Terracotta (`coral`), Iris and Ocean. `local.js` persists `clara-visual-accent`, with legacy `clara-accent` fallback. Alternate families supply hover, soft, light and ink variants in CSS; dark mode adjusts the soft and ink roles, and the default cobalt changes its main accent too.

### Neutral

Paper carries content without an enclosing main card. Sidebar grey distinguishes navigation; surface and stage tones group local content. Graphite dark mode has dedicated text, muted and divider colors. Semantic green, amber and red communicate status.

Task materials reuse these variables: the Protection folder uses an accent gradient and paper inserts, the destination disk uses paper/surface-hover faces, archive bands use accent at .18 opacity, and selected list rows use surface tone. The appearance comparison intentionally holds fixed paper/graphite samples. Earlier scene colors remain available in inherited CSS; the shield is no longer the Protection opening composition.

**The Shared Accent Rule.** Controls, charts and Pulse read the same appearance state. Preserve unavailable readings rather than inventing values.

## Typography

Manrope supplies UI, headings, dialogs, assistant and Pulse; Inter supplies measurement figures and paths. Both are local assets (`assets/fonts/Manrope.ttf`, `assets/fonts/InterVariable.woff2`) with system fallbacks and optical sizing.

Page headings use the headline role, reducing to 25px at the narrow window breakpoint. Section headings use the title role. Supporting copy is generally 11–12px; base body is 13px. Measurements distinguish radial center (31px), resources (15px) and capacity facts (13px), with tabular numerals where specified. Do not restore Inter across all UI or the former Segoe-only system.

Direct workspaces scope compact labels to 9–12px, with 11px file rows, 10px paths and 9px Inter file metadata. The narrow connection label reaches 8px. Detail headings are 21px, copy progress 22px Inter and maintenance readings 39px Inter. Theme miniature labels are 8px. Apps and symptom investigation use 13px supporting copy and flat list rows, with 12px secondary text in evidence rows. Existing Storage, Formatar and boot measurements retain their task scales.

## Layout

Windows PC only; the direction contract specifies a resizable 720 × 500 minimum. Sidebar width is 184px, reducing to 164px at 760px window width; labels remain visible. Search, assistant, quick actions, history and settings live here. Search matches actions and tracked folders, with keyboard navigation. Browser local mode hides the toolbar. Native mode retains only a 46px caption/drag strip for OS controls; the assistant starts at 58px. Demo mode retains its separate older shell.

Main content has a 1400px maximum width and horizontal padding clamped between 24px and 46px; narrow windows use 20px. Final overrides set top padding to 36px in browser local mode and 18px natively. No border, radius, shadow or card encloses the main workspace.

The summary places radial chart and volume facts beside a 210px resource column, with a 48px gap. Capacity facts are compact label/value rows. At 1080px content width the column becomes 190px; at 860px resources move below as three columns; at 450px the instrument stacks. The folder shelf follows after a 38px gap. These are authored responsive rules, not observed resolution guarantees.

**The Single Navigation Rule.** Sidebar navigation owns global movement; page headings own genuine task actions. Do not restore duplicate toolbar navigation or repeated inner refresh, add-folder and assistant buttons.

The direct Protection workspace pairs flexible source/destination content with a 260px sticky review rail at 32px gap; the transfer connection is 85px wide. Library contents use a 230px detail column and 24px gap; software uses 270px and 30px; maintenance uses a 270px findings column and 35px gap. At 1000px container width columns narrow; at 760px Protection and maintenance stack, while Library/software retain compact details; at 500px their details stack too. Protection picker/list maximum heights are 240px, Library 350px and software 540px (320px narrow). Settings compares two themes inside a 650px maximum, 220px high specimen, reducing to 200px narrow. Existing Storage, Formatar and Diagnostics layouts remain in `pages.css`. These authored rules have not been observed in the renderer.

Guardadas and symptom investigation reuse the catalog grid and stack at 650px container width. The side panel divider becomes horizontal when stacked. The WinGet checkbox list scrolls above 230px.

## Elevation & Depth

Depth is local: selected navigation, controls, dialogs, assistant and Pulse receive small or floating shadows. The radial workspace, resource sections, empty states, backup forms/notes and plan/job sections avoid enclosing card materials. Folder faces, edges and paper layers retain dimensional depth; hover and expanded states use a surface tone.

Motion uses cancelable WAAPI, shared easing and remembered values. Heading entrance is 280ms initially and 180ms on return; surface entrance is 380/240ms with bounded stagger. Readings interpolate over 780ms, meters over 650ms, themes over 680ms and assistant/layout changes over 420ms. Preserve reduced motion, hidden-window handling and final data on interruption. These timings describe code, not perceived smoothness.

Protection paper/folder/disk transforms use 400ms `cubic-bezier(.2,.7,.2,1)` responses, endpoints 250–300ms state changes, and content reveals 250–300ms opacity/7px translation. Boot selection bars override entrance to 450ms. New system reduced-motion rules disable these listed transitions/reveals; parity with every app preference selector is not established. Local disk depth is `0 6px 0 var(--surface),0 9px 13px #0000000b`; the front folder uses `0 8px 10px #0000000a`. Earlier archive and storage geometry retain their own depth. Timing in source does not prove smooth rendering.

## Shapes

Controls and navigation have small rounded corners; tabs are slightly tighter, while dialogs and assistant use larger corners. Radial geometry remains a signature, without decorative ticks or a surrounding dial card. An unread volume uses an explicit neutral ring. Dimensional folders keep their silhouette in shelf and list views.

Direct-workspace exceptions: endpoint hit areas 12px, disk face 10px, software monogram 6px (large symbol 12px), appearance frame 8px, file paper 3px, folder front 4px top/7px bottom, chips 3–6px and flat list rows 0px. Circular timeline points/connection nodes remain circles. The folder is 135 × 95px, disk 115 × 94px and miniature folder 80 × 49px. Existing archive body is 18px with a 12px handle; boot bars use 3px top corners. Object silhouette and miniature geometry are scoped exceptions to control radii.

## Components

### Buttons and inputs

Primary buttons pair accent and white labels; secondary buttons use paper and a divider border. Buttons have 35px minimum height, compact padding and 15px icons. Quiet actions use accent text. Disabled buttons reduce opacity to .5. Inputs have 38px minimum height and an accent-soft focus halo. Keyboard targets receive a 2px outline with 4px offset.

### Navigation and tabs

Sidebar items pair 16px icons and 12px labels in 35px rows with a paper selection marker. Utilities use smaller labels and 32px rows. Final compact-height rules (680px and below) reduce primary rows to 32px and tighten gaps. Task tabs are discreet rounded controls without the previous underline.

The local main menu lists Visão geral, Armazenamento, As minhas apps, Otimizar and Diagnóstico. The `projects`, `backups` and `format` routes are outside that menu. Their implementations and historical records remain in the project.

### Radial instrument and resources

The instrument has no enclosing card. Used/free sectors derive from available data, with facts alongside and snapshot resources nearby. Initial local entry requests one read-only diagnostic snapshot. Returning from demo requests one only when no report exists and nothing is busy. This starts no filesystem scan, cleanup, installation or continuous monitoring.

### Folder library

Blue, peach and sage folder objects persist only for user-followed folders; local empty state invents no folders. The selected folder opens a paginated real content inspector with search, root/up navigation, file detail and contextual copy/Explorer actions. Shelf/list changes preserve continuity through FLIP. Native buttons remain tabbable, with arrows/Home/End for workspace lists and source-managed focus restoration after asynchronous reads.

### Working surfaces

Tables, diagnostics, optimisation, recovery, backup review and settings share neutral materials and compact hierarchy. Empty states are aligned content with an optional genuine action. Backup paths sit below the source/destination objects with the review beside them. The assistant remains a local draft with no live AI service or repair execution. Pulse follows the theme in the bottom right (24px right, 40px bottom); terminal tasks dismiss after 4 seconds, errors after 8, while opened/focused summaries and running tasks remain available.

### Task scenes and their evidence

- **Protection:** folder and disk buttons open an inline paginated filesystem picker; followed folders also support dragging. Real preview, paths and review lead to explicit copy approval. A completed result matches both selected source and destination, while interruption, errors and persistence warnings remain explicit. Historical completion does not prove current originals are protected.
- **Formatar:** an interactive 245 × 205px archive case opens the plan or JSON import by phase. Before/after controls lead to a paginated file browser, reviewed sequential file/folder copies, portable JSON plan and reviewed recovery. The transfer motif expresses queue activity; it is not proof of verification. Recovery creates a fresh copy through Protection, and Windows recovery opens settings without resetting/formatting.
- **Diagnostics:** Investigar uses labelled symptom and optional filter fields, an explicit evidence read and flat event or device rows with sample limits. The adjacent Próximo passo section offers symptom-specific guidance and Windows tools. Slow app opening has a manual timer. In Arranque e estabilidade, reported boot durations drive selectable timeline buttons and phase details, with explicit placeholders when unread. Resource charts expose recorded samples by pointer or keyboard. Expandable event groups, disk reliability fields and previous memory-test results retain unavailable states.
- **Storage:** dimensional drive buttons begin an explicit scan; the hierarchical map represents measured logical size with partial-result limits. No full SpaceSniffer parity is claimed.
- **As minhas apps:** Instaladas shows searchable Windows inventory, an optional Sem utilização observada filter and adjacent app details. The observation label describes what Clara saw during explicit inventory reads. Guardadas pairs reference names with recognised WinGet IDs, JSON profile actions and explicit batch review. Rever espaço lists candidate folders with actions to open their location or measure them in the storage map.
- **History:** expandable copy timeline with actual completion filters, path/stage search, source/destination and operation limits.
- **Settings:** labelled light/dark miniature comparison with a native keyboard-operable range slider, explicitly an appearance preview.
- **Optimisation:** selectable findings expose measured evidence and Windows actions beside the selection; the inherited tool motif is reduced to 75px. Decorative geometry never substitutes for measured results.

## Do's and Don'ts

### Do:

- **Do** retain labelled navigation, radial charts and dimensional folders.
- **Do** distinguish local measurements, unavailable states and fictional demo data.
- **Do** preserve keyboard and reduced-motion behavior.
- **Do** treat this as source-derived guidance pending visual acceptance.

### Don't:

- **Don't** restore the rejected icon-only rail, duplicate toolbar, enclosing summary card or repeated action copy.
- **Don't** restore the giant Protection shield or generic form disconnected from its source/content/destination/review workspace.
- **Don't** invent local folders, health scores or resource measurements.
- **Don't** treat historical lilac as current authority.
- **Don't** imply native cleanup deletion or connected AI. WinGet recovery retains explicit selection and review.
- **Don't** claim fidelity, fluidity, supported resolutions or acceptance from syntax checks or packaging.
