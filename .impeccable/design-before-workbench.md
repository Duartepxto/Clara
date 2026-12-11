---
name: Clara
description: A compact Windows workbench for understanding a PC and protecting personal work.
colors:
  bg: "#f1f0eb"
  sidebar: "#e8e8e1"
  surface: "#eeefe9"
  surface-hover: "#e4e7de"
  text: "#29372f"
  muted: "#626e64"
  line: "#dddfd5"
  blue: "#397560"
  blue-soft: "#eaf2ed"
  accent: "#397560"
  accent-hover: "#2c624f"
  accent-soft: "#eaf2ed"
  accent-light: "#c0e2cd"
  accent-ink: "#234838"
  iris: "#6253ac"
  iris-hover: "#514392"
  iris-soft: "#f0edf8"
  iris-light: "#d4cbf0"
  iris-ink: "#45356c"
  amber: "#8c602f"
  amber-hover: "#744e26"
  amber-soft: "#f7f0e5"
  amber-light: "#edce9f"
  amber-ink: "#624324"
  dark-bg: "#171c1a"
  dark-sidebar: "#1d2420"
  dark-surface: "#222b25"
  dark-surface-hover: "#2b352e"
  dark-text: "#e8eee9"
  dark-muted: "#a4b3a9"
  dark-line: "#344038"
  dark-accent-soft: "color-mix(in srgb,#397560 24%,#171c1a)"
  stage: "#f5f5f0"
  green: "#21804b"
  green-soft: "#e9f5ed"
  orange: "#94602f"
  orange-soft: "#fff3df"
  red: "#b34343"
  videos: "#e99558"
  apps: "#6594e7"
  system: "#9aa6b7"
  projects: "#71b5a5"
  other: "#b79fce"
  desk-paper: "#fdfefa"
  dark-desk-paper: "#252e28"
  dark-stage: "#202923"
  orbit-paper: "#f7f8f4"
  pulse-bg: "color-mix(in srgb,#eaf2ed 76%,#f7f8f4)"
  pulse-iris-bg: "color-mix(in srgb,#f0edf8 76%,#f7f8f4)"
  pulse-amber-bg: "color-mix(in srgb,#f7f0e5 76%,#f7f8f4)"
  pulse-fg: "#29313e"
  pulse-muted: "#667285"
  pulse-line: "#dce2d7"
  pulse-mint: "#397560"
typography:
  headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "28px"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-.8px"
  home-headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "35px"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-1.15px"
  title:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "16px"
    fontWeight: 600
    letterSpacing: "-.45px"
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "12px"
    lineHeight: 1.6
  label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "11px"
    fontWeight: 550
  metric:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "31px"
    fontWeight: 500
    letterSpacing: "-1px"
  local-headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "clamp(24px, 2vw, 30px)"
    fontWeight: 550
    lineHeight: 1.2
    letterSpacing: "-.8px"
rounded:
  badge: "6px"
  control: "12px"
  field: "11px"
  canvas: "12px"
  workbench: "0px"
  workspace: "24px 0 0 0"
  rail: "23px"
  nav: "16px"
  local-control: "12px"
  local-workbench: "0px"
  dialog: "23px"
  pulse-compact: "20px"
  pulse-expanded: "23px"
  palette: "11px"
  diagnostic: "13px"
  copy-plan: "21px"
  copy-progress: "20px"
  local-error: "15px"
