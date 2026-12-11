# Clara desktop · 0.20.0

Em 22 outubro 2026, o utilizador autorizou a implementação do [plano de identidade e interação](NEXT-SESSION.md). A 0.19.0 acrescenta superfícies próprias por tarefa e o percurso Formatar antes/depois, com seleção de ficheiros/pastas, cópias revistas e plano portátil. O plano anterior mantém-se como registo histórico da preparação.

Utilitário local para conhecer o PC, acompanhar projetos e preparar uma reinstalação. Interface desktop Windows com Visão geral, Armazenamento, Biblioteca, Proteção, Aplicações, Otimizar e Diagnóstico, além de Histórico e Definições. Pastas dimensionais e gráfico radial preservados; navegação com ícones e nomes, vistas da tarefa e painel lateral opcional. Não existe versão móvel. Interface em português, base clara de papel e escura de grafite; Cobalto por defeito e opções Grafite, Sálvia, Terracota, Íris e Oceano persistidas. Temas claro, escuro e do sistema.

O controlo rápido fica oculto em repouso e abre por pedido. Operações de cópia podem mostrá-lo de forma compacta; o detalhe abre por ação do utilizador. A superfície acompanha o tema.

## Interações diretas · 0.20.0

Proteção usa objetos de origem/destino, navegador de conteúdo paginado e revisão junto da operação. A Biblioteca mostra apenas pastas acompanhadas e permite explorar ficheiros reais; Aplicações acrescenta pesquisa, editor/agrupamento e detalhe selecionado; Histórico usa uma linha temporal expansível com filtros e pesquisa. Otimizar expõe a evidência da seleção; Recursos permite inspecionar amostras e Diagnóstico selecionar um arranque. Definições inclui uma comparação claro/escuro identificada como pré-visualização. Pulse passa para o canto inferior e recolhe tarefas terminadas.

A compilação Windows 0.20.0 terminou com sucesso; os 14 ficheiros atuais comparados coincidem com o ASAR. Não houve observação do renderer nem ensaio de cópia/recuperação/instalação nesta revisão. O instalador não foi executado. Ver VERIFICATION.md para a evidência e os limites.

## Abrir

A configuração 0.20.0 gera `release/craft-fey/Clara-0.20.0-Portatil.exe` e `Clara-0.20.0-Instalar.exe` na mesma pasta. Para gerar um pacote que corresponda ao código atual, executa `npm run dist:win`. Os executáveis incluem o runtime: não precisam de Node nem de um browser. Esta distribuição não tem assinatura digital; o instalador ainda não foi exercitado.

Para desenvolvimento: `npm install`, `npm start`. Para a pré-visualização no browser: `npm run preview` e http://127.0.0.1:4173. Para gerar os executáveis: `npm run dist:win`. `Abrir Clara.cmd` prefere o executável compilado em `release/craft-fey/win-unpacked`.

## O meu PC — funções reais

- **Formatar — antes/depois:** navegador de ficheiros só de consulta, paginado, com seleção de ficheiros individuais e pastas. Revê o tamanho, a contagem e o destino noutro disco físico antes da fila de cópias. O JSON portátil guarda inventário, IDs WinGet e referências às cópias concluídas; os conteúdos ficam nas cópias. A importação revê referências e permite localizar o disco se a letra mudou. Recuperar ficheiros prepara uma nova cópia em Proteção, sem substituir pastas existentes nem reconstruir automaticamente todos os caminhos originais. A Clara apenas abre as opções de recuperação do Windows; não inicia formatação nem reposição.
- **Arranque e estabilidade:** consulta eventos de arranque/degradação e uma amostra de eventos de aplicações/sistema dos últimos sete dias, entradas de arranque, contadores de fiabilidade dos discos quando suportados e resultados anteriores do teste de memória. Exporta a evidência e abre o Diagnóstico de Memória ou o Monitor de Fiabilidade. Campos/logs indisponíveis ficam explícitos; não há teste de esforço, reparação, reinício ou agendamento automático. ETW/WPR tem orientação ligada, sem captura autónoma.
- **Monitorização automática:** CPU, memória, GPU quando suportada, atividade dos discos, rede e tempo ligado. Amostras aproximadamente a cada dois segundos, histórico curto em memória, pausa manual e suspensão em segundo plano. Processos com CPU por intervalo, memória de trabalho, pesquisa e ordenação em Visão geral → Recursos. A tabela não termina processos.
- **Mapa de espaço:** treemap hierárquico inspirado no SpaceSniffer. Em Armazenamento → Mapa de espaço, analisa uma pasta ou indica a raiz de um volume (ex.: C:\). Áreas proporcionais aos tamanhos lógicos; seleção com detalhe, duplo clique/Enter para ampliar pastas, caminho de regresso e realce por nome/extensão. A análise atual tem limites de 120 mil entradas/90 segundos e assinala resultados parciais; não é uma implementação de todas as funções do SpaceSniffer.

