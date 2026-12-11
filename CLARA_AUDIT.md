# Auditoria técnica e funcional — Clara

Data: 3 de dezembro de 2026. Âmbito: código local, versão declarada 0.20.0.

## 1. Resumo executivo

A Clara é um protótipo funcional avançado de aplicação desktop Windows, com serviços reais de diagnóstico, monitorização, inventário, análise de armazenamento, cópias verificadas e preparação de reinstalação. Ainda não é um gestor completo de manutenção: não gere realmente entradas de arranque, não termina processos do utilizador, não limpa ficheiros, não desinstala aplicações e não repara o Windows.

O código tem decisões úteis: renderer Electron isolado, preload pequeno, comandos com argumentos separados, ferramentas Windows limitadas por listas, cópias para pastas novas sem sobrescrita e identificação explícita de leituras parciais. Estas medidas não demonstram segurança ou fiabilidade suficientes para distribuição pública. Faltam testes dos motores críticos, recuperação durável de tarefas, revalidação de cópias existentes, controlo central da concorrência e evidência de funcionamento em diferentes configurações Windows.

A prioridade deve ser consolidar a proteção de dados e a evidência apresentada ao utilizador antes de acrescentar operações destrutivas. O produto mais diferenciador já sugerido pelo código é um espaço de diagnóstico e preparação de recomeço com provas verificáveis, em vez de promessas genéricas de aceleração.

### Método e limites

- **F — facto verificado:** observado diretamente no código ou em comandos de consulta ao repositório. As referências `ficheiro:linha` são relativas à raiz e correspondem ao código desta auditoria.
- **H — hipótese/risco:** consequência plausível da implementação, sem reprodução em execução.
- **R — recomendação:** proposta futura, não implementada.
- Foram lidos os pontos de entrada, os serviços locais, os três scripts Windows, os módulos principais da interface, os testes existentes e a configuração de empacotamento. Foram consultados o estado e o histórico Git.
- Não foram iniciados a aplicação, servidor, scripts Windows, instaladores, testes, build ou ferramentas de manutenção. Não foram lidos relatórios pessoais, credenciais ou valores de tokens. A única escrita realizada é este relatório.
- Não há medições de CPU/RAM, testes de penetração, validação visual, ensaio físico de recuperação nem confirmação de equivalência entre executáveis existentes e fonte. A presença de código não prova funcionamento no computador de destino.
- A revisão de UI seguiu a classificação da skill 21st UI Review. O seu comando de revisão não foi executado para manter a auditoria estritamente por leitura e sem eventuais artefactos adicionais. Não foi encontrada configuração `.21st` na raiz consultada.
- Não foi feita pesquisa de CVEs ou validação externa de versões. As versões abaixo são declarações locais, não uma afirmação de suporte ou ausência de vulnerabilidades.

## 2. Propósito e estado do produto

**F:** existem dois espaços distintos. O real nasce em `local.js:13`, com modo local por defeito em `local.js:15`; a demonstração guarda um estado próprio em `app.js:86` e `app.js:89`. O render escolhe explicitamente entre ambos em `app.js:101`. As rotas reais são limitadas em `local.js:17` e `local.js:214`.

O espaço real favorece compreender o PC, organizar pastas, proteger conteúdo e preparar reinstalação. A visão mais ampla de otimização ainda precisa de funcionalidades novas. A demonstração contém instalação/desinstalação, limpeza e alterações de arranque simuladas; não deve ser contabilizada como implementação dessas operações no Windows (`app.js:172`, `app.js:173`, `app.js:178`, `app.js:179`, `app.js:181`).

**F:** Formatar prepara seleções, cópias e planos; o backend apenas abre a página de recuperação Windows quando solicitado (`local-api.mjs:23`). Não existe formatação nem reinstalação automática de Windows. O assistente guarda perguntas e mostra contexto; não faz inferência nem comunica com um modelo (`assistant.js:18`, `assistant.js:23`).

**Conclusão:** adequado a desenvolvimento e experimentação controlada; não há evidência suficiente para o apresentar como produto pronto para produção ou como garantia de recuperação de ficheiros insubstituíveis.

## 3. Stack tecnológica

As razões de escolha indicadas são inferências técnicas, não decisões históricas comprovadas.

| Tecnologia | O que é, localização e função | Adequação, provável razão, limitações e alternativas |
|---|---|---|
| JavaScript ESM | Linguagem principal do renderer e serviços; `app.js:1`, `local-api.mjs:1`. | Adequada à base atual e partilha de modelos. Pouca infraestrutura, mas validação manual e tipos implícitos. Evoluir com JSDoc/checkJs ou TypeScript gradualmente; não exige reescrita. |
| CommonJS | Formato de módulos nos pontos de entrada Electron, `electron/main.cjs:1` e `electron/preload.cjs:1`. | Integração direta com Electron; coexistência com ESM está explícita por import dinâmico. Não é um defeito por si. |
| HTML/CSS/SVG | Estrutura em `index.html:1`, folhas em `index.html:11`, gráficos em `treemap.js:16`. | Sem framework frontend. Dá controlo visual e poucos pacotes, mas templates extensos e cascata difícil de manter. Componentes nativos ou framework só se a complexidade demonstrar necessidade. |
| Electron `^44.9.0` | Framework desktop com Chromium e Node; `package.json`, `electron/main.cjs:46`. | Adequado para uma equipa JavaScript e UI própria. Custo de memória/processos e necessidade de atualizações frequentes a medir. .NET/WPF/WinUI faz sentido se integração Windows dominar; Tauri introduz Rust e outra ponte, sem benefício demonstrado que justifique migração agora. |
| Node.js e módulos nativos | `http`, `fs`, `path`, `os`, `crypto`, `stream`, `child_process`; `server.mjs:1`, `backup-engine.mjs:1`, `telemetry-service.mjs:1`. | Serviços locais, I/O assíncrono, hashing e processos auxiliares. Não há servidor remoto obrigatório. Não existe `engines` no package.json: fixar runtime de desenvolvimento e distinguir do Node integrado no Electron. |
| PowerShell/CIM | Três scripts em `scripts/`, invocados por `local-api.mjs:19` e `telemetry-service.mjs:12`. | Acesso simples a informação Windows. Arranque de processo, disponibilidade de fornecedores e políticas locais limitam robustez. Helper .NET só se justifica para APIs não cobertas, menor latência comprovada ou broker privilegiado. |
| WinGet | Gestor de pacotes externo, `package-service.mjs:8`, `package-service.mjs:15`, `package-service.mjs:28`. | Reutiliza catálogo e instaladores. Não está incluído como dependência npm nem garantido em todos os PCs; instalações têm resultados, licenças e UAC próprios. Não garante recuperação de aplicações portáteis ou configurações. |
| Electron Builder `^26.15.3` | Ferramenta de build; configuração `build` em `package.json`. NSIS e portable x64, ASAR e scripts PS1 fora do ASAR. | Adequada. Falta evidência de assinatura, atualização e pipeline reprodutível. MSIX é alternativa a avaliar por requisitos de distribuição, não uma troca obrigatória. |
| Sharp `^0.35.5` | Processamento de imagens no desenvolvimento, `scripts/build-icons.mjs`. | Adequado à geração de ícones; não é framework de UI nem requisito do serviço de manutenção em execução. |
| `node:test` / `node:assert` | Testes nativos em `scripts/test-maintenance.mjs:1`. | Bom ponto de partida, permite runners falsos para WinGet. Cobertura atual pequena; ferramentas adicionais só para necessidades como UI Electron. |
| Fontes locais | Manrope e Inter, `index.html:7` e `index.html:8`, pasta `assets/fonts`. | Sem dependência de CDN para tipografia. Confirmar licenças incluídas e legibilidade real com DPI alto. |
| Git/npm/lockfile | Manifesto, scripts npm e `package-lock.json`. | O lockfile permite fixar resolução, mas não prova instalação reproduzível. Git está inicializado sem commits e os ficheiros aparecem não rastreados: ainda não há histórico de evolução utilizável. |

