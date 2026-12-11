# Clara

<!-- impeccable:product-schema 1 -->

## Direção atual

A Clara ajuda a resolver problemas no Windows, avaliar desempenho, rever espaço e reinstalar aplicações. O mapa de armazenamento, o design desktop e o Pulse continuam a servir essas tarefas. As minhas apps reúne inventário, revisão de espaço e perfis WinGet portáteis. O diagnóstico parte do sintoma e reúne evidência e próximos passos para diferentes aplicações e dispositivos. A Biblioteca e as cópias de ficheiros pessoais pertencem ao percurso anterior. Consultar [o roadmap atual](docs/ROADMAP.md).


## Platform
Windows desktop application, current source version 0.20.0. Electron uses a local secure custom protocol, with a loopback browser preview and an explicitly synthetic demonstration workspace alongside real functions.

There is no mobile product or mobile design target. Support resizable PC windows, keyboard input and Windows display scaling. On 17 October the user paused visual implementation to research professional desktop references, organize the application and explore a Codex assistant for diagnostics and guided fixes. See DESIGN-RESEARCH.md for the proposed information architecture and research; the research remains the roadmap and the implemented subset is recorded below.

The subsequent instruction to apply the research produced the 0.8 desktop organization: six primary areas, task tabs, real volume capacity views, tracked-folder collection/search, diagnostic reference comparison and an optional assistant draft pane. The pane has no live Codex connection or inference; automated fixes, process termination, startup editing and live AI remain future capabilities. Native packaging and read-only process/startup inventories arrived in 0.9. ARCHITECTURE.md records the current module boundaries.

## Stack
Plain HTML, CSS and JavaScript modules, Node 24 local server, fixed Windows PowerShell queries for diagnostics/inventory/monitoring/investigation, Node filesystem/crypto for explicitly requested copies, and a reviewed WinGet package queue. No frontend dependencies. Electron desktop packaging uses electron-builder with an authored SVG/PNG/ICO identity. Reinstallation of Windows is not automated.

## Users
A Portuguese Windows user with many software projects and irreplaceable personal cycling videos and clips, preparing reinstalls and maintaining the computer day to day.

## Product Purpose
Understand the PC, protect selected folders, export an application inventory and prepare a careful reinstall.

## Capabilities and Constraints
The local workspace offers diagnostic snapshots, automatic resource monitoring, registry app inventory, measured hierarchical storage maps and reviewed verified copies. Copies require sources and destination on different physical disks; fresh exclusive destination folders, SHA-256 comparison, changed-source detection, no overwrite/deletion, partial status on interruption and destination manifest. Formatar provides before/after phases, a read-only paginated file browser, individual file/folder selection, reviewed sequential copies and a portable JSON plan saved on another physical disk. The plan contains inventory, recognised WinGet IDs and completed-copy references, never file contents. Import validates the plan and supports drive-letter relocation. File recovery prepares a fresh reviewed copy through Protection; it does not overwrite existing folders or automatically reconstruct all original paths.

Package recovery explicitly reviews up to 20 recognised WinGet IDs per batch and requests the latest available versions in the chosen catalog. Already installed packages are not upgraded, licences are not automatically accepted, and installers may require interaction. Unsupported applications need manual recovery; full application/environment recovery is not claimed. No full physical copy/restore cycle has been exercised in this delivery. No native destructive cleanup, process termination, startup modification, formatting or Windows reset. The recovery control opens Windows settings only. Real reports stay local; history in Electron userData/data (preview: .clara-data) is excluded from artifacts. Completed-copy references have a separate index from the bounded operation history. Folder scans have bounded traversal and explicit partial results; full SpaceSniffer parity is not claimed.

Diagnostics queries boot/degradation events, sampled recent application/system events, startup entries, vendor-supported storage reliability counters and previous Windows memory-test results. It can open Windows Memory Diagnostic and Reliability Monitor through fixed tools, without automatically scheduling a test, reboot, repair or stress test. ETW/WPR remains linked guidance, not autonomous capture. Unavailable logs/readings remain explicit and do not establish a healthy state.

## Brand Commitments

Em 22 outubro 2026 o utilizador autorizou a implementação do plano de 21 outubro, substituindo a pausa anterior de planeamento. A fonte 0.20.0 aplica interação direta ao conteúdo: origem/conteúdo/destino/revisão em Proteção, arquivo interativo em Formatar, histórico medido de arranque em Diagnóstico e volumes/mapa em Armazenamento. O utilizador rejeitou o escudo gigante, formulário genérico desligado da tarefa e Pulse concluído sobre o cabeçalho. Biblioteca, Aplicações, Histórico, Definições e Otimizar têm detalhes específicos; preservam-se pastas dimensionais, gráficos reais e navegação pequena com nomes. O relato anterior de falha no mapa e a ausência de observação atual impedem tratá-lo como visualmente validado. [NEXT-SESSION.md](docs/historico/NEXT-SESSION.md) é o plano histórico de origem.

