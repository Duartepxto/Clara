<p align="center"><img src="assets/clara-handoff-mark.svg" width="64" alt=""></p>

<h1 align="center">Clara</h1>
<p align="center">Diagnóstico, otimização e manutenção do teu PC Windows.</p>
<p align="center">Português · <a href="README.en.md">English</a></p>
<p align="center"><a href="#instalar"><b>Instalar</b></a> · <a href="#o-que-já-faz">Funcionalidades</a> · <a href="#executar-no-windows">Executar</a> · <a href="CHANGELOG.md">Novidades</a> · <a href="docs/ROADMAP.md">Roadmap</a></p>

A **Clara** ajuda-te a perceber por que é que o PC está lento, o que ocupa espaço e que alterações vale a pena fazer. Reúne as leituras do Windows e as ferramentas de manutenção num só sítio, com revisão das alterações antes de as aplicares.

- **O PC demora a arrancar ou uma app demora a abrir?** Acompanha CPU, memória, GPU, disco e rede em direto. Cruza o sintoma com os eventos do Windows, as entradas de arranque e o estado dos dispositivos e drivers.
- **O disco está a ficar cheio?** Explora um mapa interativo em que o tamanho de cada bloco representa o espaço ocupado por uma pasta ou ficheiro. Revê temporários, candidatas a desinstalação e pastas que podem ter sobrado de instalações antigas.
- **Queres ajustar o PC para jogar, trabalhar ou poupar bateria?** Escolhe um perfil e revê as alterações propostas ao plano de energia, ao Modo de Jogo e ao atalho da Game Bar, consoante o objetivo.
- **Vais reinstalar o Windows?** Guarda uma lista portátil das aplicações que queres recuperar. Depois da reinstalação, importa-a na Clara e revê quais podem ser instaladas em lote pelo WinGet.

**Estado atual · 0.26.0 em desenvolvimento.** A Clara já consulta ofertas de drivers no Windows Update e prepara relatórios para partilhar com o Codex. A conversa com IA dentro da app continua planeada. [Roadmap da Clara](docs/ROADMAP.md)

## O que já faz

| Área | O que podes fazer |
| --- | --- |
| Recursos | Acompanhar CPU, memória, GPU, disco, rede e tempo ligado onde o Windows fornece leituras. Pesquisar e ordenar processos e rever o arranque. |
| Armazenamento | Explorar o espaço por pasta e disco num mapa de tamanhos. As leituras parciais são assinaladas. |
| As minhas apps | Rever o inventário e a utilização observada, ordenar por tamanho, abrir a gestão de aplicações do Windows e exportar, importar e instalar um perfil WinGet. |
| Drivers | Consultar códigos, versões e histórico, pesquisar ofertas no Windows Update e guardar uma referência para comparar após uma alteração. |
| Perfis de otimização | Rever alterações ao plano de energia, Modo de Jogo e atalho da Game Bar. Aplicar e reverter pela app Windows. |
| Limpeza de temporários | Selecionar ficheiros da pasta Temp do utilizador e enviá-los para a Reciclagem com confirmação na app Windows. |
| Revisão de espaço | Explorar pastas de programas e dados do utilizador sem correspondência exata no inventário. Medir a pasta antes de decidir. |
| Assistente | Preparar um pedido com evidência selecionada, guardar um caso local e copiar ou exportar Markdown para o Codex. |
| Diagnóstico | Investigar lentidão, falhas de aplicações, arranque e dispositivos com leituras e eventos do Windows. |

## Instalar

**[⬇ Descarregar o instalador da Clara 0.27.0 (Windows x64)](https://github.com/Duartepxto/Clara/releases/download/v0.27.0-teste/Clara-0.27.0-Instalar.exe)**

1. Descarrega o `Clara-0.27.0-Instalar.exe` e abre-o.
2. O Windows pode mostrar «O Windows protegeu o PC», porque esta versão de testes ainda não está assinada. Carrega em **Mais informações** e depois em **Executar mesmo assim**.
3. Escolhe a pasta e conclui. A instalação é só para o teu utilizador e não pede permissões de administrador. Fica um atalho no ambiente de trabalho e no menu Iniciar.

Preferes não instalar? Usa a [versão portátil](https://github.com/Duartepxto/Clara/releases/download/v0.27.0-teste/Clara-0.27.0-Portatil.exe), que abre sem instalação. Todas as versões e os hashes SHA-256 estão em [Releases](https://github.com/Duartepxto/Clara/releases).

Para desinstalar, usa **Definições → Aplicações** do Windows.

## Executar no Windows

A distribuição gera um instalador e um executável portátil para Windows x64. Os executáveis desta fase são de desenvolvimento e ainda estão sem assinatura. O estado atual e os passos para a primeira versão estão no [roadmap](docs/ROADMAP.md).

Para executar a partir do código, usa **Node.js 24** e **Windows x64**.

```powershell
npm ci
npm start
```

| Comando | Resultado |
| --- | --- |
| `npm run check` | Validação de sintaxe JavaScript. |
| `npm run test:maintenance` | Suite existente dos módulos de manutenção. |
| `npm run preview` | Pré-visualização local em `http://127.0.0.1:4173`. |
| `npm run dist:win -- --publish never` | Instalador e portátil em `release/craft-fey/`. |

## Desenvolvimento

- [Arquitetura](ARCHITECTURE.md) e [sistema visual](DESIGN.md)
- [Roadmap para lançamento](docs/ROADMAP.md) e [auditoria técnica](CLARA_AUDIT.md)
- [Changelog](CHANGELOG.md), [verificação](VERIFICATION.md) e [histórico de design](docs/historico/)

As preferências ficam no PC. A observação de utilização é opcional e vem desligada. As leituras pontuais e a cobertura limitada servem para decidir o que rever. A revisão de pastas ajuda a investigar aplicações portáteis ou restos de instalações. A desinstalação e as alterações a drivers usam as ferramentas do Windows. A instalação e recuperação de aplicações ainda precisam de ser validadas num Windows limpo.