spacing:
  icon-gap: "7px"
  button-y: "10px"
  button-x: "15px"
  gutter: "42px"
  section: "29px"
  page-top: "27px"
  local-gutter: "clamp(22px, 2.3vw, 42px)"
  local-page-top: "24px"
  local-copy-gap: "34px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.bg}"
    rounded: "{rounded.control}"
    padding: "10px 15px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.desk-paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "10px 15px"
  input:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "9px 11px"
  nav-active:
    backgroundColor: "{colors.desk-paper}"
    textColor: "{colors.blue}"
    rounded: "{rounded.nav}"
    padding: "0"
    height: "56px"
  task-tab-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "17px"
    padding: "7px 14px"
  badge-success:
    backgroundColor: "{colors.green-soft}"
    textColor: "{colors.green}"
    rounded: "{rounded.badge}"
    padding: "4px 7px"
  storage-canvas:
    backgroundColor: "{colors.stage}"
    rounded: "{rounded.canvas}"
    padding: "10px 10px 22px"
  pulse-trigger:
    backgroundColor: "{colors.pulse-bg}"
    textColor: "{colors.pulse-fg}"
    rounded: "{rounded.pulse-compact}"
    padding: "0 18px"
    width: "270px"
    height: "40px"
  pulse-panel:
    backgroundColor: "{colors.pulse-bg}"
    textColor: "{colors.pulse-fg}"
    rounded: "{rounded.pulse-expanded}"
    width: "480px"
  palette-option:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.palette}"
    padding: "14px"
  palette-option-active:
    backgroundColor: "{colors.accent-soft}"
  local-button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.bg}"
    rounded: "{rounded.local-control}"
    padding: "10px 15px"
  local-copy-plan:
    backgroundColor: "{colors.accent-soft}"
    rounded: "{rounded.copy-plan}"
    padding: "25px"
  local-copy-progress:
    rounded: "{rounded.copy-progress}"
    padding: "25px"
---

# Design System: Clara

## Overview

**Creative North Star: "The Personal Workbench"**

Clara is a Windows desktop workbench for understanding a PC and protecting personal work. A pale tray and inset white paper surface, graphite text, restrained Sage/Iris/Amber accents, radial storage instruments and authored dimensional folders give operational information a clear, tangible home. The Solar reference informs restrained object character and rounded controls.

This is the applied **atelier 0.11.0 Windows desktop prototype**. PC opens with the real used/free volume orbit, a compact CPU/memory/uptime ribbon and a folder collection. Richer, smooth transitions connect pages, measured arcs and folder layouts while preserving the Personal Workbench identity. Six task areas, written rail labels and contextual tabs organize work; an optional assistant pane prepares a local draft. Electron adds native window controls, folder selection and Explorer reveal; explicit metadata scans add a real folder explorer. The professional desktop and motion research in DESIGN-RESEARCH.md informs this organization. ARCHITECTURE.md records functional boundaries. Earlier 0.6 homepage guidance about a persistent storage/inventory inspector is superseded.

**Key Characteristics:**

- A full-window desktop shell with six labelled areas and task tabs.
- Proportional volume orbit, map and list with written readings.
- Dimensional folders in the local library and the separate demonstration.
- One accent family shared by canvas, controls and theme-integrated Pulse.
- Portuguese actions, capture timestamps, missing-data states and explicit copy review.

Source authority follows the actual cascade: styles.css → experience.css → notch.css → chrome.css → atelier.css → local.css → desktop.css → native.css → **motion.css**. motion.js owns route, selection, changed-value and object feedback; electron/main.cjs sizes the opening window to the primary display work area; workspace-model.js owns area/tab labels; desktop.js sets data-page and composes desktop views and read-only process/startup tables; local.js owns real readings, folders, scans and copies; storage-view.js renders metadata exploration; native-ui.js enhances folder fields; assistant.js owns the draft pane; notch.js owns quick controls and operation summaries. The demonstration remains separate and retains its synthetic category explorer and workflows.

Review disposition: **ship**, scoped to the 0.11.0 Windows renderer source and still captures in .impeccable/review/flow11 (desktop.png and pc-small.png). No material regression was found; this does not certify temporal smoothness or runtime performance. The previous **ship** disposition applies only to the 0.10.0 renderer refinement. The finish reviewer found no material defect in the five valid captures under .impeccable/review/motion10: desktop.png, pc-small.png, library-list.png, protection-small.png and dark-pulse.png. The earlier 0.9.1 renderer review found no material geometry defect, with evidence in .impeccable/review/atelier10/desktop.png, dark-pulse.png, storage.png and pc-small.png; Earlier captures do not validate 0.11.0. Native window visual QA and approval beyond the scoped renderer remain unestablished. Empty tracked-library captures still limit populated-state coverage. The copy engine remains a first implementation without a complete exercised copy/recovery cycle. AI inference, repairs, process termination, startup editing and recovery remain unimplemented.