Orbit foi identificado como `DragonQLF/orbit` e consultado por Git autenticado num clone temporário sem checkout, em `2d3df51e8f386b4462c204f01ad0c07d75a8de91`. A adaptação foi conceptual: objetos e detalhe no espaço da tarefa. Nenhum código ou asset foi copiado ou executado; nenhum renderer da referência foi observado.
Craft and Fey are the user-selected quality and organisation references for the current redesign. The user rejected the first implementation as over-divided, too dependent on buttons and explanatory text, with unsatisfying typography. They explicitly prefer small icons with text beside them. The latest correction removes redundant top navigation and unnecessary enclosing cards: the sidebar owns navigation and search; the content owns its task actions. Light paper and graphite dark surfaces use cobalt by default with persistent accent alternatives. Manrope is the UI family; Inter is reserved for measurements. This supersedes the 20 October Coral/lilac world, preserved only in historical records. Portuguese interface. Clara remains a provisional authored name. Preserve dimensional folder objects, real interactive used/free volume charts and the accessible category-map demonstration; do not flatten them away. Pulse shares the active app material and accent, stays hidden at rest, opens on request and appears compactly for operations. No visual acceptance is established for this revision.

## Product Principles
Show actions and consequences. Preserve originals. Distinguish confirmed, partial and unavailable states. Never turn missing diagnostic data into a healthy result. Keep real and synthetic data separate. A checklist and storage health status never certify that formatting is safe. Prefer contextual controls and lists to dashboard card grids.

## Evidence on Hand
User rejected screenshot copying and requested original PC-relevant Pulse, compact icon rail, then a coherent color system, more character and diagnostics to start actual use. Local diagnostic executed through the interface with actual Windows readings on 17 October 2026. No personal file copy executed. User explicitly values the original interactive folder objects and charts; their removal was an unwanted regression. The Pulse is inside the app; OS-wide positioning/global shortcuts remain future work.

## Desktop refinement 0.10.0

Historical record.
19 October 2026: requested denser useful content, motion across control details and compatibility with PC window resolutions. Preserve the established world, add actual snapshot CPU/memory/uptime and persistent shelf/list choice. No phone product. Renderer captures observed at 720, 1024, 1366 and 1920 CSS pixels; native visual QA remains outside observed evidence.


## Implementação 0.16.0 · 21 outubro 2026

Registo histórico.

O utilizador confirmou que preparação após formatar, gestão de aplicações e organização de ficheiros/cópias são todas prioritárias. Novo centro de otimização reúne leituras reais e análise limitada de metadados em os.tmpdir(), sem eliminação. Abre ferramentas Windows através de um conjunto fixo de ms-settings. Os planos de recomeço exportam/importam caminhos, nomes de aplicações e IDs reconhecidos pelo WinGet, nunca os próprios ficheiros. Importar é revisto; nomes existentes são preservados. Recuperação de pacotes selecionados é implementada por fila WinGet com IDs exatos, sem atualização de apps já instaladas nem aceitação automática de licenças; instalações reais não foram executadas no desenvolvimento. Pastas podem ser abertas, renomeadas na biblioteca, retiradas e repostas; o histórico de cópias é preservado e caminhos retirados ficam ocultos desse histórico até reposição.

Limites anteriores sobre instalação automática aplicam-se às versões anteriores; a 0.16 implementa apenas a recuperação explícita de pacotes WinGet reconhecidos. Cópias e conteúdos continuam a precisar de verificação independente antes de uma formatação; não houve ensaio de formatação/recuperação física nesta entrega. O assistente continua sem integração com um modelo.

## Evidence · 0.19.0 · 22 October 2026

Source syntax success was reported. A real investigation returned 23 application events, two disk reliability objects and an explicit unavailable boot-performance log for this account; no measured boot time was established. The file browser read project-asset metadata and a project-font scan was started through the real API. No personal files were copied, packages installed, Windows reset performed or hardware tests scheduled during implementation.

The fresh finish review identified six material source defects; the verdict records 6/6 fixed at source level only. One mechanical detector pass ran in degraded regex mode because parsers were missing, exited 1, and warned about Inter and sizes/radii outside the older documented ramp. It is not a clean audit. Browser renderer/security restrictions persist: no current screenshots, visual approval or DPI/keyboard/motion verification. These records establish source work and limited API observations, not aesthetic success, full functional approval or completed physical recovery. Packaging must use the final source.


## Direct workspaces · 0.20.0

Operate, Windows desktop only, code-led; direction contract `.impeccable/direct-workspaces-20261022.md`, seed `clara-direct-workspaces-20261022`. Local content comes from followed folders, filesystem metadata, Windows software inventory, real copy records and measured samples. Folder/disk objects select paths; contextual details remain beside the content. No invented local folders, health scores or measurements. Source-level focus restoration, list keyboard navigation, pagination and persistence warnings are implemented; runtime interaction and visual acceptance remain unverified. Existing copy, recovery, WinGet, assistant and Windows-tool limitations above continue to apply.