**F:** não se encontrou React, Vue, Angular, framework backend, ORM, base SQL, serviço de sistema próprio, Python, C#, C++ ou integração de IA nas dependências diretas. Electron contém componentes nativos, mas isso não demonstra código C++ escrito neste projeto. `private: true` e `UNLICENSED` são os estados declarados do pacote.

## 4. Arquitetura atual

### Estrutura

| Local | Responsabilidade observada |
|---|---|
| Raiz, `app.js`, `local.js`, `desktop.js` | Bootstrap, demonstração, coordenação do espaço local, navegação e renderização. |
| Módulos `*-view`, `*-desk`, `*-explorer`, `*-inspector` | Apresentação e interações específicas de armazenamento, proteção, biblioteca e histórico. |
| `*-engine.mjs`, `*-service.mjs`, `local-api.mjs` | Operações de filesystem, Windows, inventário, cópias, planos e roteamento local. |
| `electron/` | Janela, protocolo, políticas, IPC e preload. |
| `scripts/` | Consultas Windows, geração de ícones e testes. |
| `assets/` | Fontes, identidade e ícones. |
| `design-gallery/` | Galeria e servidor auxiliar de referências, não ponto de entrada do produto em `package.json`. |
| `release/`, `dist/`, `node_modules/` | Artefactos/dependências existentes; excluídos por `.gitignore:1`. Não foram auditados binários ou toda a árvore transitiva. |
| Documentação e `.impeccable/` | Contexto e artefactos de trabalho, sem substituir evidência da fonte. |

```mermaid
flowchart TD
  UI[Renderer HTML CSS JS] --> Local[local.js e módulos de tarefa]
  Local --> Fetch[fetch /api com sessão local]
  Fetch --> Protocol[Electron: protocolo clara]
  Fetch --> Preview[Preview: HTTP loopback]
  Protocol --> API[local-api.mjs]
  Preview --> API
  UI --> Preload[Preload: quatro operações IPC]
  Preload --> Main[Electron main: diálogo e shell]
  API --> FS[Motores Node: filesystem e SHA-256]
  API --> PS[PowerShell: CIM e Event Log]
  API --> WG[WinGet: inventário e instalação]
  API --> Tools[Definições e ferramentas Windows]
  API --> Data[JSON no diretório de dados]
  UI --> Storage[localStorage: preferências e planos]
```

**F:** o protocolo Electron serve apenas ficheiros permitidos e adapta as requisições para a mesma API do preview (`electron/main.cjs:21`, `electron/main.cjs:24`). O preview escuta apenas `127.0.0.1:4173` (`server.mjs:18`). O preload não expõe `exec`, `fs` ou IPC genérico (`electron/preload.cjs:2`).

### Fluxo de uma cópia

```mermaid
sequenceDiagram
  participant U as Utilizador
  participant I as Interface
  participant A as API local
  participant B as Motor de cópia
  participant D as Discos e histórico
  U->>I: Escolher origem e destino
  I->>A: Pedir plano
  A->>B: Validar volumes e analisar origem
  B-->>I: Plano temporário, contagens e destino novo
  U->>I: Confirmar cópia
  I->>A: Iniciar por identificador do plano
  A->>B: Executar tarefa
  B->>D: Guardar início, criar pasta e copiar
  B->>D: Comparar SHA-256 e metadados
  B->>D: Reanalisar origem e escrever manifesto
  B->>D: Guardar resultado
  I->>A: Consultar progresso
  A-->>I: Estado completo, parcial, cancelado ou erro
```

### Estado, persistência e background

**F:** estado distribuído por closures, objetos em memória e localStorage (`local.js:15`, `desktop.js:5`, `live-monitor.js:2`). Comunicação adicional por eventos DOM (`local.js:47`). Não existe store central nem contrato tipado entre renderer e backend.

**F:** cópias usam streams e tarefas assíncronas no mesmo processo Node; scans percorrem diretórios assincronamente; monitorização usa processo PowerShell persistente; instalações usam fila assíncrona de `execFile`. Isto permite manter a UI separada, mas não equivale a workers independentes com isolamento de falhas.

**F:** `backups.json` retém 100 operações; `verified-copies.json` retém a última cópia concluída por origem, sem o mesmo limite (`local-api.mjs:42`, `local-api.mjs:44`). Escritas são serializadas e usam temporário + rename. Não há transação conjunta dos dois ficheiros, fsync explícito, schema validado na leitura ou recuperação de corrupção. Erros de leitura tornam-se arrays vazios. Planos e jobs ativos ficam em memória. Lotes WinGet não têm diário persistente (`package-service.mjs:9`).

## 5. Inventário de funcionalidades

As permissões abaixo são as da conta que executa a Clara; indisponibilidade de certas leituras pode depender de fornecedor, política e ACL. Não foram exercitadas nesta auditoria.

### A. Startup Manager — inventário real, gestão ausente

**F:** `Win32_StartupCommand` devolve nome, comando, localização e utilizador (`scripts/windows-read.ps1:10`). A investigação de arranque também recolhe nomes e localizações (`scripts/windows-investigate.ps1:27`). Não cobre necessariamente entradas desativadas, serviços e tarefas agendadas. Não há mecanismo real de ativar, desativar ou restaurar entradas. Os switches existentes em `app.js:112` e `app.js:173` alteram o estado demonstrativo.