## Colors

Frontmatter records the current native desktop light defaults, its separate paper surface, dark neutrals and shared primitives. A pale tray surrounds white inset paper; dark mode pairs a deep green graphite tray with a lighter green graphite paper surface. The earlier warm-paper values remain scoped to the separate demonstration where inherited. Pulse primitives in frontmatter describe that inherited specimen; desktop Pulse resolves its material from the active bg/text/muted/line custom properties.

Sage is the default accent; Iris and Amber each supply accent, hover, soft, light and ink roles. The inherited blue/blue-soft names resolve to the selected family. Filled primary actions use the deeper accent and white text; dark actionable text uses accent-light. Theme and accent are independent preferences.

Category colors identify the demonstration's measured example buckets. Semantic green, ochre and red express written status, never an invented health reading. The local orbit measures occupied and available capacity only; no folder-category distribution is implied.

The scanned-folder explorer assigns a repeating pastel sequence to measured entries, including muted blue-grey and olive; these colors distinguish siblings rather than file categories. Its neutral remainder represents measured items grouped by the display limit. The authored Clara C/fold mark stays Sage as an identity asset; it does not recolor with Iris or Amber selections.

Pulse uses the canvas material: light background is color-mix(in srgb,var(--accent-soft) 76%,var(--bg)); dark background is color-mix(in srgb,var(--accent) 16%,var(--bg)). Foreground, muted text and borders inherit the active theme; bar fills use blue and primary actions use accent.

**The Shared Accent Rule.** Apply the selected family consistently; reserve category colors for data and semantic colors for status.

## Typography

Use the system stack in frontmatter, including Segoe UI on Windows. Sentence case, restrained weights and tabular numeric readings preserve the utility character.

- Desktop page headings: clamp(24px, 2vw, 30px), weight 550, line-height 1.2, tracking −.8px.
- Rail labels: 9px; task tabs and page descriptions: 11px. The toolbar location title is 20px.
- Collection headings: 17px; orbit context titles: 25px, reducing to 22px in compact containers. These are component roles, not a universal replacement ramp.
- Folder names: 12px; folder status: 11px. Orbit timestamps and the secondary demonstration link use 10px; footer text retains 9px; the dial's embedded label remains 8px, center caption 10px and value 29px.
- Body: compact 12–13px operational text. Keep paths wrapping and written unavailable states readable.
- Demonstration headings and spatial SVG labels retain their established role scales; home-headline and metric frontmatter describe those inherited roles.

**The Quiet Type Rule.** Keep operational labels short and calm; use hierarchy rather than increasing every weight.

## Layout

Windows PC is the only target. The normal minimum window is **720 × 500px**; no fixed 940px content minimum remains. Adaptation concerns desktop resizing and Windows scale, with persistent labelled rail navigation. This does not create a mobile product.

The full-window shell retains the pale tray, 64px sticky toolbar, 32px footer and inset paper with a 24px top-left corner. The rail is 78px, becoming 66px at 950px and 58px at 720px. Main content uses 24px top, clamp(22px, 2.3vw, 42px) horizontal and 28px bottom padding; each page is centered up to 1580px. At 720px padding becomes 18px 15px. Headings use clamp(24px, 2vw, 30px); tabs wrap. At heights up to 740px, navigation controls compress to 44px and vertical gaps tighten.

The Electron opening window is centered in the primary display work area, with width min(1420px, work-area width − 24px) and height min(940px, work-area height − 24px). Minimum dimensions are capped by that opening size on unusually small work areas. The native assistant header retains its 60px draggable region; interactive controls are excluded from dragging. The Windows title-bar overlay is 46px high. Compact native toolbar rules reserve 145px on the right. Native interaction evidence remains required before visual approval.

