---
name: Clara Workbench
description: A personal Windows workbench with a lilac porcelain ground, plum ink and coral actions.
colors:
  bg: "#eeedf4"
  sidebar: "#e2dfe9"
  surface: "#e9e6ef"
  surface-hover: "#dfdbe8"
  stage: "#f4f1f6"
  text: "#302a3c"
  muted: "#696171"
  line: "#d9d3e1"
  desk-paper: "#fdfbff"
  accent: "#b94a38"
  accent-hover: "#9d392b"
  accent-soft: "#f9e8e0"
  accent-light: "#f4b4a0"
  accent-ink: "#7a2f24"
  iris: "#6650ba"
  ocean: "#286878"
  dark-bg: "#1d1a24"
  dark-sidebar: "#292430"
  dark-surface: "#312b39"
  dark-stage: "#282230"
  dark-text: "#f1eaf5"
  dark-muted: "#b9afc2"
  dark-line: "#453b4e"
  dark-desk-paper: "#26212e"
typography:
  family: '"Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif'
  headline: "28–38px / 1.15 / 600"
  body: "12–13px / 1.8"
  label: "10–11px / 1.6"
---

# Clara Workbench · 0.15.0

The user explicitly requested a different colour system, layout, elements and motion. This replaces the 0.14 warm sage world. The previous record is preserved at `.impeccable/design-before-workbench.md`; it is historical context, not the current visual authority.

## Concept and first viewport

A creative desktop workstation: a compact fixed rail holds navigation; a resource strip precedes a single continuous disk instrument. The radial visualization sits in a lilac recess on the left, with selected-volume controls, three capacity facts and the primary reading action on the right. Three actions form one horizontal band below the instrument. Dimensional folder objects occupy an open shelf under it. This changes the previous side-by-side action-card composition.

The content uses a 1440 px maximum measure. The rail capsules fit their controls and leave free space outside them. PC window layouts preserve the rail and use reduced gaps at 960/670 px of content width; this is not a phone product. The native toolbar keeps its control reservation.

## Materials across the app

Lilac porcelain is the background; white tinted paper holds working areas; plum ink establishes type and dividers. Coral provides the default action family. Iris and Ocean are real persistent appearance preferences, available in Settings and applied to charts, controls and Pulse. All three support light/dark mode. The logo's geometry remains, with coral and lilac replacing green; SVG, PNG and ICO are built together.

Storage uses the same instrument material, tables use an attached tinted header, resource readings use calibrated bars, diagnostics use disclosure rows, and backup uses connected source/destination fields. Settings are compact grouped sections. The assistant is an inset panel beneath the titlebar, with contextual evidence and a local draft composer. It is not connected to an AI service.

## Motion and interaction

Keep the circular theme transition (680 ms), measurement interpolation (780 ms), keyed meter updates (650 ms) and interruptible selection markers. Instrument surfaces enter as a short sequence, with stagger capped at 195 ms; folder papers and faces respond to pointer, focus and selection. A selected folder stays open while its detail is visible. The assistant reorganizes the workbench through FLIP (420 ms) and opens its own content in stages. No synthetic readings or continuous ambient loops are introduced. Reduced motion, hidden windows and interrupted transitions retain final data.

## Direction evidence

Seven grounded candidates were considered: editing desk, field notebook, cartographic inspector, creative workstation, archive shelf, hardware instrument, studio transport panel. Candidate 4 was assigned by seed a3dbbb69. The source sequence supplied by the user remains the movement reference. Monochrome data notation was declined for audience identification and daily clarity, retaining its density discipline; dance notation was declined for unfamiliar topology, retaining temporal precision; wayfinding was declined for overwhelming hierarchy, retaining visible next actions. These are discipline goals, not borrowed decorative motifs.

## Verification scope

Syntax checks and a source finish review are the available evidence. Browser policy previously blocked observation of the local preview; no renderer screenshot, animation smoothness or native visual sign-off is claimed for this redesign. Button and body colour contrast was calculated; the dark Coral primary was adjusted to keep white labels above 4.5:1.


## 0.16.0 — Tipografia, continuidade e manutenção real

A investigação em DESIGN-RESEARCH.md passa a orientar a leitura e o comportamento, preservando a identidade Workbench. A tipografia usa Segoe UI Variable Text/Display e optical sizing, com fallback Segoe UI; corpo 14 px, legendas 12 px e títulos 20/28/32 px. Rail de ícones (72 px, 64 px em janelas menores), rótulos ARIA e tooltip acessível por foco e ponteiro. Sete áreas cabem também na regra compacta de 500 px de altura.

Separação de responsabilidades: workbench.css contém materiais, composição e tipografia; motion.css e motion.js contêm movimento. A primeira visita usa montagem breve, as visitas seguintes usam 300 ms e até 54 ms de desfasamento. Valores conhecidos são recordados por vista para evitar recomeçar contagens. O cabeçalho nativo usa as mesmas cores do fundo.

Otimizar é uma superfície de operação: introdução com estado da análise, quatro linhas de evidência e vistas de temporários, processos/arranque e ferramentas do Windows. Não há pontuação de saúde. Exportar/importar o plano de recomeço é separado de copiar ficheiros e de instalar aplicações. A lista WinGet é selecionada e revista antes de iniciar. Cada item mostra o resultado; parar termina a aplicação atual e não começa a seguinte. Na biblioteca, retirar um caminho é reversível e não remove ficheiros.

Validação disponível: revisão de código e dez testes isolados. A política do navegador continua a impedir observação do renderer; não há aprovação visual, de fluidez ou de instalação real de programas nesta entrega.
