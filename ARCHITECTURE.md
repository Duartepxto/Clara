# Clara desktop — estrutura aplicada

## Âmbito

Aplicação desktop Windows Electron com pré-visualização por loopback. Não é uma aplicação móvel. A interface usa uma janela com largura mínima de conteúdo de 940 px (janela de 960 px com espaço para a barra de scroll); tamanhos reduzidos de janela e escala do Windows pertencem ao trabalho desktop. Distribuição x64 portátil e NSIS, com ícone ICO próprio; runtime incluído, sem assinatura digital nesta entrega.

## Navegação

`workspace-model.js` define o menu, as rotas de cada área e os separadores. As rotas antigas continuam a funcionar:

| Área | Rotas | Vistas |
| --- | --- | --- |
| Visão geral | overview | Estado, métricas, processos |
| Otimizar tudo | care | Percurso guiado |
| Limpeza | clean | Categorias, limpeza com administrador |
| Disco | storage, files | Mapa, Os maiores, Repetidos, Volumes |
| Apps | apps, updates | Instaladas, Atualizações, Guardadas, Pastas soltas |
| Recursos | resources | CPU, memória, GPU, discos, rede |
| Ferramentas | cleanup, diagnostics | Arranque, perfis, drivers, estabilidade, investigação |

Histórico, Definições, Assistente e Ações rápidas são acessos globais.

## Serviços de cuidado (0.28)

Cada serviço segue o mesmo ciclo: rever, confirmar numa janela nativa, aplicar e registar. As pastas e os comandos são fixos no código; um pedido da interface só escolhe identificadores.

- `clean-engine.mjs` e `admin-clean.mjs`: limpeza do utilizador e limpeza elevada, com um processo separado só para esta.
- `personal-files.mjs`, `hash-worker.mjs`: ficheiros maiores e repetidos, sempre para a Reciclagem.
- `disk.mjs`, `disk-reader.mjs`: leitura do disco inteiro.
- `windows-care.mjs`: estado do PC, atualizações WinGet e fecho de apps.
- `uninstall-service.mjs`: desinstalador da própria app e procura de restos.
- `companion.mjs`, `electron/companion-window.cjs`: definições, tabuleiro, verificação semanal e janela do widget. `widget-view.js` desenha o widget e a pré-visualização; `scripts/windows-widget.ps1` prende a janela ao ambiente de trabalho.
- `updater.mjs`: última release do GitHub, tamanho e SHA-256 confirmados antes de abrir o instalador.

As secções seguintes descrevem a base 0.9 e continuam como registo histórico.

## Responsabilidades dos módulos

- `app.js`: composição, estado da demonstração, eventos gerais, integração dos módulos.
- `workspace-model.js`: informação de navegação, rótulos e redução do contexto disponível ao assistente.
- `desktop.js`: janela desktop, separadores, vistas de recursos, investigação e comparação, filtros da biblioteca e ponto de entrada das definições do assistente.
- `assistant.js`: painel lateral, sugestões e rascunho local. Não faz inferência nem executa comandos.
- `local.js`: estado das leituras reais, inventário, pastas acompanhadas, cópias e API local; compõe as vistas reais de armazenamento e biblioteca.
- `experience.js`: objetos de pasta partilhados e explorador/percursos de demonstração.
- `notch.js`: ações rápidas e acompanhamento das operações; sem presença permanente em repouso.
- `local-api.mjs` e `scripts/windows-read.ps1`: consultas locais fixas e controlo dos pedidos ao Windows.
- `backup-engine.mjs`: plano, cópia, verificação, manifesto e cancelamento.
- `server.mjs`: servidor loopback, cabeçalhos e lista explícita de ficheiros públicos.

O último ficheiro da cascata é `desktop.css`; fornece as regras da janela desktop e do assistente. As camadas anteriores continuam a servir os componentes e a demonstração. A consolidação completa das regras históricas ainda está pendente; esta entrega separa as responsabilidades novas sem reescrever os motores existentes.

## Dados e estado

- Leituras e inventário: memória da sessão, com momento da captura visível.
- Referência de diagnóstico: cópia em memória guardada explicitamente pelo utilizador, comparável com a leitura seguinte.
- Pastas acompanhadas: nome, caminho e tipo em localStorage. Não movem ficheiros nem confirmam a existência/conteúdo até à operação real de cópia.
- Rascunho do assistente: guardado apenas quando se clica Guardar. Não é enviado a um modelo.
- Preferências e checklist: localStorage.
- Histórico de cópias: `.clara-data/backups.json`; excluído do pacote.