O impacto individual não é calculado a partir desta lista. Eventos 101–110 dão pistas históricas separadas; não estabelecem causalidade com cada entrada atual. A contagem não é apresentada como medida de impacto em `optimization-model.js:10`.

**R/testes futuros:** matriz HKCU/HKLM, pastas de arranque, entradas desativadas e tarefas por utilizador; associação de origem estável; semântica de cada mecanismo; reversão com comparação do estado anterior. Elevar só quando uma operação concreta exigir. Risco futuro alto de impedir aplicações essenciais ou políticas empresariais.

### B. Disk Analyzer — real e limitado

**F:** volumes locais fixos e espaço livre vêm de CIM/Get-Partition (`scripts/windows-read.ps1:24`). O scan mede tamanhos lógicos, constrói árvore e ordena por tamanho (`storage-engine.mjs:14`). Tem limites de 120 mil entradas, 90 segundos e profundidade 32; ignora links observados e continua em erros. Faz yield a cada 100 entradas. O resultado é compactado para até 60 filhos por pasta e orçamento global de 6000 nós (`storage-engine.mjs:34`). Treemap inclui agregados dos itens omitidos (`treemap.js:15`).

Não usa USN/MFT, não faz scan incremental, não estima espaço físico alocado nem deduplica hard links. Ficheiros comprimidos/sparse podem divergir do espaço realmente recuperável. Não há índice global por extensões no motor. O scan não evita por política `node_modules`, `.git` ou diretórios de sistema dentro da origem escolhida; os limites restringem trabalho, mas podem tornar a medição parcial. O browser pagina a resposta em 150 itens, após ler e ordenar toda a pasta (`reinstall-service.mjs:11`).

**R/testes futuros:** diretórios gigantes, ACL negada, junctions, alterações concorrentes, hard links, sparse/compressão, cancelamento e tempos/memória. Adicionar exclusões optativas e cobertura explícita; não excluir silenciosamente dados de cópias. Sem necessidade normal de administrador; acesso negado deve permanecer visível.

### C. Cleanup Manager — inspeção real, eliminação ausente

**F:** `inspectTemporaryFiles` analisa apenas metadados de `os.tmpdir()`, até 20 mil entradas/10 segundos/profundidade 16 (`maintenance-engine.mjs:7`). Conta ficheiros com mtime anterior a sete dias e conserva 12 amostras maiores. Valida contenção pelo realpath em cada diretório. A idade é explicitamente descrita como insuficiente para provar que o ficheiro é dispensável (`maintenance-engine.mjs:30`).

Não analisa realmente caches de aplicações, Reciclagem ou resíduos de desinstalação. Não verifica handles abertos e não elimina nada. `candidateBytes` é volume lógico observado de candidatos por idade, não espaço garantidamente recuperável. As categorias e resultados de limpeza em `app.js:83` e `app.js:179` são simulados.

**R/testes futuros:** nenhum ficheiro deve tornar-se elegível para eliminação só por estar no Temp. Exigir regras por categoria/produtor, releitura imediatamente antes da ação, exclusões, arquivos em uso, quarentena recuperável quando viável e casos de concorrência. Preferir encaminhar tarefas já suportadas às ferramentas Windows enquanto esse contrato não existir.

### D. Process Manager — monitor real, controlo ausente

**F:** há snapshot dos 100 maiores working sets com CPU acumulada em segundos (`scripts/windows-read.ps1:5`). A monitorização contínua enumera processos e calcula deltas de CPU por intervalo divididos pelos processadores lógicos, com identidade PID + hora de criação (`scripts/windows-monitor.ps1:18`). A primeira amostra ou processos inacessíveis ficam sem percentagem. Working set não é memória privada nem soma diretamente ao total físico utilizado.

**F:** UI permite pesquisa e ordenação, conserva 60 amostras e omite processos de leituras stale (`live-monitor.js:16`, `live-monitor.js:22`). Não associa processos a produtos instalados, serviços ou árvore pai/filho. Não se encontrou terminação de processos do utilizador. `child.kill()` em `telemetry-service.mjs:20` controla apenas o leitor auxiliar da Clara; não implementa um gestor de processos.

**R/testes futuros:** CPU sob carga conhecida, PID reutilizado, processos protegidos, múltiplos sockets/grupos de CPU e intervalos longos. Terminação futura deve distinguir processos críticos, identidade e privilégios, com confirmação contextual; não prometer rollback de trabalho perdido.

### E. Application Manager — inventário e recuperação parcial reais

**F:** lê Uninstall HKLM 64/32 bits e HKCU, recolhendo nome, versão e editor; filtra SystemComponent e deduplica nome/versão (`scripts/windows-read.ps1:16`). Não recolhe localização de instalação, data de uso ou tamanho. Store/portáteis podem faltar; instalações iguais podem colapsar na deduplicação. Não há deteção fiável de aplicações desnecessárias, desinstalação ou atualização de apps.

**F:** catálogo tem pesquisa, filtro por editor, agrupamento e detalhe (`app-catalog.js:4`). WinGet exporta IDs a ficheiro gerado pelo serviço. Instala lote confirmado de 1–20 IDs validados, fonte `winget`, `--exact`, `--no-upgrade`, sem autoaceitar acordos (`package-service.mjs:13`, `package-service.mjs:20`, `package-service.mjs:28`). Não fixa as versões exportadas na recuperação. Parar impede itens seguintes, não interrompe o instalador atual (`package-service.mjs:33`).

**R/testes futuros:** ausência do WinGet, fonte indisponível, acordos, instalador com UAC, cancelamento, reboot e timeout com processos descendentes. Fazer pós-verificação do estado instalado; sucesso de exit code sozinho não prova recuperação do ambiente. Licenças, configurações e dados das apps permanecem fora deste fluxo.

### F. System Health — métricas reais, sem certificação global

**F:** Windows/build/uptime/RAM/CPU, volumes, HealthStatus físico e duas chaves de reinício pendente são lidos em `scripts/windows-read.ps1:23`. Esses dois indicadores de reboot não cobrem todas as causas. Telemetria usa `os.cpus`, `os.totalmem`, `os.freemem`, `os.uptime` e um leitor PS partilhado (`telemetry-service.mjs:8`, `telemetry-service.mjs:23`).

Disco ativo, rede e GPU vêm de classes de contadores CIM (`scripts/windows-monitor.ps1:27`). GPU agrega processos por engine e toma o máximo entre engines; UI toma o máximo entre adaptadores, não uma média global (`live-monitor.js:6`). Contadores podem não existir. Não há temperatura CPU/GPU; temperatura de disco pode vir de `Get-StorageReliabilityCounter` (`scripts/windows-investigate.ps1:29`). Não há diagnóstico do estado de serviços.

