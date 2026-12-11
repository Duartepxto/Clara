# Próxima sessão — páginas com identidade própria

Data do pedido: 21 outubro 2026. Estado: **implementação autorizada em 22 outubro 2026**. O pedido inicial foi apenas de plano; na sessão seguinte o utilizador confirmou começar e acrescentou Formatar e investigação de arranque lento. As propostas abaixo continuam a ser critérios de direção, não prova de conclusão.

## O que o utilizador quer

A Clara ainda parece uma aplicação genérica construída a partir do mesmo modelo de página. Cada área deve ter uma composição e uma experiência reconhecíveis, adequadas à sua função. Ao abrir Proteção, por exemplo, deve existir um elemento de proteção marcante, com uma boa animação e comportamento que ajude a compreender o estado das cópias. Não basta mudar o título, acrescentar um ícone ou distribuir mais cartões.

Quer elementos visuais próprios, por vezes grandes, úteis e interativos, com contenção na quantidade. O objetivo não é preencher todos os espaços. Craft e Fey continuam referências de qualidade, legibilidade e organização. Orbit foi identificado pelo utilizador como https://github.com/DragonQLF/orbit. Código e documentação consultados por Git no commit 2d3df51e8f386b4462c204f01ad0c07d75a8de91, sem executar o projeto. Referência: objetos que organizam o espaço, detalhe contextual e continuidade. Não houve observação do renderer do Orbit.

O utilizador também reportou que clica para abrir o mapa inspirado no SpaceSniffer e não abre. Tratar isto como um defeito por reproduzir, não como uma funcionalidade já validada. A API de monitorização ter respondido não prova o funcionamento do treemap.

## Ordem de trabalho na próxima sessão

1. **Reproduzir o problema do mapa de espaço.** Confirmar a versão carregada e distinguir: entrada na página, seleção da origem, arranque da análise, apresentação do resultado, seleção e zoom. Registar o passo exato que falha e a evidência. Corrigir antes de decorar a vista.
2. **Observar as referências reais.** O utilizador autoriza experimentar o SpaceSniffer e observar o Orbit existente no PC na próxima sessão. Localizar primeiro os atalhos/instalações relevantes; identificar o Orbit sem assumir. Se faltarem, recorrer a demonstrações e documentação oficiais. Não instalar programas nem analisar todos os discos sem necessidade. Para experimentar o scanner, começar por uma pasta pequena e conhecida.
3. **Inventariar todas as páginas e estados atuais.** Usar as rotas de workspace-model.js, source e execução como autoridade. Anotar duplicações, ações que não funcionam, textos e elementos decorativos que não comunicam nada.
4. **Desenhar Proteção como primeira página completa.** Composição, objeto visual, interação e estados reais. Usá-la como referência de qualidade, sem transformar a sua composição num modelo a repetir nas outras páginas.
5. **Aplicar as restantes direções por página**, mantendo as funções existentes e corrigindo os fluxos encontrados pelo caminho.
6. **Validar e empacotar.** Rever comportamento, animações, temas e escalas de janelas Windows; só depois produzir a nova distribuição.

## Direção por página

Estas propostas orientam a próxima implementação; ainda não são designs aprovados nem funcionalidades concluídas.

