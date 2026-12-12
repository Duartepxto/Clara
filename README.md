<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo/clara-lockup@2x.png">
  <img src="brand/logo/clara-lockup-ink@2x.png" alt="Clara" width="260">
</picture>

**O teu PC, claro.**

Perceber porque é que o PC está lento, limpar o que sobra e decidir o que abre com o Windows.
A Clara lê o que o Windows já sabe, explica em poucas palavras e não muda nada sem confirmares.

[![Release](https://img.shields.io/github/v/release/Duartepxto/Clara?label=release&color=2a6bff&labelColor=0f1220)](../../releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/Duartepxto/Clara/ci.yml?branch=main&label=CI&labelColor=0f1220)](../../actions/workflows/ci.yml)
![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-7fd0ff?labelColor=0f1220)

<img src="docs/media/visao-geral.png" alt="Visão geral da Clara: CPU, memória, GPU, discos, rede, processos em direto e o atalho «O PC está lento?»" width="860">

<sub>Tudo isto é a app real, a ler este PC. As capturas são feitas por um script (<code>scripts/render-brand.cjs</code>).</sub>

**[Descarregar para Windows](../../releases/latest/download/Clara-Instalar.exe)** · [Versão portátil](../../releases/latest/download/Clara-Portatil.exe) · [Novidades](CHANGELOG.md) · [Marca](brand/) · [Correr a partir do código](#correr-a-partir-do-código)

Português · [English](README.en.md)

</div>

---

## O que é

### O PC está lento? Quatro passos.

**Otimizar tudo** leva-te pela mão: analisar, limpar temporários, escolher o que abre com o Windows e rever o espaço. Um passo de cada vez, com o que encontrou em linguagem simples e um resumo no fim. Podes saltar qualquer passo.

<p align="center"><img src="docs/media/otimizar-tudo.png" alt="Otimizar tudo: o resultado da análise com memória, espaço livre, temporários e apps que abrem com o Windows" width="760"></p>

### O que está a pesar, em direto

CPU, memória, GPU, discos e rede, com gráfico, utilização por núcleo e quem mais consome. Se alguma coisa estiver lenta, **Diagnosticar lentidão** cruza o sintoma com os eventos do Windows.

<p align="center"><img src="docs/media/recursos.png" alt="Recursos: gráfico de CPU, utilização por núcleo e os processos que mais consomem" width="760"></p>

### Nada muda sem ti

- **Arranque:** desliga o que não precisas logo ao ligar o PC. É o mesmo mecanismo do Gestor de Tarefas: não desinstala nada e reverte-se no Histórico.
- **Limpeza:** os temporários antigos vão para a Reciclagem, nunca são apagados de vez.
- **Perfis:** jogar, trabalhar ou poupar bateria. Vês cada alteração ao plano de energia antes de a aplicar e podes revertê-la.
- **Histórico:** cópias, perfis e alterações de arranque numa só lista, com **Reverter**.

### E mais

- **Armazenamento:** um mapa em que o tamanho de cada bloco é o espaço ocupado por uma pasta.
- **As minhas apps:** o que tens instalado, por tamanho, com as pouco usadas assinaladas.
- **Drivers:** versões, histórico e ofertas do Windows Update, com uma referência para comparar depois.
- **Reinstalar o Windows:** guarda a lista das tuas apps e reinstala-as em lote pelo WinGet.
- **Assistente:** junta a evidência num pedido para o Codex.
- **Privada por omissão:** os dados ficam no PC e a observação de utilização vem desligada.

## Instalar

| | |
|---|---|
| **Instalador** | [`Clara-Instalar.exe`](../../releases/latest/download/Clara-Instalar.exe): instala para o teu utilizador, sem administrador, e cria os atalhos |
| **Portátil** | [`Clara-Portatil.exe`](../../releases/latest/download/Clara-Portatil.exe): corre sem instalar |

> O instalador ainda não está assinado. Se o Windows mostrar «O Windows protegeu o PC», carrega em *Mais informações → Executar mesmo assim*.

Os hashes SHA-256 estão em cada [release](../../releases). Para desinstalar, usa **Definições → Aplicações** do Windows.

## Correr a partir do código

Usa **Node.js 24** em **Windows x64**.

```powershell
npm ci
npm start
```

| Comando | Resultado |
| --- | --- |
| `npm run check` | Validação de sintaxe JavaScript. |
| `npm run test:maintenance` | Testes dos módulos de manutenção e do arranque. |
| `npm run preview` | Pré-visualização em `http://127.0.0.1:4173`. |
| `npm run dist:win -- --publish never` | `Clara-Instalar.exe` e `Clara-Portatil.exe` em `release/craft-fey/`. |
| `npx electron scripts/render-brand.cjs` | Exporta o logótipo, as peças da marca e as páginas do livro de marca. Com `--screens` e a pré-visualização a correr, refaz as capturas deste README. |

## Marca

O símbolo é um arco e uma luz: o PC visto por inteiro e o ponto que precisa de ti. O livro de marca, com cores, tipos de letra, voz e aplicações, está em [`brand/`](brand/).

<p align="center"><img src="brand/book/01.png" alt="Capa do livro de marca da Clara" width="760"></p>

## Desenvolvimento

- [Arquitetura](ARCHITECTURE.md) e [sistema visual](DESIGN.md)
- [Roadmap](docs/ROADMAP.md) e [auditoria técnica](CLARA_AUDIT.md)
- [Changelog](CHANGELOG.md), [verificação](VERIFICATION.md) e [histórico de design](docs/historico/)