O diagnóstico diferencia leituras normais, alertas e indisponíveis. A comparação de duas leituras não certifica uma correção. O estado de cópia deriva de execuções concluídas pela Clara; os ficheiros da origem podem ter mudado entretanto.

## Estado funcional

Implementado: navegação das seis áreas, separadores, gráfico usado/livre e mapa proporcional de volumes, detalhes físicos disponíveis, coleção de pastas com detalhe e preparação de cópia, pesquisa/filtro de pastas, inventário, leituras e exportações, preparação manual de reinstalação, guarda/comparação de referências de diagnóstico, painel e rascunho do assistente.

Por implementar: árvore real de pastas e categorias, processos/arranque reais, limpeza e instalação reais, recuperação automática, inferência Codex, anexos de capturas e execução de planos de correção. Estas superfícies não apresentam execuções fictícias como reais. O separador Investigar prepara perguntas; não aplica reparações.

O motor real de cópias continua a ser uma primeira implementação sem ciclo completo de cópia/recuperação exercitado nesta entrega. Nenhuma operação nos ficheiros pessoais foi iniciada no trabalho visual.

## Extensão para Codex

O futuro adapter deve consumir contexto explícito e publicar eventos de conversa/aprovação separados de `Operation`. A UI atual não inicia processos Codex, não faz login, não transmite ficheiros e não pressupõe credenciais. O diagnóstico e as cópias permanecem disponíveis sem essa ligação.

As referências e a proposta original estão em DESIGN-RESEARCH.md. A aplicação neste protótipo concretiza a organização e as superfícies desktop; não conclui o plano de integração nativa ou IA.


## Camada desktop 0.9

- `electron/main.cjs`: esquema seguro `clara://app/`, allowlist de recursos, adaptação para a API local, janela única e controlos nativos do Windows. Renderer sandbox/contextIsolation, sem Node, permissões negadas e navegação externa limitada.
- `electron/preload.cjs` e `native-ui.js`: ponte estreita para escolher pasta, revelar caminho existente no Explorador e sincronizar tema. IPC valida o frame principal e a origem.
- `storage-engine.mjs`: uma análise de metadados em curso; limite 120000 entradas/90 segundos/32 níveis. Não segue junções. Árvore de apresentação limitada a 6000 nós e 60 filhos por pasta, com restantes bytes agrupados. Tamanhos lógicos, não espaço físico alocado. `storage-view.js` mostra navegação e distribuição real.
- `scripts/windows-read.ps1`: consultas fixas adicionais de processos e Win32_StartupCommand. Não termina processos nem altera arranque.
- `assets/clara-mark.svg` e `clara-icon.svg`: identidade vetorial própria. `scripts/build-icons.mjs` gera PNG e ICO via sharp; electron-builder empacota NSIS/portátil em `release/desktop`.
- Dados nativos em `app.getPath('userData')/data`; localStorage da aplicação separado do browser. O modo portátil refere-se à distribuição num EXE, não a guardar preferências junto do EXE. Sem migração automática dos dados da pré-visualização.

## Refinamento da interface 0.9.1
A composição do Resumo em local.js agrupa atlas e ações em clara-overview-top, com a coleção a seguir. native.css contém a camada atelier partilhada entre o renderer Electron e a pré-visualização. desktop.js assinala data-page para estilos específicos da rota. Paleta dos controlos nativos alinhada com a nova base clara/escura. Distribuição em release/atelier; backend de leituras/cópias preservado.


## Camada de movimento 0.10.0
`motion.js` centraliza animações WAAPI canceláveis, continuidade de seleção, atualização de valores, abertura do assistente e inclinação das pastas. `motion.css` é a última camada do cascade: densidade, container queries e janelas de PC. Sem nova dependência. Movimento é cancelado com document.hidden, preferência do sistema ou opção local. `local.js` compõe a faixa de recursos a partir do relatório existente, sem polling; `desktop.js` guarda a vista de Biblioteca. Electron dimensiona a primeira janela a partir de screen.getPrimaryDisplay().workArea.