**F:** investigação lê até 12 eventos de boot, até 80 de degradação, eventos recentes de sistema/apps e resultados anteriores do diagnóstico de memória (`scripts/windows-investigate.ps1:11`). A amostragem de System filtra fornecedores depois de limitar a 150 eventos: eventos relevantes podem ficar fora da janela recolhida (`scripts/windows-investigate.ps1:21`). Não é análise completa de logs. Abrir Memory Diagnostic não significa que a Clara agendou ou executou teste.

**R/testes futuros:** campos ausentes, logs desativados, leituras inválidas, hardware sem suporte e comparações com ferramentas Windows. Inferências de pressão RAM/baixo espaço usam limiares simples de 90%/10%, não diagnóstico de causa (`optimization-model.js:5`).

### G. Maintenance History — histórico real de cópias, sem rollback de sistema

**F:** guarda início/fim/erro de cópias e identifica sessão interrompida ao ler (`local-api.mjs:42`). A UI permite filtros e detalhe e explica que a verificação é referente à operação histórica (`history-explorer.js:4`). Não existe diário abrangente de instalações, ações Windows, scans ou alterações administrativas; não há registo de ficheiros removidos porque não existe limpeza real.

O botão desfazer da demonstração restaura apenas objetos de demonstração (`app.js:181`). Na biblioteca, retirar/repor uma pasta altera acompanhamento local, não o filesystem (`local.js:174`, `local.js:175`). Não há rollback real de sistema nem retoma de cópia parcial.

### H. Funcionalidades adicionais

| Funcionalidade e estado | Implementação e funcionamento | Permissões, riscos e testes futuros |
|---|---|---|
| Cópia SHA-256 — real | `backup-engine.mjs:22`: plano de 15 minutos, discos físicos diferentes, margem de espaço; `backup-engine.mjs:43`: pasta exclusiva, streams `wx`, hashes e manifesto. | Leitura origem/escrita destino. Alto impacto se a prova for incorreta. Ensaiar corrupção, desconexão, alteração de origem, disco cheio, crash e recuperação independente. |
| Plano portátil de recomeço — real | `reinstall-service.mjs:15`, `reinstall-service.mjs:22`: JSON validado, seleção, referências de cópias e ambiente; guardado fora do disco físico Windows. | Escrita explícita; sem conteúdo de ficheiros. Importação não torna referências em prova de integridade. Testar plano malformado e mudança de letras. |
| Inspeção de plano — real limitada | `reinstall-service.mjs:34`: valida esquema, realoca caminhos e verifica existência de diretórios. | Metadados locais. Não lê manifesto nem recalcula hashes; existência não valida conteúdo. |
| Biblioteca — real | `environment-profile.js:26`, `local.js:204`: acompanha pastas, renomeia rótulos, filtra e liga ao histórico. | localStorage; não move originais. Testar caminhos removidos e alterações após cópia. |
| Comparação de leituras — real, transitória | `desktop.js:41`: baseline por structuredClone em memória. | Sem alteração Windows. Não prova causalidade nem melhoria duradoura. Testar unidades, intervalo e dados ausentes. |
| Ferramentas Windows — delegação real | `local-api.mjs:23`, `local-api.mjs:24`: abre páginas fixas, mdsched e Reliability Monitor. | Ferramenta aberta pode permitir ações posteriores do utilizador. Clara não deve declarar a ação subsequente executada. |
| Assistente — rascunho local | `assistant.js:15`, `assistant.js:23`. | Sem IA ativa. Projetar minimização de dados/consentimento antes de integração futura. |
| Pesquisa, Pulse e temas — UI real | `desktop.js:30`, `local.js:31`, `motion.js:114`. | Atalhos e UI internos; não serviço global Windows. Testar teclado, DPI e coexistência com tarefas. |

## 6. Integração com Windows

| Mecanismo comprovado | Uso, permissões e avaliação |
|---|---|
| CIM/WMI | `Get-CimInstance` em Win32_OperatingSystem/Processor/LogicalDisk/StartupCommand e classes PerfFormattedData. Consulta provedores Windows sob a identidade atual. Adequado a inventário/diagnóstico inicial; valores, latência e permissões variam. Há timeouts e caminhos de indisponibilidade, mas não contratos ricos por campo. |
| Registry provider PowerShell | Leitura de Uninstall e Test-Path de reboot, `scripts/windows-read.ps1:16` e `scripts/windows-read.ps1:26`. Não foi encontrada escrita no registo. O acesso segue ACL; ausência de leitura não prova ausência de apps ou necessidade de reboot. |
| Windows Event Log | `Get-WinEvent` em `scripts/windows-investigate.ps1:9`. Consulta histórica limitada; logs podem estar desativados/inacessíveis. Útil como evidência, não como diagnóstico conclusivo automático. |
| Storage cmdlets | Get-Partition, Get-PhysicalDisk e Get-StorageReliabilityCounter. Identificam disco e contadores suportados. Nem todos os fornecedores ou tipos de volume dão mapeamento simples; a cópia bloqueia quando não confirma diskNumber. Testar USB, Storage Spaces e discos virtuais. |
| Get-Process / .NET Diagnostics | Enumeração e TotalProcessorTime/StartTime/WorkingSet64 em `scripts/windows-monitor.ps1:16`. Processos protegidos podem negar campos. Sem OpenProcess/TerminateProcess escritos diretamente no projeto. |
| Filesystem via Node | fs/promises, lstat/realpath, streams e utimes em `backup-engine.mjs:1`. Adequado a cópia de conteúdo, não backup integral NTFS. Não há preservação explícita de ACL, ADS, EFS, hard links ou snapshot VSS. |
| Shell e ferramentas | explorer.exe com páginas fixas, mdsched.exe, perfmon.exe; `local-api.mjs:24`. `shell.showItemInFolder` e diálogo no main. Sem interpolar comandos de texto do utilizador. |
| WinGet e instaladores | Processo externo com argumentos. Pode desencadear instaladores que solicitam privilégios; Clara não é broker UAC. Rever comportamento e consentimento por pacote. |

**Não encontrados como capacidades próprias:** enumeração/alteração de Windows Services, API do Task Scheduler, gestão completa de Startup folders, chamadas Win32 via FFI, serviço residente, driver, token administrativo próprio ou automação de UAC. Win32_StartupCommand pode reportar entradas de pastas de arranque, mas isso não equivale a uma implementação direta de gestão dessas pastas.

