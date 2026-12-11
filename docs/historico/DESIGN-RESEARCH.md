# Clara — pesquisa desktop e organização proposta

17 de outubro de 2026. Pesquisa solicitada pelo utilizador depois de interromper a revisão visual. Este documento é uma proposta para a próxima implementação; não declara a interface atual concluída nem funcionalidades futuras implementadas.

## Direção confirmada pelo utilizador

- Aplicação para **PC Windows**. Não existe uma versão para telemóvel neste projeto. Adaptar uma janela de PC redimensionada e suportar a escala de ecrã do Windows são requisitos desktop.
- Organizar páginas, tarefas, estados e dados durante o protótipo, para que a implementação real tenha uma estrutura definida.
- Preservar as pastas dimensionais interativas e os gráficos exploráveis que o utilizador valorizou.
- Investigar aplicações profissionais com identidade e interações próprias. As referências servem decisões concretas; não são modelos para copiar integralmente.
- A notch deve pertencer ao tema e ao contexto da Clara. Repouso, ações rápidas e acompanhamento de operações são estados diferentes.
- Explorar um assistente ligado ao Codex, diagnóstico, testes direcionados e correções. Nada disso foi instalado ou executado nesta pesquisa.

## Referências e decisões que podem informar

As funcionalidades abaixo estão descritas nos sites oficiais. A aplicação dessas ideias à Clara é uma proposta nossa.

