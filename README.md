<p align="center"><img src="assets/clara-mark.svg" width="64" alt=""></p>

<h1 align="center">Clara</h1>
<p align="center">Conhece o teu PC. Guarda o que importa. Prepara um novo começo.</p>
<p align="center"><a href="#o-que-já-faz">Funcionalidades</a> · <a href="#executar-no-windows">Executar</a> · <a href="CHANGELOG.md">Novidades</a> · <a href="docs/ROADMAP.md">Roadmap</a></p>

A Clara é uma aplicação desktop para Windows. Junta diagnóstico, armazenamento, inventário de aplicações e cópias verificadas para preparar uma reinstalação com os teus ficheiros e uma lista do que queres recuperar.

## O que já faz

| Área | O que podes fazer |
| --- | --- |
| Armazenamento | Explorar o espaço por pasta e disco num mapa de tamanhos. As leituras parciais são assinaladas. |
| Biblioteca e proteção | Navegar pelas pastas acompanhadas, rever uma cópia para outro disco físico e comparar o conteúdo com SHA-256. |
| Formatar | Escolher ficheiros, exportar um plano de reinstalação e reabrir o plano para localizar cópias e recuperar aplicações compatíveis via WinGet. A reinstalação é feita pelo Windows. |
| Diagnóstico e recursos | Consultar CPU, memória, GPU quando disponível, processos, arranque e eventos do Windows. |
| Aplicações e histórico | Pesquisar o inventário e consultar o resultado das operações de cópia. |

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
| `npm run dist:win` | Instalador e portátil em `release/craft-fey/`. |

## Desenvolvimento

- [Arquitetura](ARCHITECTURE.md) e [sistema visual](DESIGN.md)
- [Roadmap para lançamento](docs/ROADMAP.md) e [auditoria técnica](CLARA_AUDIT.md)
- [Changelog](CHANGELOG.md), [verificação](VERIFICATION.md) e [histórico de design](docs/historico/)

As preferências e os relatórios ficam no PC. O plano JSON guarda referências às cópias e ao inventário. Para uma reinstalação, confirma que consegues abrir a cópia noutro disco. O percurso completo de recuperação ainda está em validação.