**F:** NSIS declara `perMachine:false` e `allowElevation:false` em `package.json`; isso descreve o instalador da Clara, não impede alguém de iniciar o processo já elevado nem controla todos os instaladores WinGet. Não existe guarda explícita contra executar a Clara inteira com privilégios elevados.

## 7. Segurança

### Controlo implementado

- **F:** contextIsolation, sandbox, nodeIntegration desativado e webSecurity ativo (`electron/main.cjs:46`). Pedidos de permissões de browser são negados; navegação externa é bloqueada e apenas duas URLs externas exatas podem abrir (`electron/main.cjs:47`).
- **F:** IPC valida janela, frame principal e origem antes de atuar (`electron/main.cjs:14`). A ponte é pequena. O protocolo usa allowlist de ficheiros e CSP sem scripts inline (`electron/main.cjs:21`, `electron/main.cjs:25`).
- **F:** API exige Host local, rejeita origem não permitida/cross-site e usa segredo de sessão gerado aleatoriamente, sem expor o seu valor neste relatório (`local-api.mjs:12`, `local-api.mjs:57`). Não é autenticação entre aplicações locais: outro processo com a mesma capacidade de acesso pode pedir `/api/session`.
- **F:** execFile/spawn usam argumentos separados, sem shell textual explícita. Tipos de consulta/ferramentas são fechados; IDs WinGet têm validação (`environment-profile.js:1`). Não foi encontrado endpoint de execução arbitrária de comandos.
- **F:** caminhos de pedidos são restringidos a caminhos locais com letra de unidade em serviços de filesystem. Cópias usam realpath, deteção de links observados e `wx`; fontes não são apagadas. Não existe motor real de eliminação ou de modificação de serviços/registo.

### Limites relevantes

**H — fronteira de confiança do renderer:** a API é mais poderosa que o preload. Um renderer comprometido com acesso à sessão pode navegar diretórios, planear/iniciar cópias e instalar pacotes com `confirmed:true`; a confirmação é um campo de pedido, não autorização emitida pelo main vinculada à revisão. A CSP reduz superfície, mas templates usam intensamente innerHTML e exigem escape correto em todos os contextos (`local.js:37`, `app.js:101`, `app-catalog.js:4`). Foram observados escapes, não demonstrada ausência de XSS em toda a aplicação.

**H — executable lookup:** `powershell.exe` e `winget.exe` são procurados pelo nome (`local-api.mjs:21`, `package-service.mjs:8`). Risco condicionado a diretório/PATH controlável. Resolver binários por localização confiável e testar a identidade é mais robusto. Os scripts não usam Bypass, mas isso também significa que políticas podem impedir execução; não contornar silenciosamente.

**H — TOCTOU:** lstat/realpath e abertura/escrita são operações separadas; origem ou destino podem mudar entre validação e uso. A inspeção temporária faz contenção por diretório; o scan de armazenamento usa sobretudo Dirent para pastas, e a cópia só valida inicialmente o destino canónico (`storage-engine.mjs:23`, `backup-engine.mjs:50`). Não se pode afirmar proteção completa contra reparse points trocados concorrentemente. Testes adversariais precisam de ambiente descartável.

**F/H — limites de pedidos:** o parser limita bytes e a API tem allowlists, mas no protocolo Electron o corpo é primeiro acumulado por arrayBuffer e só depois medido (`electron/main.cjs:30`). O limite não evita a alocação inicial de um pedido grande. Não há rate limiting nem fila central para investigações Windows repetidas.

**F — privacidade:** caminhos, comandos de arranque e inventários podem revelar informação pessoal mesmo sem credenciais. O código de serviço não implementa envio remoto desses relatórios; planos e exports guardam metadados. Não há criptografia de aplicação nem ACL personalizada para os JSON. Isso requer comunicação clara e uma política de retenção, não uma promessa de anonimato.

**Conclusão:** existem boas barreiras iniciais, mas não uma certificação de segurança. A ausência atual de eliminação e alterações de sistema reduz risco operacional; a instalação de pacotes e as escritas de cópia já exigem testes e autorização bem delimitada.

## 8. Qualidade, performance e fiabilidade

### Evidência de testes

**F:** `scripts/test-maintenance.mjs` cobre inspeção de temporários, limites, indisponibilidade, findings sem leitura, validação/merge de ambientes, IDs, instalação com runner falso, stop e export WinGet. O runner falso é uma escolha útil. Os testes criam e removem fixtures (`scripts/test-maintenance.mjs:10`); por isso não foram executados nesta auditoria. O script `check` verifica sintaxe de uma lista de módulos, não lógica, CSS ou integração. Não há testes identificados dos motores de cópia, armazenamento, IPC/protocolo, recuperação após crash ou interface.

### Riscos de desempenho, sem medição nesta sessão

| Observação | Consequência possível e verificação futura |
|---|---|
| Scan acumula árvore até 120 mil entradas antes de compactar (`storage-engine.mjs:14`, `storage-engine.mjs:34`). | Resposta compacta não limita o pico de RAM à dimensão final. Medir heap e event loop com árvores extensas; compactação incremental se necessário. |
| `readdir` seguido de sort antes da paginação (`reinstall-service.mjs:11`). | Pasta com milhões de entradas continua cara, mesmo mostrando 150. Avaliar streaming/indexação ou limites explícitos. |
| Cópia lê origem para copiar e volta a ler origem+destino para hash (`backup-engine.mjs:60`, `backup-engine.mjs:62`). | Aproximadamente três passagens de leitura e uma escrita por conteúdo, mais metadados. O rigor justifica I/O, mas a UI deve explicar tempo. CPU do hash e discos lentos precisam de profiling. |
| Snapshot CPU/RAM é local; leitor PS recolhe vários fornecedores a cada ciclo (`scripts/windows-monitor.ps1:10`). | Cadência de 2 s é objetivo, não garantia: chamadas CIM lentas podem alargar o intervalo. Não há watchdog para leitor vivo mas bloqueado. |
| Um leitor partilhado e lease de 12 s (`telemetry-service.mjs:20`). | Evita um PowerShell por poll. Falhas repetidas podem criar reinícios sucessivos sem backoff; medir. |
| Monitor depende de modo e visibilidade, não da presença do painel (`live-monitor.js:22`, `live-monitor.js:23`). | Pode continuar a recolher processos em páginas locais sem métricas visíveis. Decidir se a continuidade é desejada e medir custo. |
| Re-render global e polling de cópia por setInterval (`app.js:101`, `local.js:138`). | Respostas lentas podem sobrepor pedidos de status; foco e scroll podem saltar. Usar polling sequencial e atualização localizada. |
| Histórico geral limitado, índice de cópias e exports WinGet não limitados (`local-api.mjs:43`, `package-service.mjs:13`). | Crescimento gradual de ficheiros/metadados. Definir retenção sem apagar provas necessárias à recuperação. |