The optional assistant is a fixed 340px right pane. The workspace reserves its width above 1200px; at 1200px or below it overlays content. Its width is also capped by the available viewport minus rail and 12px. Dialogs and tables retain local scrolling.

PC's overview places the storage instrument beside a task list of clamp(210px, 20vw, 285px), with a 24px gap. The instrument uses minmax(230px, 1.1fr) / minmax(220px, 1fr) columns and a 16px gap; its dial is capped by clamp(240px, 20vw, 295px). Container widths up to 960px stack the task list under the instrument and arrange its three actions across a row. Up to 670px, the instrument keeps compact paired columns while scan, copy and reinstall layouts become one column. These container rules also respond to the assistant reducing available space.

The resource ribbon places device/timestamp beside CPU, memory and uptime. At container widths up to 960px the device moves above the three readings. Fine separators and short labels provide density without additional cards. The folder collection follows with a 24px gap; shelves automatically fit columns of at least 185px with 12px gaps, reducing the minimum to 155px in compact containers. Biblioteca also offers a persisted list view.

Pulse stays hidden at rest, 73px below the top and centered on the workspace using half the current rail width as its offset. Its compact shell remains 270 × 40px; the outer width is capped at min(480px, viewport minus rail minus 32px). An active operation reveals the compact summary; detail opens on request.

## Elevation & Depth

Keep operational backgrounds and rows quiet. Dimensional depth belongs to meaningful folders, drive objects and foreground layers. Folder artwork remains CSS and inline SVG; no raster replacement is needed.

Workspace and rail have no outer shadow. The moving selected-navigation surface uses 0 4px 10px -6px #17382b40. The instrument combines fine ticks, a recessed circular center and a faint sector shadow. Pulse uses the final 0 12px 30px -18px #1c352b50 shell shadow. The assistant has a fine dividing edge and restrained lateral shadow.

**The Object Depth Rule.** Concentrate physical depth in objects and overlays; avoid enclosing each operational row in another card.

Shared settling motion uses cubic-bezier(.16,1,.3,1). Rail and tab selection surfaces travel for 300ms. Route changes preserve an inert, accessibility-hidden outgoing page for a 180ms fade and directional retreat; incoming route/tab content settles from 18px away over 420ms. Direction follows movement through the rail. Up to 12 operational rows receive a 340ms stagger, capped at 100ms delay. Actions remain immediate.

The volume dial interpolates its real used/free ratio over 760ms and restores the exact final paths. Its center stays upright: changed center text settles over 350ms. On entry the guide reveals over 850ms and ticks over 220ms with 6ms successive delays. Selection opacity changes over 400ms. Written non-disk readings settle over 360ms, while ribbon meters and volume fills scale from the left over 650ms. These movements explain measured state and preserve written values.

Switching shelf/list preserves folder identity and animates each object's previous position and size into its new layout: artwork takes 540ms and labels 460ms. Route entries use 500ms with 40ms folder delays capped at 200ms. Hover/focus keeps the 4px object lift and adds depth through the front face (620ms) and papers (650ms); pointer tilt stays subtle. Pointer and keyboard presses share a 330ms icon acknowledgement. Dialogs arrive over 330ms with a 220ms backdrop, toasts over 320ms, and theme surfaces blend over 360ms. Pulse retains its established expansion behavior.

Motion responds to navigation, changed readings and user actions. Do not add idle loops; ongoing work indicators are reserved for actual busy states. System reduced-motion and the in-app reduce-motion preference disable motion. Interrupted geometry tweens settle to their final data before the next render. Hidden documents cancel active motion.js work, remove departure ghosts and pause CSS animations. Preserve focus and written values independently of animation. The separate demonstration retains its no-replay category selection rule.

## Shapes

The outer desktop frame stays square; main paper turns its top-left corner at 24px. The navigation tray uses 23px corners and selected items 16px. Desktop buttons use 12px corners, fields 11px and contextual tabs 17px pills. Volume lists, resource sheets, reinstall routes, diagnostic/comparison sheets and the native explorer use 20px corners. The overview instrument is open rather than boxed. Pulse remains one continuous 20px compact / 23px expanded capsule.