- **Diagnóstico:** consulta local do Windows para memória, utilização pontual de CPU, espaço dos volumes, estado reportado dos discos e dois indicadores de reinício de manutenção. Mostra leituras indisponíveis e a hora da captura. Relatório exportável. Não é um teste de estabilidade, uma análise SMART completa ou um certificado de ausência de problemas.
- **Aplicações:** inventário do registo de desinstalação do Windows, com nome, versão e editor, pesquisa e exportação JSON. Aplicações da Store e portáteis podem faltar. A recuperação por WinGet permite selecionar e rever até 20 pacotes reconhecidos por lote e procura a versão mais recente disponível no catálogo para os IDs guardados. Não atualiza os já instalados nem aceita licenças automaticamente; os resultados são individuais. Aplicações sem correspondência exigem recuperação manual; não é recuperação completa do ambiente.
- **Cópias:** indicar uma pasta de origem e uma pasta existente noutro disco físico. Rever o número de ficheiros, tamanho e nova pasta de destino; só depois iniciar a cópia real. Inclui ficheiros ocultos e `.git`, bloqueia ligações/junções, não substitui ficheiros existentes nem remove originais. Compara SHA-256 e confirma se a origem mudou antes de marcar a cópia como verificada. Guarda um manifesto no destino.
- **Biblioteca:** nome, tipo e caminho de pastas acompanhadas guardados neste browser; detalhe expansível e preparação da cópia. Não move os originais. A coleção inclui também origens de cópias concluídas. Pesquisa por nome/caminho e filtro de pastas sem cópia concluída.
- **Espaço:** gráfico de capacidade usada/livre, mapa proporcional dos volumes e lista com os detalhes disponíveis. Análise real de uma pasta escolhida, com árvore navegável, gráfico radial e mapa proporcionais aos tamanhos lógicos medidos. Consulta metadados, sem ler conteúdo; ignora ligações e assinala leituras parciais/limites. O explorador por categorias fictícias continua separado na demonstração.
- **Histórico:** cópias reais concluídas e operações parciais desta instalação local. Uma cópia interrompida deixa a pasta parcial no destino, com um estado por concluir. Uma sessão encerrada antes da confirmação fica assinalada no histórico ao reabrir.
- **Comparação de diagnóstico:** guardar uma leitura como referência, pedir outra e comparar CPU/memória. Referência em memória nesta sessão. Não certifica a resolução de um problema.
- **Lista antes do recomeço:** confirmações manuais de ficheiros, inventário, licenças/contas e pastas adicionais. Guardadas neste browser; não certificam que formatar seja seguro.

As cópias são uma primeira implementação. O ciclo completo de cópia/recuperação ainda não foi executado nesta entrega. Valida uma pasta pequena e abre os ficheiros do destino antes de depender desta função. Mantém outra cópia independente dos ficheiros insubstituíveis. A Clara copia conteúdo e estrutura de pastas, preservando a data de modificação dos ficheiros; não cria uma imagem do Windows nem preserva todos os atributos, ACLs ou fluxos alternativos NTFS. Ficheiros bloqueados, pastas que mudam durante a cópia ou conteúdo de nuvem inacessível podem impedir a conclusão. Esta versão aceita volumes locais que o Windows consegue mapear para discos físicos distintos; não aceita um destino de rede.

## Demonstração

Nas Definições, “Explorar demonstração” abre os fluxos fictícios: exploração radial do disco, coleções, perfis de reinstalação, instalação de aplicações, arranque, processos e limpeza. As operações nesse espaço continuam simuladas e têm dados separados do espaço local. Voltar ao espaço real nas Definições da demonstração.

## Assistente e investigação