## Continuidade 0.11.0
Render permanece síncrono. motion.beforeRender(route) guarda geometria e uma cópia visual inerte da página anterior apenas para mudanças de área; a cópia perde IDs, ignora eventos e é eliminada ao concluir/cancelar. motion.afterRender anima a nova página, seleções, FLIP de pastas e proporções do SVG a partir de data-ratio/data-drive. Tween termina no valor final em interrupções; leituras escritas permanecem finais. Sem dependência nova, polling ou operações de sistema adicionais.


## Módulos 0.16.0

- maintenance-engine.mjs: inspeção só de metadados, por defeito os.tmpdir(), corte de sete dias, limites de entradas/tempo/profundidade, ligações excluídas; root só é injetável nos testes, nunca através do pedido HTTP.
- optimization.js / optimization-model.js: UI e interpretação explícita de leituras; sem score de saúde. API agrega diagnostics/processes/startup e temporários, com falhas parciais.
- environment-profile.js: schema revisto de perfis, IDs WinGet validados, união de pastas sem substituir nomes, filtragem de caminhos retirados do histórico.
- package-service.mjs: exportação WinGet para dataDir privado; instalação sequencial de IDs exatos no catálogo winget, máximo 20, sem shell e sem flags accept-agreements. Parar é após o instalador atual. Runner injetável só para testes; o endpoint não aceita executáveis, comandos ou flags.
- local.js: confirmação de importação, exportação e fallback sem WinGet, comparação de nomes, seleção/revisão das instalações, polling de estado; metadados de pastas e reposição.
- workbench.css: sistema visual separado das regras de movimento. Todos os novos módulos frontend e CSS estão nas allowlists de Electron e do preview. Os motores mjs são só backend.
- scripts/test-maintenance.mjs: dez testes com fixtures descartáveis dentro do projeto e WinGet simulado. Nenhuma instalação ou limpeza real.

## Camada Craft + Fey 0.17.0

`index.html` carrega `workbench.css` depois de `motion.css`; as últimas regras da cascata definem Manrope local para UI, Inter local para medições, materiais papel/grafite e sidebar com nomes (184/164px). `desktop.js` coloca pesquisa e atalhos na sidebar, esconde a toolbar no browser local e reduz a nativa a caption/drag strip de 46px. A pesquisa local filtra ações e pastas acompanhadas, com navegação por teclado. O modo demo conserva o seu shell separado. O resumo não tem cartão envolvente; recursos passam a três colunas abaixo de 860px de conteúdo e o instrumento empilha abaixo de 450px. São regras implementadas, sem observação do renderer nesta correção.

`local.js` mantém seis acentos persistidos e pede um diagnóstico só de consulta na entrada inicial local; demo → local pede-o quando ainda não há relatório nem ação ocupada. Não inicia scan de pastas, limpeza, instalação ou monitorização contínua. `motion.js` conserva WAAPI cancelável, dados finais em interrupções e redução de movimento, com entradas de título 280/180ms e superfícies 380/240ms. A saída de página recorta no topo efetivo do conteúdo (0px no browser, 46px nativamente). Não há nova integração de IA nem eliminação nativa de temporários. DESIGN.md e .impeccable/design.json registam a fonte atual; aceitação visual e fluidez permanecem pendentes.

## Monitorização e mapa de espaço · 0.18

`telemetry-service.mjs` fornece `/api/telemetry` através da mesma autenticação local. CPU por diferença dos tempos de os.cpus, memória física e uptime via Node. Um único PowerShell persistente (`scripts/windows-monitor.ps1`, também descompactado no pacote) lê processos por intervalo, contadores CIM de GPU, disco e rede. GPU agrega processos por motor/adaptador e usa o motor mais ocupado, sem somar motores independentes. Os identificadores internos não são apresentados como correspondência com os números de GPU do Gestor de Tarefas. Erros/contadores ausentes permanecem indisponíveis. Sem procura do cliente por 12 segundos o leitor termina; também verifica a existência do processo pai.

`live-monitor.js` mantém até 60 amostras na memória da janela e atualiza valores, gráficos e tabela sem renderizar novamente toda a aplicação. Pesquisa/ordenação de processos são locais; CPU é normalizada pela capacidade total dos processadores lógicos. Não persiste a lista nem o histórico. Suspende polling em documento oculto, demonstração ou pausa manual. O diagnóstico continua a ser um relatório pontual independente.