Não se demonstrou memory leak. Há buffers e histórias limitados na telemetria, mas também listeners de documento/observadores de longa duração; a arquitetura pressupõe instância única. A confirmação de leak exige perfil após navegação prolongada, não apenas presença de event listeners.

## 9. Design e UX

**F:** navegação lateral com ícones e nomes, páginas e separadores contextualizados (`workspace-model.js:2`, `desktop.js:30`). Biblioteca e catálogo mostram seleção/detalhe, armazenamento tem gráficos interativos e proteção um fluxo origem/destino/revisão. Existem temas, acentos, fontes locais e animações próprias. Esta composição é coerente com uma ferramenta desktop pessoal.

**F:** há `lang=pt-PT`, link para saltar conteúdo, main focável, dialog nativo e toast com live region (`index.html:2`, `index.html:38`, `index.html:45`). Os gráficos de monitorização têm exploração por teclado (`live-monitor.js:31`); há controlo de movimento reduzido e suspensão quando a janela fica oculta (`motion.js:3`, `motion.js:23`). O redraw tenta recuperar foco (`local.js:40`). São bases úteis, não prova de conformidade de acessibilidade.

**F — defeito de conteúdo:** `app-catalog.js:5` afirma que a existência de instalador recuperável é confirmada pelo catálogo WinGet no plano. O detalhe não valida um ID associado à aplicação selecionada: os IDs são exportados como lista separada (`package-service.mjs:18`). Corrigir a promessa e só indicar recuperação confirmada depois de correspondência e consulta concretas.

**H — ambiguidade de proteção:** `libraryEntries` converte qualquer operação complete para `backed:true` (`environment-profile.js:30`). O aviso histórico reconhece mudança da origem, mas falta um estado visível de disponibilidade/integridade atual do destino. Distinguir “verificada em data X”, “destino disponível” e “revalidada agora”.

**H — cascata:** `index.html:11` carrega doze folhas de estilos, com seletores de contexto repetidos e várias gerações visuais. A ordem é uma dependência implícita e aumenta o risco de regressão. Consolidar tokens/componentes por etapas, depois de obter screenshots de referência.

**R — verificações manuais futuras:** contraste medido em todos os temas, leitor de ecrã, foco em diálogo e ao fechar painéis, SVG interativo, alvo dos controlos, erros associados a campos, 720×500, janela maximizada, escala Windows 125–200%, alto contraste e texto ampliado. A janela tem mínimo configurado, mas isso não prova ausência de overflow (`electron/main.cjs:46`, `motion.css:132`). Não há evidência nesta sessão para declarar a UI profissionalmente validada.

**R — linguagem do produto:** manter contexto e consequências antes de alterar; reduzir “Formatar” a uma promessa explícita de preparação; usar “analisar”, “abrir ferramenta” e “instalar selecionadas” de acordo com o efeito real. Uma checklist nunca deve transformar-se em autorização técnica para apagar o Windows.

## 10. Problemas encontrados, por prioridade

P1: resolver antes de depender da função para proteger dados/distribuir; P2: resolver na consolidação; P3: evolução. Não se atribui explorabilidade demonstrada aos riscos H.

| ID | Prioridade/tipo | Evidência e impacto | Próxima ação e teste de aceitação |
|---|---|---|---|
| A01 | P1 F | `environment-profile.js:30`, `local-api.mjs:43`: estado de cópia depende de registo histórico; destino pode desaparecer/corromper sem mudar badge. | Disponibilidade atual e reverificação por manifesto/hash separadas. Remover/alterar destino numa fixture deve produzir estado distinto. |
| A02 | P1 H | `backup-engine.mjs:62` verifica cada ficheiro, mas scan final em `backup-engine.mjs:67` só compara metadados. Um ficheiro já verificado pode mudar depois, inclusive com mesmo tamanho/mtime. | Definir semântica da cópia de origem mutável; recusar garantias de snapshot consistente sem suporte. Teste com mutações controladas e, se necessário, VSS/ficheiros fechados. |
| A03 | P1 H | `backup-engine.mjs:50`, `storage-engine.mjs:23`: verificações de caminhos não são atómicas com I/O. | Modelo de ameaça de links/reparse e testes de troca concorrente; helper com handles seguros se a garantia exigir. |
| A04 | P1 F | `package-service.mjs:9`: job só em memória. Fechar/crash pode perder conhecimento de instalador ainda ativo. | Journal e reconciliação com inventário antes de repetir. Simular crash e instalador descendente. |
| A05 | P1 F | Testes existentes não exercitam cópia/restore/IPC; `scripts/test-maintenance.mjs:1`. | Fixtures isoladas e ensaios de recuperação; zero uso de ficheiros pessoais nos testes. |
| A06 | P2 H | `storage-engine.mjs:11` verifica running antes de awaits; dois pedidos concorrentes podem passar a guarda. `local-api.mjs:80`/`local-api.mjs:84` coordenam scan/cópia só em alguns pontos; iniciar plano já preparado não repete o bloqueio de scan. | Reservar tarefa antes de await e scheduler central; testar corrida de dois starts e scan entre plan/start. Efeito esperado é concorrência indesejada e perda de rastreio, não corrupção demonstrada. |
| A07 | P2 F | `local-api.mjs:42`: falha de JSON/I/O torna histórico vazio. Dois índices não são transação. | Distinguir sem histórico de erro/corrupção e reconciliar índices; testes de rename interrompido. |
| A08 | P2 F | `app-catalog.js:5`: promessa de instalador confirmado sem associação verificada à app selecionada. | Corrigir texto e estado por aplicação. Testar app sem ID recuperável. |
| A09 | P2 F | `local.js:15` faz getItem sem try/catch; outras persistências também podem lançar fora de gestão local. | Adaptador de persistência com falha explícita, sem impedir leituras Windows; testar storage indisponível/quota. |
| A10 | P2 H | `telemetry-service.mjs:9`, `local-api.mjs:19`: reinício sem backoff/watchdog e investigações sem limite central. | Limitar concorrência e recuperar fornecedor bloqueado; profiling de falhas repetidas. |
| A11 | P2 F | `backup-engine.mjs:65`: cálculo processadoBytes/plan.bytes pode gerar NaN em pasta com apenas ficheiros vazios. | Denominador protegido e progresso por número de ficheiros; teste de pasta só com zero bytes. Conclusão final define 100, mas progresso intermédio é inválido. |
| A12 | P2 F | Git sem commits, todos os fontes não rastreados; lançador `Abrir Clara.cmd:3` prefere binários existentes. | Criar baseline versionada e ligar build à revisão; provar versão/hash da fonte no binário. O lançador pode abrir versão diferente do código lido. |
| A13 | P2 F/H | `electron/main.cjs:30` acumula corpo antes do limite e executáveis são resolvidos por nome. | Limitar leitura e resolver binários confiáveis; testes de pedidos grandes e ambiente de execução. |
| A14 | P3 F | `storage-engine.mjs:34`, `reinstall-service.mjs:11`: compactação/paginação tardias. | Medir picos antes de otimizar; orçamentos claros de memória e latência. |