Dimensional folder tabs, paper sheets, chart arcs and small drive glyphs are signature objects. Preserve their proportions and hover/focus responses. Tables and operational records use separators.

Native component exceptions stay local: folder-picker buttons are 36 × 38px with 9px corners and a 17px icon; the About panel uses 82px artwork and a 26px title. Scan progress uses 18px corners and a 20px heading, the inspector title uses 24px, breadcrumbs use 6px corners, and map entries/selected rows use 5px corners with 10px map size labels. These observed component values do not expand the general type or radius scales. The scan explorer retains the established 20px map ground, with two equal columns and a chart up to 410px wide.

## Components

### Navigation and task tabs

| Area | Task views |
| --- | --- |
| PC | Resumo, Recursos, Arranque |
| Espaço | Órbita, Mapa, Volumes |
| Biblioteca | Todas as pastas, Por copiar |
| Proteção | Criar cópia, Preparar reinstalação, Histórico |
| Aplicações | Inventário e exportação |
| Diagnóstico | Leituras, Investigar, Comparar |

Histórico, Definições, Assistente and Controlo rápido are global accesses. Selected rail items use the page surface and accent icon/text; task tabs use a muted selected pill fill and aria-pressed, with the earlier underline suppressed. Preserve stable routes and keyboard focus. Arranque offers an explicit read-only Windows query.

### Identity and native controls

The authored assets/clara-mark.svg combines a Sage C with a folded corner. assets/clara-icon.svg sets it into a softly rounded paper tile with restrained depth; the generated PNG/ICO versions serve application and installer identity. The rail uses a 32px image in a 40px slot; dark mode brightens and desaturates it. Definições shows the larger identity beside version and runtime. Keep the mark recognizable at these sizes.

Native source/destination fields retain editable paths and add labelled folder-picker buttons. Cancellation leaves the field intact. Scanned file details offer Mostrar no Explorador through the native bridge. Native controls and dialogs require Windows interaction evidence before visual approval.

### Buttons, fields and status

Primary buttons use the selected accent and white text; secondary buttons use paper with a fine edge; quiet actions use text. Preserve hover, active, disabled and visible focus states. Search fields have accessible labels and inline SVG icons. Status always includes words alongside color or icons. Accent and Claro/Escuro/Sistema controls expose aria-pressed.

### Volume orbit, proportional map and list

The local orbit visualizes real used/free capacity from a Windows snapshot. Fifty dial ticks mark 2% intervals, with every fifth tick longer; adjacent rows explicitly report occupied, free and total capacity. The right task list offers Diagnóstico, Aplicações and Cópias, with reinstall preparation in a disclosure. Selecting a volume or segment updates the central value, percentage and adjacent text. Unknown values remain dashes or an explicit unread state. The map sizes volume regions by capacity and fills them by used percentage; the list exposes exact values and physical disk mapping when available. Preserve capture timestamps.

Analisar uma pasta explicitly starts a bounded metadata scan. Progress shows measured files, folders and logical size with interruption available. The resulting radial/map/list explorer uses real measured bytes, a breadcrumb and scrollable entry inspector. It displays up to 15 proportional entries plus a measured remainder; the entry list preserves available names and sizes. Folders drill down; files expose details and native Explorer reveal. Partial coverage, omitted entries and links not followed remain written. The scanner reads metadata rather than file contents; its proportions describe logical measured size, not allocated disk usage or a complete volume classification. The indeterminate progress motion stops under reduced motion.

### Resource ribbon

The overview ribbon uses the latest real snapshot: CPU percentage, memory bytes in use with a proportional meter, uptime in hours, and device/timestamp context. Each reading links to Diagnóstico. Missing readings show dashes and an unread state; meters are decorative companions to written values. These are point-in-time readings, not continuous monitoring.

### Read-only process and startup tables

