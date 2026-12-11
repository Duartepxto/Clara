---
name: Clara
description: A Windows workspace for monitoring the PC, investigating signals and reviewing actions.
colors:
  accent: "#006bd7"
  accent-hover: "#005bb8"
  accent-soft: "#e3effc"
  dark-accent: "#0b63cc"
  dark-accent-soft: "#182e4a"
  dark-accent-ink: "#80beff"
  bg: "#f2f2f6"
  sidebar: "#fafafd"
  paper: "#ffffff"
  surface: "#f5f5f8"
  surface-hover: "#ebebf1"
  line: "#dddde5"
  text: "#1d1d1f"
  muted: "#5c5c63"
  dark-bg: "#0b0b0f"
  dark-sidebar: "#141419"
  dark-paper: "#16161c"
  dark-surface: "#1e1e26"
  dark-surface-hover: "#282832"
  dark-line: "#33333d"
  dark-text: "#f5f5f7"
  dark-muted: "#a4a4ae"
  green: "#13783a"
  amber: "#8f5400"
  red: "#c1271e"
  dark-green: "#4ade80"
  dark-amber: "#fbbf4a"
  dark-red: "#ff7b72"
  metric-cpu: "#0a84ff"
  metric-memory: "#7c5cf0"
  metric-gpu: "#2ea66a"
  metric-disk: "#f08a0a"
  metric-network: "#12a9bd"
  metric-uptime: "#7a7a86"
  pulse: "#111114"
  pulse-muted: "#b1b1bd"
  pulse-accent: "#8dc4ff"
typography:
  body:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "14px"
    lineHeight: 1.45
  headline:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-.03em"
  title:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 650
  label:
    fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "20px"
  measurement:
    fontFamily: "Inter, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-.03em"
rounded:
  chip: "8px"
  metric-icon: "9px"
  control: "10px"
  navigation: "11px"
  panel: "20px"
  drawer: "24px"
  pulse: "26px"
spacing:
  gap: "16px"
  gutter: "28px"
  button-padding: "8px 14px"
  input-padding: "9px 11px"
  nav-padding: "9px 11px"
  metric-padding: "16px 18px 0"
  panel-padding: "16px 18px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "{spacing.button-padding}"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "{spacing.button-padding}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "{spacing.input-padding}"
  navigation-active:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-hover}"
    typography: "{typography.label}"
    rounded: "{rounded.navigation}"
    padding: "{spacing.nav-padding}"
  metric:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "{spacing.metric-padding}"
  panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-padding}"
  pulse:
    backgroundColor: "{colors.pulse}"
    textColor: "{colors.dark-text}"
    rounded: "{rounded.pulse}"
    width: "240px"
    height: "40px"
  assistant:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.text}"
    rounded: "{rounded.drawer}"
    width: "440px"
---

# Design System: Clara

## Overview

The user-supplied Clara prototype guides the Windows desktop workspace. A lavender canvas, graphite dark mode, blue controls and compact Inter typography frame a workflow from the current state of the PC to the evidence and actions behind it.

`index.html` loads `handoff.css` last. Use it as the authority for the desktop shell and the surfaces it overrides. Earlier stylesheets supply inherited rules and specialist workspace geometry. This document records source values and authored behavior. Renderer appearance and visual acceptance remain unverified.

**Key Characteristics**

- Labelled navigation with compact icons and a thin workspace title bar.
- Six live Windows measurements with a separate Recursos workspace.
- Light lavender and dark graphite materials with a dedicated dark Pulse capsule.
- Dimensional storage and folder objects in their task views.

## Colors

Blue marks default actions and selected navigation. The persisted `ink` accent has dedicated light and dark states. Appearance settings also retain Graphite, Sage, Terracotta, Iris and Ocean. Use the existing accent, soft and ink variables together for interactive states.

The canvas, rail and panel each have a light and dark surface. Use the matching text, muted, divider and hover colors in each theme. Green, amber and red indicate status. Metric icons and traces have stable colors for CPU, memory, GPU, disk, network and uptime. Keep the text labels with those colors.

Pulse uses its own dark surface, muted copy and pale blue progress in both themes. Theme-aware workspace accents still apply to the rest of the interface.

## Typography