## 11. Recomendações: manter, melhorar, reconstruir, implementar

As dificuldades são relativas: baixa = alteração localizada; média = vários módulos/testes; alta = integração Windows ou recuperação com contrato novo.

| Categoria e componente | Motivo e benefício | Dificuldade/dependências | Riscos e tecnologias |
|---|---|---|---|
| **Manter:** Electron isolado e preload restrito | Fronteira pequena e UI já desenvolvida; preserva investimento. | Baixa para manter; acompanhar releases e regressões. | Atualizações de Electron requerem validação. Electron/Node existentes. |
| **Manter:** comandos fixos e argumentos separados | Evita shell textual e reduz superfície. | Baixa; completar schemas e resolução segura de binário. | Validar todos os novos comandos. child_process + testes falsos. |
| **Manter:** cópia exclusiva e hashes | Protege originais e cria prova de conteúdo por operação. | Média para formalizar garantias; testes essenciais. | Não confundir com snapshot/imagem NTFS. fs/crypto/streams. |
| **Manter:** parcial/indisponível e demo separada | Evita inventar diagnóstico e capacidades. | Baixa; regressões de copy/estado. | Necessita testes de apresentação. JS atual. |
| **Melhorar:** diagnósticos e monitor | Acrescentar origem, unidade, instante, validade e confiança de cada leitura. | Média; contratos de dados e hardware de teste. | Fornecedores ausentes/instáveis; CIM/Event Log/Node. |
| **Melhorar:** scans e browser | Cobertura e cancelamento mais previsíveis. | Média; profiling e fixtures grandes. | Omissões silenciosas e tamanho lógico vs físico. fs, possível worker. |
| **Melhorar:** cópias e recuperação | Reverificar destino e provar recuperação independente. | Alta; fixtures, dois discos de ensaio. | Dados mutáveis e falhas físicas; manifesto, hashes, eventual VSS só se necessário. |
| **Melhorar:** WinGet | Journal, reconciliação, estados por pacote e verificação posterior. | Média/alta; ambiente descartável com WinGet. | Instaladores podem escapar ao ciclo de vida do processo pai. |
| **Melhorar:** build/distribuição | Binário identificável e configuração reproduzível. | Média; baseline Git e CI Windows. | Assinatura/canal de atualização; Electron Builder. |
| **Reconstruir:** coordenação de operações | Guardas dispersas não asseguram exclusão e retoma. Substituir por scheduler central. | Média/alta; definir estados e propriedade das tarefas. | Duplicação de efeitos se retoma incorreta. Node; helper só se necessário. |
| **Reconstruir:** persistência/auditoria comum | JSON de cópias não é histórico transacional de manutenção. | Média; schemas, migrações e journal. | Migração pode perder provas. JSON com journal inicialmente; SQLite se transações/consulta justificarem. |
| **Reconstruir gradualmente:** composição de UI/estado | Templates e folhas acumuladas dificultam contratos e testes. | Média; screenshots e invariantes existentes. | Evitar reescrita visual total. Módulos atuais, JSDoc/TS; framework opcional. |
| **Implementar:** startup reversível por origem | Resolver objetivo de arranque com mudanças comprováveis. | Alta; inventário completo, permissões e journal antes da escrita. | Entradas essenciais/políticas. APIs Windows/PowerShell limitado/helper .NET. |
| **Implementar:** cleanup com quarentena | Só depois de regras claras de elegibilidade e recuperação. | Alta; índices e identidade dos ficheiros. | Eliminação irreversível/ficheiros em uso. Filesystem e ferramentas Windows. |
| **Implementar:** processos/apps avançados | Associação de processos, ações contextualizadas, desinstalação por mecanismo conhecido. | Alta para ações; média para leitura. | Perda de trabalho/instaladores não padronizados. Windows APIs/WinGet onde suportado. |

Nenhuma evidência justifica reconstruir toda a Clara noutra linguagem agora. Reconstruir módulos estruturais pode ser feito incrementalmente, mantendo as funções reais existentes.

## 12. Arquitetura futura

```mermaid
flowchart TD
  Renderer[Renderer sem privilégios] --> Bridge[Ponte com contratos validados]
  Bridge --> App[Serviço de aplicação sem elevação]
  App --> Scheduler[Scheduler: limites e identidade de tarefas]
  Scheduler --> Read[Diagnóstico e inventários]
  Scheduler --> Files[Scans e cópias autorizadas]
  Scheduler --> Package[Adaptador WinGet]
  Scheduler --> Plan[Planos de alterações e revisão]
  Plan --> Journal[Journal durável e pré-condições]
  Journal --> Broker[Broker opcional elevado por operação]
  Broker --> OS[Operações Windows permitidas]
  OS --> Reconcile[Releitura e reconciliação]
  Reconcile --> Journal
  Journal --> Recovery[Recuperação ou rollback suportado]
```

**R:** separar contratos, serviços de aplicação, adaptadores Windows, tarefas e UI. Cada resultado deve incluir unidade, origem, capturedAt, limites e estado disponível/parcial/indisponível. Cada operação deve ter ID, versão do esquema, plano imutável, escopo, pré-condições, revisão, estado e resultado verificável.

**R:** a UI, inventários comuns, scans, cópias em pastas do utilizador e histórico devem funcionar com permissões normais. Alterações HKLM, serviços e algumas operações por máquina podem precisar de elevação. A decisão deve nascer de uma ação específica e não do lançamento administrativo de toda a aplicação.

**R:** introduzir broker elevado apenas quando houver uma função concreta que o exija. Helper .NET/C# de curta duração é uma opção razoável para APIs Windows tipadas. Comunicação por canal local com ACL, validação do cliente, versão de protocolo e catálogo fechado de operações; nunca aceitar texto PowerShell arbitrário ou um caminho de script fornecido pelo renderer. Revalidar o plano no broker. Um serviço persistente traz instalação e superfície extra; não é requisito automático.