PC Recursos offers up to 100 processes ordered by memory, with PID, memory in MB and accumulated CPU seconds. Arranque lists reported name, origin and command. Both require explicit reads, show timestamps/counts and preserve unavailable/error states. Fixed table columns truncate long values; startup origin and command retain full title text. Explain that startup coverage excludes some services, scheduled tasks and disabled entries. These tables provide readings only; they do not terminate processes or edit startup entries.

The separate demonstration retains its inner category ring, outer subfolders, keyboard-focusable SVG sectors, inspector, map and table. Its category arcs describe used space; free space is explicitly excluded. Never import those synthetic buckets into real readings.

### Dimensional folder library

Local PC and Biblioteca reuse layered folder artwork and a full folder/name/status button. Following a folder stores name, path and type locally; it does not scan or move its contents. Starter categories explain this missing connection. Selecting a tracked folder opens its path, recorded copy status and Preparar cópia action. Search and Por copiar filter the tracked collection. Biblioteca offers Prateleira and Lista with aria-pressed selection and locally persisted preference. List rows retain the authored folder object at reduced scale, name and status; switching restores focus to the selected view control. Artwork and labels move between their prior and next positions to maintain object continuity.

A recorded completed copy describes a captured version; the source may have changed. Preserve the explicit qualification in details. The demonstration keeps its authored shelf and project drawer.

### Assistant pane

The optional pane shows current area, snapshot timestamp and selected folder context, question suggestions, integration status and a labelled textarea. Guardar stores the question only on explicit submission. Codex por configurar and Rascunho local · Não enviado remain visible. This is a UI and local draft, with no inference, command execution, screenshot attachment or model transmission.

### Diagnostic readings, investigation and comparison

Leituras uses real snapshot rows with written Sem alerta, Rever or Indisponível states and expandable interpretation. Investigar prepares relevant questions; it applies no repairs. Comparar stores an explicit in-memory baseline and compares it with an actual subsequent reading. Different values do not certify a fix. Exported reports remain point-in-time evidence.

### Protection and copy review

Protection separates real copy preparation, manual reinstall preparation and history. The plan reviews source, exact fresh destination, count and SHA-256 comparison before Criar esta cópia real. The destination must be on another physical disk and originals remain in place. Partial/cancelled/error states remain written; cancelling preserves content already written. Completion means the implemented content comparison finished and the result was persisted.

Manual checklist completion does not execute a reinstall or certify recovery. The real copy engine has not completed a full copy/recovery exercise in this delivery.

### Commands, detail and Pulse

Ctrl/Cmd K opens explicit local actions; the separate demonstration retains its searchable command palette with keyboard list navigation. Commands and the assistant are distinct entry points.

Pulse starts hidden, can be opened globally, and shows a compact summary during work. It expands into the same themed surface for details, progress and cancellation. New operations reveal it; Escape/outside clicks collapse detail, and terminal results have dismissible written summaries. Ctrl Alt P is a page shortcut, not global Windows integration.

Real snapshots or unavailable dashes feed local resource readings. Demo readings and operations remain labelled examples. Only completed content comparison supports Cópia verificada; size/date comparisons remain Por verificar, and generic completed tasks say Concluído.

### Accessible states

Preserve visible focus, accessible names, skip link, selected states, reduced motion, labelled progress and polite status announcements. Pulse uses aria-expanded/aria-controls and inert collapsed content. Route/view changes restore relevant focus. Documented behavior is not an external accessibility certification.

## Do's and Don'ts

### Do:

- **Do** preserve radial charts and dimensional folders in the native workspace and demonstration.
- **Do** maintain six task areas, persistent written rail labels and contextual tabs.
- **Do** keep proportions, exact written values, timestamps and unknown states aligned.
- **Do** keep Pulse hidden at rest and integrated with the selected theme.
- **Do** distinguish drafts, planned capabilities, real evidence and labelled examples.
- **Do** retain keyboard interaction, focus and reduced motion.
- **Do** use brief feedback for navigation, changed values and actions while keeping the workbench still at rest.