| Referência | O que observar | Aplicação proposta na Clara |
| --- | --- | --- |
| [DaisyDisk](https://daisydiskapp.com/) | Navegação radial da hierarquia do disco, relação entre gráfico e lista e exploração por níveis. | Uma ferramenta de exploração real: selecionar uma pasta aproxima a respetiva subárvore; breadcrumbs permitem voltar; a seleção mostra ficheiros e ações. O anel ocupado/livre é só o resumo de capacidade. |
| [Eagle](https://eagle.cool/) | Coleções visuais, organização por pastas e etiquetas, filtros e pré-visualização de vídeo. | Biblioteca para projetos e memórias: pastas com identidade, miniaturas reais quando existirem, pré-visualização e detalhe do item selecionado. Uma pasta visual deve abrir conteúdo e ações úteis. |
| [Nova, da Panic](https://nova.app/) | Ferramentas e painéis dentro de um espaço de trabalho desktop integrado. | Navegação estável, área principal para a tarefa e inspetor opcional. Preservar contexto e seleção quando abre um detalhe. |
| [Transmit](https://panic.com/transmit/) | Dois painéis, favoritos, informação contextual e atividade de transferências. | Proteção com origem e destino lado a lado, comparação antes da execução e progresso consultável enquanto se usa o resto da aplicação. |
| [Things](https://culturedcode.com/things/features/) | Expansão de um item no próprio contexto, detalhes progressivos e transições que conservam a orientação. | Expandir pastas, verificações e planos no sítio adequado. Distinguir seleção, edição, execução e resultado na interação. |
| [Raycast — Action Panel](https://manual.raycast.com/action-panel) | Ações dependentes da seleção e atalhos visíveis. | Selecionar uma pasta e encontrar “Pré-visualizar”, “Abrir localização”, “Preparar cópia” e “Perguntar sobre esta pasta”. Pesquisa global e ações locais partilham os mesmos comandos. |
| [Files, para Windows](https://files.community/) · [código](https://github.com/files-community/Files) | Separadores, painel duplo, vista por colunas, pré-visualização e convenções do Windows. | Base de comportamento desktop: seleção múltipla, menus de contexto, teclado, drag-and-drop e painéis redimensionáveis. A expressão visual da Clara continua própria. |

Foram consultadas também capturas oficiais do Files, DaisyDisk e Transmit e a apresentação da biblioteca Eagle no browser. Não foram descarregados recursos nem copiado código dessas aplicações.

### Síntese visual proposta

A identidade da Clara deve aparecer sobretudo nos seus objetos e transições: pastas que revelam conteúdo, mapas que permitem navegar, uma cópia que liga origem e destino e diagnósticos que mostram o percurso até à conclusão.

Manter o cuidado de uma aplicação desktop: tipografia legível, densidade ajustável, superfícies coerentes, seleção inequívoca e informação aprofundada ao alcance. A cor das categorias pertence aos dados; a cor de ação pertence ao tema. Modo claro, escuro e controlo rápido usam materiais correspondentes. A preferência final de paleta e composição deve ser discutida sobre um conjunto coerente de ecrãs.

O próximo estudo visual deve apresentar o mesmo percurso em diferentes referências de composição, incluindo a biblioteca, exploração do disco, plano de cópia, diagnóstico e assistente. Uma imagem da página inicial não demonstra que a aplicação está organizada.

## Arquitetura da informação

| Área principal | Responsabilidade | Subvistas |
| --- | --- | --- |
| PC | Estado e atividade do computador. | Resumo, recursos, processos e arranque. |
| Espaço | Compreender o que ocupa armazenamento e rever candidatos a limpeza. | Unidades, mapa radial, mapa de áreas, lista, pesquisa e revisão de limpeza. |
| Biblioteca | Acompanhar projetos, vídeos, fotografias e documentos sem os deslocar implicitamente. | Coleção, pesquisa, pré-visualização, localização e estado da cópia. |
| Proteção | Criar, verificar e recuperar cópias; preparar reinstalação. | Pastas protegidas, origem/destino, plano, verificação, recuperação e preparação do recomeço. |
| Aplicações | Saber o que está instalado e preparar o ambiente a repor. | Inventário, exportação, seleção e futura instalação com resultados individuais. |
| Diagnóstico | Investigar um problema com evidências e acompanhar correções. | Verificações, casos, testes, plano de correção e comparação posterior. |

Histórico de operações, Definições, pesquisa/ações rápidas e Assistente são acessos globais. A lista de reinstalação referencia as cópias e o inventário; não mantém outra versão desses dados.

### Estrutura da janela

- Navegação compacta com nomes acessíveis e opção de expandir os rótulos.
- Barra da tarefa atual: título, percurso, pesquisa e ações relacionadas.
- Área principal dedicada ao conteúdo dessa tarefa.
- Inspetor lateral opcional para detalhe ou assistente; largura ajustável e seleção preservada.
- Controlo rápido recolhido em repouso. Uma operação ativa pode mostrar um resumo compacto; o utilizador abre o detalhe quando precisa. Alertas e conclusões têm estados próprios e podem ser dispensados.
- Redimensionamento, janelas maximizadas, teclado e escala do Windows são o âmbito de adaptação. Não criar navegação ou ecrãs específicos de smartphone.

## Contratos antes da implementação

Cada ecrã deve definir: objetivo, informação necessária, comando principal, alternativas, navegação de saída e comportamento com teclado. Para cada ação: o que lê, o que altera, progresso, cancelamento, recuperação de erro e evidência de conclusão.

Estados a desenhar: vazio, por consultar, a carregar, disponível, desatualizado, parcialmente disponível, sem permissão, interrompido, falhou e concluído. “Sem dados” não significa “sem problemas”. “Cópia verificada” refere-se a uma versão capturada; não prova que a origem atual continua igual.

Entidades partilhadas propostas:

- `Volume` e `StorageScan`: capacidade, árvore medida, momento da leitura e cobertura.
- `TrackedFolder`: caminho, tipo, identidade visual e referência à última análise/cópia.
- `BackupPlan` e `BackupRun`: plano revisto, execução, manifesto e recuperação.
- `InstalledApplication` e `EnvironmentProfile`: inventário e seleção para reinstalar.
- `DiagnosticCase`, `Finding`, `CheckRun` e `RepairPlan`: problema, evidência, hipótese, teste e alteração proposta.
- `Operation`: estado, progresso, origem, destino, cancelamento, resultado e referência ao histórico.

Estrutura lógica proposta, sem refatoração executada nesta pesquisa:

```text
app/                 janela, navegação e composição
features/
  computer/ storage/ library/ protection/ applications/ diagnostics/
components/          pastas, explorador, inspetor, controlo rápido, tabelas
domain/              entidades, estados e regras
services/            contratos das operações
adapters/
  windows/           consultas e ações do sistema
  demo/              dados de exemplo com o mesmo contrato
  codex/             integração do assistente
operations/          fila, progresso, cancelamento e histórico
design/              temas, materiais, tipografia e movimento
```

O protótipo atual contém módulos monolíticos e várias camadas históricas de CSS. A próxima implementação deve extrair componentes e tokens por responsabilidade, consolidando regras substituídas. O adapter de demonstração mantém dados separados; o desenho das páginas usa contratos partilhados. A escolha do invólucro desktop deve ser fechada com uma prova pequena de integração Windows, operações longas, tray e empacotamento.

## Assistente ligado ao Codex

A documentação oficial indica o [Codex App Server](https://learn.chatgpt.com/docs/app-server) para clientes próprios com autenticação, histórico, aprovações e eventos em streaming. O [SDK](https://learn.chatgpt.com/docs/codex-sdk) serve também a automação de tarefas. Para esta conversa integrada, proponho um processo local de App Server via stdio e um adapter próprio. É uma decisão técnica proposta, ainda sem prova de integração nesta máquina. A documentação classifica o comando/transportes experimentais com limitações; não assumir estabilidade de produção.

O assistente abre num painel da tarefa atual. Exemplos: “Porque está o PC lento?”, “Que pastas deste projeto falta guardar?” ou “Ajuda-me a perceber este erro”. A Clara fornece ferramentas delimitadas de inventário, diagnóstico e planeamento; o resultado aparece também nas vistas normais da aplicação.

Proposta de percurso:

1. O utilizador descreve o problema e escolhe o contexto: leituras, aplicação, pasta ou captura.
2. O assistente distingue factos medidos de hipóteses.
3. Propõe uma verificação relevante e apresenta o resultado.
4. Explica o plano de alteração, o alcance e a possibilidade de reversão.
5. A aplicação recolhe a autorização necessária e executa a ação definida.
6. Repete a verificação adequada e regista o que melhorou, falhou ou ficou inconclusivo.

O contexto enviado ao modelo é visível e selecionado. Capturas de ecrã são anexos deliberados, não observação permanente. A sessão da Clara não deve assumir que herda esta conversa. Login, modelos disponíveis e limites da conta precisam de confirmação na integração. As funções locais continuam utilizáveis sem o assistente.

### Diagnósticos e correções a explorar

- Lentidão: leituras de CPU/memória, processos e carga de arranque, comparadas no mesmo cenário.
- Armazenamento: capacidade, maiores pastas, cobertura da análise e conteúdo por copiar.
- Erros de aplicações: mensagem, versão, evidência relevante e procedimento direcionado.
- Problemas visuais: captura selecionada e explicação do sintoma, com acesso a imagem dependente do modelo.
- Correções: plano concreto e registo do antes/depois; ausência de evidência suficiente tem resultado inconclusivo.

Não foram iniciados testes de hardware, reparações, instalações, ligações de conta ou novas cópias durante esta pesquisa.

## Ordem proposta para continuar

1. Fechar esta organização e os percursos principais.
2. Apresentar estudos desktop coerentes desses percursos, preservando pastas e gráficos.
3. Consolidar componentes e serviços; ligar o protótipo aos mesmos contratos da futura app.
4. Validar primeiro proteção/recuperação e diagnóstico, com operações pequenas e resultados observáveis.
5. Fazer uma prova isolada da conversa com Codex e das ferramentas de leitura.
6. Acrescentar correções específicas com verificação posterior e só então expandir o âmbito.

O trabalho visual anterior ficou interrompido. As alterações parciais existentes não foram revertidas nem promovidas a nova versão pronta nesta etapa; o ZIP anterior não foi reconstruído.


## Aplicação 0.9
Empacotamento Electron, identidade C/fold própria, seletores de pasta nativos, análise de metadados navegável e leituras de processos/arranque aplicados. IA, reparações, reinstalação automática e controlo mutável continuam por implementar.


## Movimento contínuo · 0.11.0 · 19 outubro 2026
- Fluent 2 Motion: https://fluent2.microsoft.design/motion — inércia, ritmo e consistência nas interações.
- Motion shared layout: https://motion.dev/examples/js-shared-layout-animation — preservar a relação espacial entre os mesmos objetos em vistas diferentes.
- Apple HIG Motion: https://developer.apple.com/design/human-interface-guidelines/motion — continuidade e resposta, com respeito por movimento reduzido.
Aplicação própria em CSS/WAAPI, sem instalar biblioteca: saída/entrada direcional das páginas; transformação geométrica dos arcos a partir das proporções medidas; FLIP da arte e nomes de pastas entre lista/prateleira; resposta tátil dos ícones, camadas de papel, entradas de diálogo e transição de temas. Os números escritos continuam a representar a leitura final; a interpolação é apenas visual. Não há animação ambiente permanente.


## 21 outubro 2026 — Da composição à utilização

- Microsoft, Typography in Windows: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography — Segoe UI Variable, eixo ótico e escala consistente. Aplicação: família local instalada, corpo 14 px, legendas 12 px, títulos 20/28/32 px e semibold para hierarquia. A rail usa ícones com rótulos acessíveis e etiquetas no hover/foco.
- Microsoft, Motion in Windows: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion — entradas e saídas diretas e coerentes. Aplicação: primeira visita pode montar a composição; navegação repetida passa a 300 ms com desfasamento máximo de 54 ms. As medições já vistas mantêm o contexto, sem contar do zero de novo.
- Microsoft, Connected animation: https://learn.microsoft.com/en-us/windows/apps/develop/motion/connected-animation — conservar identidade espacial. Aplicação: FLIP do assistente, objetos de pasta entre vistas e seleção da navegação mantidos.
- Microsoft Support, Free up drive space: https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/free-up-drive-space-in-windows — revisão de categorias e espaço antes de limpar. Aplicação: inspeção real e limitada dos metadados de temporários; idade não é prova de inutilidade. As remoções ficam nas ferramentas nativas do Windows.
- Microsoft, Launch Windows Settings: https://learn.microsoft.com/en-us/windows/apps/develop/launch/launch-settings — ligações fixas a armazenamento, arranque, aplicações, energia e atualizações, sem comandos arbitrários.
- WinGet export/install: https://learn.microsoft.com/en-us/windows/package-manager/winget/export e https://learn.microsoft.com/en-us/windows/package-manager/winget/install — IDs exatos e fila revista. Aplicação: exportação de pacotes reconhecidos, recuperação por lotes até 20, sem flags de aceitação automática de contratos; resultados individuais e paragem depois da aplicação atual.


## 21 outubro 2026 — correção estrutural Craft/Fey

A escolha do utilizador é Craft e Fey. A sua observação da primeira preview contradisse a fidelidade pretendida: divisões excessivas, ações redundantes, tipografia pouco interessante e preferência por ícones pequenos com nomes ao lado. A segunda observação apontou ainda um grande contentor de PC e uma barra superior sem função clara. Essas observações têm precedência sobre a revisão apenas de código.

Fontes primárias consultadas para a correção:
- Craft, navegação e centralização de definições: https://www.craft.do/blog/craft-update-3-1-6
- Linear, hierarquia, densidade e redução de ruído em cabeçalhos e sidebar: https://linear.app/changelog/2024-03-20-new-linear-ui
- Linear, consistência de ações e retração da navegação face à tarefa: https://linear.app/now/behind-the-latest-design-refresh
- Anytype, separação entre navegação esquerda e detalhe contextual direito: https://github.com/anyproto/anytype-ts/blob/develop/docs/src/ts/component/sidebar/README.md

Aplicação concreta: sidebar com nomes e pesquisa; sem navegação superior no browser; barra nativa apenas para os controlos da janela; fim do contentor arredondado que envolvia main; fim da coluna de ações no resumo; uma única ação por tarefa; pastas dimensionais mantidas; gráfico de capacidade sem graduações ornamentais. Manrope para interface e Inter para medições, ambas locais e com licenças incluídas. Estas decisões são implementadas em código, não aprovadas visualmente.
## Monitorização e treemap · 21 outubro 2026

- Microsoft, [GPUs in the Task Manager](https://devblogs.microsoft.com/directx/gpus-in-the-task-manager/): motor mais ocupado como indicador agregado; não somar motores independentes. Contadores dependem do suporte do controlador.
- [Node OS API](https://nodejs.org/api/os.html): tempos de CPU, memória física e uptime usados na monitorização local.
- [SpaceSniffer — descrição oficial](https://www.uderzo.it/main_products/space_sniffer/): treemap proporcional, seleção para detalhe e zoom de pastas. Aplicada essa interação central, com realce de nome/extensão e sem alegar paridade com todas as funções do produto.