| Página | Composição e elemento próprio | Interação com significado |
| --- | --- | --- |
| Visão geral | Uma vista compacta do computador com instrumentos de utilização e acesso às pastas reais. Evitar um grande cartão a envolver o PC inteiro. | Recursos atualizam no lugar; selecionar um instrumento leva ao respetivo detalhe. Preservar as pastas dimensionais e os gráficos que o utilizador valorizou. |
| Recursos / Arranque | Uma bancada de instrumentos: curvas de CPU, memória, GPU, disco e rede, com processos numa tabela densa e legível. Arranque tem a sua própria lista contextual. | Pesquisa, ordenação, pausa e retoma sem perder foco nem posição de leitura. Separar dados atuais, indisponíveis e leituras antigas. Não apresentar o inventário de arranque como se já permitisse editar entradas. |
| Armazenamento | O mapa é o protagonista, com áreas proporcionais e hierarquia visível, em vez de uma pequena visualização dentro de vários cartões. Manter Órbita e Volumes como vistas alternativas. | Selecionar revela detalhe; ampliar pastas e regressar pelo caminho é previsível. Realce por nome/extensão, ficheiros pequenos acessíveis pela lista, estados de análise parcial e inacessível explícitos. |
| Biblioteca | Uma coleção de pastas com materialidade, hierarquia e informação útil. Uma vista de coleção, não uma tabela de botões nem uma montra de ilustrações repetidas. | A pasta abre e dá lugar ao detalhe; prateleira/lista preservam contexto. Estado da última cópia visível sem sugerir que os ficheiros atuais já estão protegidos. |
| Proteção | Um objeto de proteção autoral — escudo, invólucro ou cofre — ligado visualmente ao percurso origem → destino → verificação. Maior escala na abertura, reduzida ao trabalhar no formulário. | O objeto muda de estado com a operação real: sem cópia, plano revisto, a copiar, a verificar, concluído, interrompido ou erro. Só confirma proteção quando os dados justificam essa mensagem. Ações junto da etapa a que pertencem. |
| Preparar reinstalação | Um plano de regresso ao Windows, com ficheiros, aplicações e ambiente organizados numa sequência clara. | Ver o que o plano inclui, o que falta copiar e o que pode ser recuperado. O objeto exportado é um plano de metadados; não representar a exportação como cópia dos ficheiros. |
| Aplicações | Uma biblioteca de software com identidade visual, nomes legíveis e estado de instalação/recuperação. Detalhe contextual em vez de um mosaico interminável de cartões. | Procurar e selecionar aplicações, rever o lote e acompanhar a fila existente. Usar ícones reais quando disponíveis; não preencher com logos inventados. |
| Otimizar | Uma bancada de manutenção organizada por problema observado e próxima ação útil. Escolher uma representação visual de espaço recuperável ou recursos que corresponda às capacidades reais. | Explicar o que foi medido, o que pode ser revisto e qual ação abre uma ferramenta Windows. Não inventar uma pontuação de saúde nem apresentar uma limpeza/reparação que ainda não existe. |
| Diagnóstico | Uma leitura de sinais com investigação e comparação, distinta da página de desempenho. Um elemento visual responde às verificações concretas. | Partir de um sintoma, consultar evidência, comparar leituras e apresentar limitações. Sem dados não significa «está tudo bem»; não animar uma falsa análise de hardware. |
| Histórico | Uma linha de acontecimentos legível, com detalhe expansível e relação com pastas/operações. | Distinguir cópias confirmadas, parciais e interrompidas; abrir o contexto relevante. Evitar repetir a grelha de resumo das outras páginas. |
| Definições | Uma composição mais silenciosa, com grupos claros e pré-visualizações úteis da aparência. | Temas e movimento mostram o efeito da escolha; atalhos e preferências permanecem fáceis de encontrar. Não precisa do mesmo grande objeto das páginas de trabalho. |
| Assistente e Pulse | Superfícies auxiliares coerentes com o tema, sem competir com a área principal. | Pulse oculto em repouso e contextual durante operações. O assistente continua identificado como rascunho local até existir ligação real a um modelo. |

## Regras comuns

- Windows PC, sem versão móvel. Adaptar a janelas redimensionadas e escala de ecrã.
- Sidebar com ícones pequenos e texto; não voltar a acrescentar navegação superior redundante.
- Coerência em tipografia, cores, foco, linguagem e controlos; diversidade na composição e nas interações de cada página.
- Objetos próprios em SVG/CSS/canvas quando precisarem de responder ao estado da app. Evitar imagens genéricas de stock e ícones enormes que não fazem nada.
- Movimentos com função: entrada da página, mudança de estado, expansão do detalhe, seleção e continuidade entre vistas. Não animar todos os elementos da mesma maneira.
- Preservar redução de movimento, navegação por teclado, legibilidade e contraste nos dois temas. Não atrasar uma ação para obrigar a ver uma animação.
- Animações de operações usam progresso real; quando este não é conhecido, usar estado indeterminado.
- Preservar as funcionalidades atuais e manter dados reais separados da demonstração.

## Critérios de conclusão

1. Cada rota e respetivos separadores foram observados e têm uma composição adequada à função; não apenas uma variante do mesmo template.
2. Proteção tem um elemento visual próprio e estados ligados à cópia/verificação real, incluindo erro e interrupção.
3. O percurso completo do mapa foi demonstrado: escolher pasta → analisar → ver áreas → selecionar ficheiro → ampliar pasta → regressar. Evidenciar também zero bytes, muitos itens e leitura parcial.
4. A monitorização mantém a atualização, pesquisa, ordenação e pausa sem desmontar toda a página a cada amostra.
5. Rever a app em janelas de PC pequenas e grandes, temas claro/escuro, teclado e movimento reduzido. Registar o que foi realmente observado.
6. Nenhuma página perde as pastas interativas, gráficos ou capacidades já existentes por conveniência de redesign.
7. Pacote Windows corresponde ao código final. Não declarar conclusão visual com base apenas em sintaxe, API HTTP ou empacotamento.

## Limitação de observação a resolver

A observação do renderer da preview foi anteriormente bloqueada por segurança do browser, com proibição de contornar a restrição por outros mecanismos. Isto continua a aplicar-se. Usar uma via legitimamente permitida ou capturas fornecidas pelo utilizador; não usar outro browser, CDP, capturas nativas ou execução indireta como contorno. O pedido de experimentar as referências não revoga esse bloqueio. Se impedir a validação, identificar exatamente o que ficou sem evidência.

## Ponto de partida técnico

- Rotas e separadores: workspace-model.js.
- Composição: local.js, desktop.js; estilos finais: workbench.css.
- Monitorização: telemetry-service.mjs, scripts/windows-monitor.ps1, live-monitor.js.
- Scanner e visualização: storage-engine.mjs, storage-view.js, treemap.js.
- Cópias: backup-engine.mjs e fluxos de local.js.
- Movimento: motion.js e motion.css.
- Referências e evidência anterior: DESIGN-RESEARCH.md e VERIFICATION.md.

**Atualização de 22 outubro: o utilizador autorizou implementação. Estado e limites da entrega em VERIFICATION.md. O plano original não constitui aprovação visual do resultado.**