O painel do assistente acompanha a página e permite preparar/guardar uma pergunta neste browser. Não está ligado ao Codex, não transmite o contexto e não produz respostas de IA. As definições mostram esse estado. A investigação real de arranque/estabilidade está em Diagnóstico; o assistente continua sem planos de correção, anexos ou execução de reparações. Visão geral → Recursos mostra processos com leituras por intervalo; Arranque consulta Win32_StartupCommand, sem representar todos os serviços/tarefas nem alterar entradas.

Ver ARCHITECTURE.md para os módulos aplicados e DESIGN-RESEARCH.md para as referências e decisões propostas.

Ctrl+K abre ações do espaço atual; Ctrl+Alt+P mostra/oculta a ilha dentro da aplicação. Estes atalhos não são globais do Windows. A navegação local usa pequenos ícones com nomes visíveis na barra lateral, incluindo pesquisa; não há navegação para telemóvel.

## Dados locais e ligação ao Windows

A aplicação Electron usa `clara://app/`, sem servidor de rede. O renderer isolado não tem Node; o preload expõe apenas escolher pasta, mostrar no Explorador, informação e tema. A pré-visualização de desenvolvimento escuta apenas em `127.0.0.1:4173`. As APIs validam Host/Origin e exigem um token de sessão. Não há telemetria nem envio a serviços externos. O script PowerShell tem consultas fixas e não recebe comandos do browser. Não há alteração de política de execução, elevação automática, limpeza ou reparações de sistema.

Preferências e lista manual ficam no localStorage. Na app desktop, os resumos ficam na pasta `data` do userData da Clara (normalmente `%APPDATA%/clara-desktop/data`); na pré-visualização ficam em `.clara-data/backups.json`; os manifestos de verificação ficam nos destinos escolhidos. Nenhum desses dados pessoais integra o ZIP distribuído. Os relatórios são exportados pelo utilizador.

## Estado da entrega

Os registos de versões anteriores abaixo são históricos. Na 0.19.0, a evidência inclui revisão de fonte e check de sintaxe reportado como aprovado. A revisão final encontrou seis defeitos materiais e o veredicto registou 6/6 corrigidos na fonte. O detetor mecânico correu uma vez em modo regex degradado por falta de parsers, terminou com código 1 e avisos sobre Inter e tamanhos/raios fora da rampa antiga; não foi uma auditoria limpa. A restrição de segurança do browser continua a impedir observação do renderer: não há screenshots atuais nem aprovação visual, de DPI, teclado ou movimento.

A consulta real de investigação devolveu 23 eventos de aplicações, dois objetos de fiabilidade de discos e a indisponibilidade explícita do log de desempenho de arranque nesta conta; não confirmou tempos de arranque. O navegador consultou metadados dos assets do projeto e iniciou-se uma análise da pasta de fontes do próprio projeto. Não foram copiados ficheiros pessoais, instalados pacotes, reposto o Windows nem agendados testes de hardware. O ciclo físico completo de cópia/recuperação permanece por ensaiar. O empacotamento deve corresponder ao código final; a compilação não prova aceitação visual. Ver VERIFICATION.md para o alcance registado.

A referência Orbit foi consultada por Git autenticado num clone temporário sem checkout, em `2d3df51e8f386b4462c204f01ad0c07d75a8de91`. Nenhum código ou asset da referência foi copiado ou executado; não houve observação do renderer da referência.


## Design 0.9.1
Refinamento inspirado na lógica de objetos do Solar: barra de navegação compacta, disco com escala de capacidade, detalhes e ações lado a lado, prateleira de pastas preservada. Materiais claros neutros e tema escuro verde grafite, com as três famílias de acento. O atalho Explorar ficheiros e pastas abre a área real de Espaço; o exemplo fictício continua identificado. Funcionalidades de sistema mantêm o alcance da versão anterior.

## Movimento e espaço útil · 0.10.0
Transições entre áreas e separadores, indicadores de seleção que acompanham a navegação, resposta de botões e campos, painel lateral com entrada/saída, atualização animada do disco e pastas que respondem ao ponteiro. A Biblioteca alterna entre prateleira e lista, com preferência guardada. O resumo acrescenta CPU, memória e tempo ligado da última leitura pontual. A janela inicial respeita a área útil do ecrã e pode reduzir até 720 × 500; grelhas adaptam-se ao espaço disponível. A preferência de movimento da Clara e do sistema é respeitada.