**R:** journal antes do efeito e reconciliação após reinício. Rollback deve ser específico: restaurar uma entrada de arranque se o estado atual ainda corresponde ao que a Clara escreveu; devolver ficheiro da quarentena se o destino não foi ocupado. Instalar/desinstalar e terminar processos não têm rollback universal. Retomar automaticamente operações destrutivas após crash é inadequado.

**R:** updates devem preservar dados/schema, ter assinatura e origem verificada, migrações testadas e estados de falha. ASAR é empacotamento, não prova de integridade/assinatura. Não foi encontrado updater no código auditado.

## 13. Competências demonstradas e a desenvolver

**Demonstradas na fonte, sem inferir autoria ou domínio completo:** JavaScript modular; DOM/SVG/CSS e interações; serviços Node; streams e hashing; integrações PowerShell/CIM; fronteira Electron; validação manual; tratamento de estados parciais; injeção de runner em testes; empacotamento declarativo.

**Por aprofundar:** contratos tipados, testes de propriedades de filesystem, concorrência/TOCTOU, processos descendentes, ACL/UAC e isolamento de privilégios, consistência transacional, crash recovery, acessibilidade observada, profiling e distribuição assinada. Git ainda não demonstra disciplina de versionamento neste repositório, pois não há commits.

**Percurso recomendado:** consolidar JavaScript/Node e testes primeiro; adicionar JSDoc/checkJs ou TypeScript nos contratos e estados; aprofundar PowerShell e conceitos Windows com laboratórios descartáveis; aprender C# apenas quando o helper Windows trouxer benefício concreto. C++ só se surgir necessidade nativa específica de baixo nível. Python não é necessário ao runtime atual e não deve ser acrescentado apenas para aumentar a lista de tecnologias.

## 14. Potencial para portefólio e distribuição

A Clara tem potencial forte como projeto de engenharia desktop se demonstrar recuperação verificável, diagnóstico com fontes e limitações explícitas, execução controlada e UX acessível. Uma demonstração de “copiar, corromper destino de teste, detetar e recuperar num PC limpo” é mais convincente que um indicador genérico de saúde.

O portefólio deve distinguir o que já funciona do que é simulação e publicar resultados reproduzíveis: arquitetura, threat model, fixtures, medições, limitações, screenshots e binários correspondentes a uma revisão Git. A base atual permite mostrar integração frontend/sistema; não permite afirmar competência comprovada em drivers, administração empresarial, restauração integral ou segurança auditada por exploração.

Distribuição pública exige baseline versionada, assinatura e atualização, termos/licença, política de privacidade, suporte a falhas de dependências externas, testes Windows/hardware, ensaios físicos de cópia e recuperação, gestão de dados locais e mensagens sem falsas garantias. `UNLICENSED`/`private:true` não estabelecem uma política pública de distribuição.

## 15. Roadmap adaptado ao estado real

Cada fase deve terminar com evidência, antes de ampliar o poder da aplicação. Não se implementou nenhuma fase nesta auditoria.

| Ordem | Fase e resultado esperado | Critério de saída |
|---|---|---|
| 1 | Auditoria e consolidação: baseline Git, inventário real/demo, build identificável e contratos dos estados. | Fonte versionada, artefactos ligados à revisão e promessas corrigidas. |
| 2 | Histórico, recuperação e segurança de base: scheduler, journal, pré-condições, revalidação das cópias. | Crash não apaga conhecimento da tarefa; cópia desaparecida/corrompida deixa de parecer atualmente disponível. |
| 3 | Testes e performance iniciais: motores de cópia/scan/planos, API/IPC e profiling. | Casos adversos reproduzíveis em fixtures; orçamento medido de RAM/CPU/latência. |
| 4 | Diagnóstico: origem, frescura e cobertura de métricas/logs; watchdog de monitor. | Sem dados ausentes convertidos em sucesso; testes em contas e hardware diferentes. |
| 5 | Disk Analyzer: escala, paginação, exclusões optativas e tamanho lógico explícito. | Árvores grandes não bloqueiam UI e os limites aparecem no resultado. |
| 6 | Startup Manager: completar inventário e depois editar por mecanismo suportado. | Mudança revista, releitura confirmada e rollback condicionado testado. |
| 7 | Process Manager: associações, contexto e eventual ação controlada. | CPU validada e identidade do processo confirmada antes da ação; processos críticos protegidos. |
| 8 | Application Manager: reforçar WinGet, cobertura inventário e desinstalação revista onde suportada. | Reconciliação após crash e ausência de repetição cega de instaladores. |
| 9 | Cleanup Manager: regras por categoria, pré-visualização e recuperação. | Nenhum candidato declarado seguro só por idade; falhas e quarentena ensaiadas. |
| 10 | Privilégios avançados: broker apenas para ações concretas que exijam admin. | Renderer nunca elevado; catálogo restrito, ACL e testes de rejeição. |
| 11 | UX e design: consolidar componentes, contraste, teclado, DPI e copy. | Validação visual e acessível com erros/tarefas reais. Correções essenciais acompanham fases anteriores. |
| 12 | Distribuição e updates: assinatura, CI, canais, migrações e ensaio em PC limpo. | Instalar/atualizar/recuperar sem perder provas; documentação alinhada com limites. |

## 16. Dez prioridades de desenvolvimento

1. Criar uma baseline Git e identificar a revisão de cada build e executável aberto.
2. Separar “cópia verificada naquela data” de disponibilidade e integridade atuais do destino.
3. Ensaiar cópia e recuperação em fixtures, incluindo corrupção, disco cheio, desconexão, zero bytes e alterações concorrentes.
4. Introduzir scheduler com reserva atómica, limites de concorrência e estados comuns.
5. Criar journal durável e reconciliação de cópias e lotes WinGet após crash.
6. Fortalecer contratos e fronteiras: schemas, caminhos/reparse, confirmação vinculada ao plano e executáveis confiáveis.
7. Corrigir promessas de recuperação e tornar frescura/cobertura das leituras visíveis.
8. Medir consumo real da Clara e limitar trabalho de scans, monitorização e re-renderização.
9. Consolidar UX de tarefas e validar teclado, leitor de ecrã, contraste e escala Windows.
10. Só depois acrescentar alterações reversíveis de arranque e limpeza com regras comprovadas, preparando distribuição assinada.

### Resultado da auditoria

O código sustenta uma ferramenta local útil de observação, organização e preparação de recuperação, com operações reais e salvaguardas iniciais. Não sustenta ainda um produto completo de otimização, rollback de sistema ou recuperação garantida. A evolução recomendada preserva a stack e fortalece primeiro as provas, os contratos e a capacidade de recuperar de falhas.
