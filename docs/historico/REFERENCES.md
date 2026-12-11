# Referências e decisões

Pesquisa realizada em 16 de outubro de 2026. Estes projetos servem de referências de interação e organização; não foram copiados componentes, código, marcas ou assets.

- [Stats](https://github.com/exelban/stats): referência de densidade controlada e separação entre estado global e detalhe de atividade.
- [cmdk](https://github.com/dip/cmdk): referência para uma central de comandos pesquisável, executável pelo teclado e disponível em qualquer página. A implementação aqui é JavaScript nativo, sem usar esta biblioteca React.
- [Spacedrive](https://github.com/spacedriveapp/spacedrive): referência para coleções de ficheiros, vistas alternativas e inspeção contextual. Nenhuma funcionalidade ou estado de maturidade deste projeto é pressuposto na Clara.
- [Pearcleaner](https://github.com/alienator88/Pearcleaner): referência de organização de um utilitário de sistema no macOS. Usado apenas como referência; sem código reutilizado.
- [DaisyDisk](https://daisydiskapp.com/) e [guia de pré-visualização](https://daisydiskapp.com/guide/4/en/Previewing/): referência para exploração radial e inspeção de conteúdos. A órbita da Clara é um SVG original com proporções calculadas a partir dos dados fictícios, distinguindo categorias no anel interior e subpastas no exterior.

O pedido visual do utilizador foi Apple: tipografia de sistema, organização clara, superfícies prateadas, animações discretas e ausência de uma grelha repetitiva de cartões. O feedback pediu mais personalidade. A resposta foi tornar os ficheiros o conteúdo visual: órbita interativa, pastas dimensionais e ações rápidas locais. As ilustrações de paisagem nas pastas são exemplos vetoriais, não miniaturas dos ficheiros reais do utilizador.

A imagem fornecida inicialmente serviu para perceber a ideia de uma notch, mas o utilizador rejeitou a sua reprodução na versão 0.3. A versão 0.4 substitui essa estrutura por uma ilha flutuante original e contínua, Clara Pulse, dedicada aos recursos do PC, cópias pendentes e operações.

- [Boring Notch](https://github.com/TheBoredTeam/boring.notch): referência do princípio de controlos contextuais disponíveis numa superfície compacta. Não reutilizámos o seu código, apresentação ou funcionalidades de música/calendário.
- [NotchDrop](https://github.com/Lakr233/NotchDrop): referência de uma ilha com uma função concreta ligada a ficheiros. Na Clara, a prioridade são projetos sem cópia e operações entre discos.
- [QuietNotch](https://github.com/quietapps/QuietNotch): referência adicional de um centro de controlo expansível. A organização, os ícones, as representações de discos e as animações da Clara são próprios.

A nova sidebar ocupa 68 px no desktop, com ícones SVG e nomes no hover/foco. A ilha mostra dados de exemplo, sem os apresentar como leituras reais do PC. O crescimento da cápsula é a animação principal; a expansão mantém o resumo e o detalhe na mesma superfície.

## Fontes da ligação local · 17 de outubro de 2026

- [Win32_OperatingSystem — Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/win32-operatingsystem): propriedades de memória em KB, data de arranque e identificação do Windows.
- [Get-PhysicalDisk — Microsoft Learn](https://learn.microsoft.com/en-us/powershell/module/storage/get-physicaldisk): estado físico exposto pelos fornecedores de armazenamento. A Clara apresenta esse estado e não o equipara a uma análise completa de fiabilidade.

Os limiares de CPU, memória e espaço são heurísticas da Clara, explicadas na interface. A ausência de um alerta nestas consultas não prova ausência de avarias.


## Refinamento 0.9.1
Referência local do utilizador: Solar (`../jarvis/DESIGN.md`, `../jarvis/styles.css`). Inspiração nos objetos focais e controlos discretos; identidade, ilustrações e fluxos da Clara preservados.

## Referências fornecidas pelo utilizador · 20 de outubro de 2026

- [code.xr — Dashboard V14](https://www.instagram.com/p/DeoxA_vzRbo/): publicação consultada no navegador. A descrição apresenta um dashboard claro com gráficos e animações; a visualização obtida do vídeo mostra uma base clara e controlos superiores compactos. Não foi possível avaliar integralmente a sequência de movimento.
- [code.xr — AI Dashboard](https://www.instagram.com/code.xr/reel/DerVSYOzYu1/): publicação consultada no navegador. No fotograma observado, fundo quente neutro, superfícies brancas arredondadas, verde suave nos gráficos e um painel de assistente lateral integrado na composição.

Direção a adaptar à Clara: contraste suave entre fundo e superfícies; hierarquia mais densa entre dados principais, gráficos e ações; assistente contextual ao lado do conteúdo; animações coordenadas entre abertura de painéis e reorganização do espaço. A versão 0.12.0 aplica esta direção às superfícies, hierarquia e painel do assistente; a organização das pastas e os instrumentos da Clara são preservados.

Preservar os pedidos anteriores: aplicação exclusivamente para PC, cápsulas da sidebar ajustadas aos controlos, pastas dimensionais interativas, gráficos radiais e coerência de tema com o Pulse. Adaptar os exemplos de análise comercial à gestão de discos, ficheiros e diagnóstico; não copiar os cartões de vendas nem apresentar uma integração de IA como operacional antes de a ligar.


### Análise do MP4 fornecido — Dashboard V14

O ficheiro local tem 5,97 s. Foi descodificado localmente em 24 fotogramas a intervalos de 250 ms, permitindo comparar a sequência completa. Evidência: 0–1,25 s apresenta entrada faseada do cabeçalho, superfícies e barras; 1,5–3,25 s mostra mudanças de página mantendo a navegação; 3,25–5 s mostra a contagem do valor no painel de recompensas; 5–5,75 s revela o tema escuro com uma expansão circular. Não foram observados neste ficheiro os movimentos do assistente do segundo vídeo.

Adaptação 0.13.0: entrada coordenada dos grupos de conteúdo (até 195 ms de desfasamento), medições animadas até ao valor lido (780 ms), barras de recursos a crescerem e tema circular (680 ms) centrado no controlo acionado. Sem reprodução do conteúdo comercial nem cópia de código do vídeo.