## Movimento contínuo · 0.11.0
Páginas com saída e entrada direcional, arcos do disco interpolados entre proporções reais, indicadores e barras com transições, pastas que mantêm continuidade entre prateleira e lista, resposta dos ícones e camadas de papel. Temas, diálogos, Pulse e controlos partilham o ritmo. Ações não aguardam as animações. Referências e decisões em DESIGN-RESEARCH.md.

## Sidebar · 0.11.1
Cápsulas ajustadas à altura dos controlos, com espaço vazio entre elas. Atalhos inferiores agrupados, rótulos de hover/foco e animações específicas dos ícones. Composição compacta para janelas de500px de altura.


### Atualização visual 0.12.0 — Studio

Executáveis em `release/studio`; `Abrir Clara.cmd` dá prioridade a esta versão. Fundo quente, instrumentos em superfícies brancas, prateleira de pastas contínua e assistente lateral compacto. A integração Codex continua por implementar; o painel guarda apenas rascunhos locais. A pré-visualização usa os mesmos ficheiros de interface. A revisão desta versão foi de código; a observação visual foi bloqueada pela política do navegador.


### Movimento 0.13.0

Executáveis em `release/choreography`; `Abrir Clara.cmd` prefere esta versão. Tema com expansão circular, superfícies com entrada faseada, contagem das medições no Resumo e crescimento das barras de recursos. Referência: MP4 enviado pelo utilizador, analisado localmente. Validação desta versão limitada à revisão do código e compilação; fluidez visual por confirmar.


### 0.14.0 — Continuidade das interações

Executáveis em `release/refined-motion`, com prioridade no lançador. Melhora a continuidade dos indicadores em cliques rápidos, barras nas atualizações e reorganização ao abrir o assistente. Pastas selecionadas ficam visualmente abertas. Validação por código e sintaxe; resultado visual por confirmar.


### 0.15.0 — Clara Workbench

Nova composição: recursos acima do disco, ações numa faixa horizontal e pastas numa prateleira aberta. Materiais lilás/ameixa, Coral por defeito e opções Íris/Oceano persistidas em Definições. Ícone e Pulse seguem a nova identidade. Executáveis em `release/workbench`; lançador atualizado. A validação desta versão inclui sintaxe e revisão de código, sem confirmação visual do renderer.


### 0.16.0 — Manutenção e plano de recomeço

1. Em **Otimizar**, executa uma análise para reunir espaço, memória, processos, arranque e metadados dos temporários. Revê as ações e abre as ferramentas Windows para as alterações.
2. Em **Proteção → Preparar reinstalação**, exporta o plano. Inclui as pastas acompanhadas, inventário e pacotes que o WinGet conseguir reconhecer. Guarda cópias separadas dos ficheiros.
3. Importa esse plano na nova instalação e revê os caminhos. Em **Aplicações**, compara o inventário e revê os pacotes selecionados antes de pedir a instalação (até 20 por lote). Algumas aplicações podem pedir interação ou ficar por instalar; os resultados são individuais.
4. Na **Biblioteca**, abre uma pasta, altera o nome apenas na Clara ou retira/repõe o caminho acompanhado. Os ficheiros e o histórico de cópias são preservados.

Executáveis em `release/maintenance`; `Abrir Clara.cmd` prefere esta versão. `npm run test:maintenance` usa apenas fixtures do projeto e simula WinGet; o caso de junção pode requerer permissão fora do sandbox. Dez testes e o check de sintaxe passaram. A fluidez visual, o instalador nativo e as instalações reais de aplicações não foram ensaiados nesta entrega. Ver DESIGN-RESEARCH.md e VERIFICATION.md.


### 0.18.0 — Craft + Fey

Manrope local na interface e Inter nas medições; base clara de papel, tema escuro de grafite e seis acentos persistentes. Barra lateral com ícones pequenos e nomes (184px, 164px em janela estreita), incluindo pesquisa. O espaço local no browser esconde a toolbar; no Windows fica apenas a faixa nativa de título de 46px. Resumo sem cartão envolvente, disco radial e recursos simplificados, pastas dimensionais preservadas e menos ações repetidas. DESIGN.md descreve a cascata atual; os registos anteriores não são a autoridade visual.

Ao abrir o espaço local é pedida uma leitura de diagnóstico só de consulta. Ao voltar da demonstração, é pedida apenas se ainda não existir relatório e não houver outra ação ocupada. Não começa uma análise automática de pastas, limpeza ou instalação. Assistente continua a guardar apenas rascunhos locais, sem IA ligada. Aceitação visual pendente; não há novas capturas autorizadas.