### Don't:

- **Don't** replace the explorer and shelf with repetitive generic dashboard cards.
- **Don't** restore the superseded 0.6 persistent homepage inspector.
- **Don't** add smartphone navigation or phone QA requirements to this Windows target.
- **Don't** present assistant drafts as model responses or investigation as executed repairs.
- **Don't** mix demonstration measurements into local diagnostics or verification.
- **Don't** treat a checklist, reported disk health or an unexercised copy engine as recovery validation.

## Compact rail · 0.11.1
The navigation capsule now uses flex:0 0 auto and hugs its six controls. The utility group is a separate compact capsule at the bottom; unused vertical space remains outside both surfaces. Navigation items are 50px tall, 44px below740px viewport height and40px below640px. At500px height the complete rail fits without scrolling. Utility labels appear beside the rail on pointer/focus; settings/history/Pulse use differentiated icon feedback. Tooltip is inert to pointer, aria-hidden (controls retain accessible names), hidden on departure, blur, resize, scroll and Escape. Existing reduced-motion rules remain authoritative. Renderer review disposition: ship for the targeted 0.11.1 refinement; still captures do not certify animation smoothness.


## Studio · 0.12.0 · 20 outubro 2026

Adaptation of the two user-supplied code.xr references (see REFERENCES.md): warm neutral desk, white working surfaces and softly tinted disk instrument. The overview now groups the volume atlas and actions into distinct working surfaces, followed by a compact resource strip and a continuous folder shelf. The existing dimensional folders, radial chart and compact rail capsules remain. Shared table, diagnostics, storage, backup and resource surfaces use the same materials.

The assistant is an inset panel below the titlebar, with a compact context sheet, actionable question suggestions, a collapsed explanation and a persistent draft composer. Opening uses 420 ms exponential motion with brief child staging. Reduced-motion handling remains in the common motion helper. Native window controls retain their toolbar reservation. This is still a local draft UI; no AI service was connected.

Verification limit: the browser security policy blocked access to the local preview in this session. Source review only; no visual, resolution or animation verification was performed for this version.


## Movimento 0.13.0

Sequência baseada no MP4 Dashboard V14 fornecido pelo utilizador: o cabeçalho entra primeiro, seguido das superfícies de instrumentos, ações e pastas, com desfasamento limitado a 195 ms. As medições reais interpolam durante 780 ms e terminam na string original. Estados sem leitura não contam. Barras de recursos crescem a partir da origem esquerda. A seleção do tema expande a nova aparência a partir do botão durante 680 ms, usando View Transitions com fallback imediato. Cliques repetidos interrompem a transição; movimento reduzido e janela oculta evitam a animação. O assistente permanece a composição anterior, pois o MP4 recebido não mostra essa interação.

Revisão desta versão limitada ao código; não foi confirmada visualmente a execução das animações na aplicação.


## Refinamento das interações · 0.14.0

A análise do movimento na implementação identificou repetições sem mudança de dados e interrupções que quebravam a continuidade. Barras de volume e recursos passam a ter identificadores estáveis e interpolam a partir da largura visível anterior. CPU e memória na vista de recursos também têm contagem dos valores reais. O indicador dos separadores e da sidebar parte da posição visual atual ao interromper uma navegação.

As 50 marcas do instrumento radial agora pertencem a um grupo SVG com uma animação, preservando a opacidade final prevista no CSS. Cada elemento tem no máximo uma animação WAAPI gerida por esta camada, evitando sobreposições entre entradas e mudanças de layout. Ao abrir e fechar o assistente, uma transição FLIP de 420 ms liga a posição anterior dos instrumentos à nova distribuição do espaço. Reabrir um painel já aberto não repete a entrada. Uma pasta selecionada mantém a face e os papéis abertos e o detalhe só entra quando muda a seleção.

Verificação: análise de código e check de sintaxe. O bloqueio de observação do navegador continua a impedir uma conclusão sobre fluidez, geometria final ou artefactos visuais na aplicação em execução.