`treemap.js` calcula um treemap squarified do resultado real de storage-engine. Renderiza até três níveis simultâneos com orçamento de detalhe; mantém as áreas de todos os irmãos e representa bytes agrupados explicitamente. Zoom usa a árvore medida existente. Seleção substitui apenas o inspector para preservar o alvo de duplo clique. O realce por nome/extensão altera opacidade, sem falsificar áreas. Mantêm-se os limites e exclusões do scanner, radial e lista alternativa.
## Formatar e investigação · 0.19

`restart.js` é dono da página Formatar, com fases antes/depois, seleção e revisão de cópias em fila. Usa a API de cópias existente; o motor agora aceita ficheiros individuais além de pastas. A fila volta a conferir o pedido de paragem depois de preparar e depois de iniciar cada trabalho. A aplicação não formata discos: apenas abre a página de recuperação do Windows por pedido. Recuperar ficheiros encaminha para uma cópia nova em Proteção, não substitui automaticamente os caminhos originais.

`reinstall-service.mjs` fornece navegação local paginada, validação do JSON clara-restart v2, gravação exclusiva do plano noutro disco físico e localização de cópias. O plano contém um ambiente v1 compatível, seleção e referências a cópias concluídas. Referências relativas à pasta e ao volume permitem trocar a letra do HDD; outros discos não são remapeados implicitamente. Ficheiro final limitado a 1 MiB, envelope HTTP/bridge a 2 MiB para estas rotas. Pedidos acumulam buffers antes de descodificar UTF-8, preservando nomes portugueses entre segmentos de rede.

`local-api.mjs` mantém verified-copies.json separado do histórico limitado a 100 eventos: guarda a última cópia concluída por origem. Planos usam esse índice, não o histórico de atividade. O import não executa código nem instala aplicações. A recuperação WinGet exige seleção e revisão e partilha o estado operacional/Pulse com o resto da app.

`boot-investigation.js` apresenta os dados de windows-investigate.ps1: eventos de arranque/degradação, erros recentes filtrados, entradas de arranque, contadores de fiabilidade expostos pelo controlador e resultados anteriores do diagnóstico de memória. Ferramentas nativas abertas por lista fixa: mdsched.exe sem parâmetros e perfmon.exe /rel. Não agendar testes nem reiniciar automaticamente. Captura ETW/WPR não implementada.

`page-scenes.js` e `pages.css` acrescentam composições por tarefa à base Craft/Fey: escudo com estados reais, objetos de volumes, biblioteca, aplicações, histórico e definições. `restart.js` possui o objeto mala e `boot-investigation.js` o histórico de arranque. Estes módulos estão nas listas explícitas de recursos HTTP e do protocolo Electron. A observação visual continua por demonstrar.


## Interações diretas · 0.20

- `protection-desk.js`: origem/destino como objetos, navegador inline paginado, pastas acompanhadas arrastáveis, conteúdo e revisão. Usa o draft/job e API de `local.js`; não cria um segundo motor de cópia. Conclusão é associada à origem e destino atuais e apresenta falhas de persistência.
- `library-inspector.js`: navegação paginada dos metadados reais da pasta acompanhada, pesquisa nas entradas carregadas, seleção/detalhe e ações contextuais. Serial de pedidos e reposição de foco após leitura.
- `app-catalog.js`: inventário registado no Windows, pesquisa, filtro/agrupamento por editor e detalhe; não executa instaladores.
- `history-explorer.js`: filtros e pesquisa de registos reais com detalhe expansível da cópia e caminhos.
- `workspace-input.js`: setas/Home/End nas listas nativas de botões, preservando Tab.
- `interactions.css`: último stylesheet de tarefas, depois de `pages.css`; grelhas, objetos, listas, miniatura de temas, detalhe de amostras, seleção de boot e Pulse no canto inferior.
- `page-scenes.js`, `optimization.js`, `live-monitor.js`, `boot-investigation.js` e `notch.js`: comparação de aparência por range, seleção de evidência, inspeção de amostras, arranque selecionado e recolha temporizada das tarefas terminadas. `local.js` integra os módulos com o estado existente.

O plano de recomeço invalida revisões antigas ao mudar o conteúdo relevante. Os cinco problemas apontados na revisão foram dados como resolvidos na fonte; isso não demonstra um ciclo físico de cópia/recuperação. Não houve observação do renderer nesta revisão.