Inter is the desktop shell and telemetry family. The variable font ships locally in `assets/fonts/InterVariable.woff2`. Numeric comparisons use tabular figures. Earlier Manrope remains in some inherited specialist rules.

Page titles and overview readings are 30px. Overview panel headings are 15.5px, navigation uses 14px, and metric labels and details use 13px and 12.5px. At the narrow content breakpoint, page titles use 26px.

## Layout

Clara is a resizable Windows desktop application. The native window targets a 720 × 500 minimum where the display work area permits. The 236px sidebar becomes a 68px icon rail at 860px. Accessible names carry the labels in the narrow rail.

The 58px title bar holds the breadcrumb, search and Assistente. Native chrome reserves room for Windows caption controls. Main content is capped at 1236px with 28px horizontal gutters, narrowing to 16px at 860px. Panels generally use a 16px gap.

Visão geral places six metric tiles directly below the page heading. Measured series extend to the bottom of their tile. Processes sit beside attention and PC details. The lower panels stack at 1100px and the metrics use two columns at 860px. Recursos uses one selectable large chart next to current readings and retains the full process table and Arranque view.

Otimizar displays the four available readings with direct links to their workspaces. Profiles and diagnostic symptoms use visible selection tiles with a single selected state. As minhas apps places the observation status and consent controls before the inventory.

## Elevation & Depth

Use a one-pixel divider and a soft, theme-specific shadow on metric and content panels. Active sidebar rows use tonal fill. The floating assistant and Pulse use stronger surface separation. Inherited storage and folder objects retain depth that identifies the object or selection.

Metric and volume hover uses a 2px lift. Reduced motion removes these transforms and suppresses CSS animations and transitions through the system preference or Clara's motion setting. Keep operation state legible when the indeterminate Pulse ring is static.

## Shapes

Buttons and inputs use 10px corners and navigation uses 11px. Data panels and dialogs use 20px. The assistant uses 24px, as does expanded Pulse. The collapsed Pulse capsule uses 26px. Small chart icons and segmented tabs use tighter radii.

## Components

### Controls and navigation

Primary actions use the accent with white text. Secondary actions use a paper surface and divider. Inputs use the subdued surface. Shared keyboard focus is a 2px accent outline with a 3px offset. Use the scoped light-blue focus treatment inside Pulse.

Pair 17px icons with visible sidebar labels at standard widths. Place Assistente immediately below the primary routes and keep History, Settings and quick actions at the bottom. Use segmented controls for views within a workspace.

### Metrics and working panels

Local Visão geral tiles open the corresponding Recursos metric. Show Processador, Memória, GPU, Disco ativo, Rede and Tempo ligado from the Windows telemetry path. Uptime has a reading and supporting label. The other tiles use sampled history. Expanded charts provide pointer and keyboard inspection. Keep missing or stale counters explicit and preserve gaps in sampled histories.

The processes preview leads to the full, searchable and sortable list in Recursos. Arranque provides the startup inventory. Storage tiles use measured volume data and link to volume details and the space map. Keep dimensional folders in followed-folder views and contextual evidence alongside the action it supports.

### Pulse and assistant

Pulse appears on request or during an operation. Center its 240px collapsed capsule over the workspace, with a 370px expanded width capped to available space. It moves below the title bar at 1150px viewport width. Display the actual phase, measured progress or indeterminate state. Expanded details expose the real task, source when available, cancellation or the relevant result route.

Assistente is a 440px right-side drawer with an overlay and a viewport cap. The header identifies the current area. Separate views show the question draft and saved cases. Evidence selection and review precede copying or export. Keyboard focus stays inside the drawer while it is open and returns to the opener when it closes.

Definições presents appearance, local data and assistant preferences in compact rows. Available changes have an inline control or a direct link to the workspace that owns them. Histórico uses a single expandable list for copies, with links to optimization history, WinGet installations and assistant cases.

## Do's and Don'ts

- **Do** use the labelled desktop rail, workspace breadcrumb and task controls where they are needed.
- **Do** preserve keyboard focus, readable operation states and reduced-motion behavior.
- **Do** keep Windows measurements and operation results distinct from demonstration data.
- **Don't** fill gaps in telemetry with sample values or infer a healthy state from an unavailable reading.
- **Don't** imply connected AI or automatic repair in the assistant.
