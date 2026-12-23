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

<img src="docs/media/visao-geral.png" alt="Visão geral da Clara: o que pede atenção e CPU, memória, GPU, discos e rede em direto" width="860">

<sub>Tudo isto é a app real, a ler este PC. Só a interface em português, por agora.</sub>

**[Descarregar para Windows](../../releases/latest/download/Clara-Instalar.exe)** · [Versão portátil](../../releases/latest/download/Clara-Portatil.exe) · [O que tem](#o-que-tem) · [Novidades](CHANGELOG.md) · [Marca](brand/) · [Correr a partir do código](#correr-a-partir-do-código)

Português · [English](README.en.md)

</div>

---

## O que tem

| Página | Para que serve |
| --- | --- |
| **Visão geral** | O que está bem, o que pede atenção e o PC em direto |
| **Otimizar tudo** | Quatro passos, do diagnóstico à limpeza |
| **Limpeza** | Caches, temporários e restos do Windows, com o espaço de cada um |
| **Disco** | Mapa das pastas, ficheiros maiores, repetidos e volumes |
| **Apps** | Instaladas, atualizações, desinstalar e listas guardadas |
| **Recursos** | CPU, memória, GPU, discos, rede e quem mais consome |
| **Ferramentas** | Arranque, perfis, drivers, estabilidade e investigação de problemas |
| **Histórico** | Tudo o que a Clara mudou, com **Reverter** onde é possível |

### O PC está lento? Quatro passos.

**Otimizar tudo** leva-te pela mão: analisar, limpar, escolher o que abre com o Windows e rever o espaço. Um passo de cada vez, com um resumo no fim. Podes saltar qualquer passo.

<p align="center"><img src="docs/media/otimizar-tudo.png" alt="Otimizar tudo: o passo Limpar, com o espaço encontrado por categoria" width="760"></p>

### Um widget no ambiente de trabalho

Fica atrás das janelas, colado ao ambiente de trabalho. Escolhes o estilo, a forma e o que mostra.

- **Estilo:** vidro líquido, claro ou escuro. O vidro desfoca e dobra o teu papel de parede nas margens.
- **Forma:** quadrado, retângulo, extra largo, vertical ou quadrado grande.
- **Conteúdo:** CPU, memória, disco, GPU, rede, bateria, hora, tempo ligado e espaço para limpar.

<p align="center"><img src="docs/media/widget.png" alt="Definições do widget: estilo vidro líquido, cinco formas e o que mostrar" width="760"></p>

Liga-se em **Definições → Widget**. Arrasta para mover e usa o botão direito para mudar.

### O que ocupa o disco

No mapa, o tamanho de cada bloco é o espaço de uma pasta. Ao lado tens os ficheiros maiores e os repetidos. A Clara deixa sempre pelo menos uma cópia, e o que escolheres vai para a Reciclagem.

<p align="center"><img src="docs/media/disco.png" alt="Disco: mapa de blocos com o espaço de cada pasta" width="760"></p>

### O que está a pesar, em direto

Gráficos atualizados a cada segundo, utilização por núcleo e quem mais consome. Se alguma coisa estiver lenta, **Diagnosticar lentidão** cruza o sintoma com os eventos do Windows.

<p align="center"><img src="docs/media/recursos.png" alt="Recursos: gráfico de CPU, utilização por núcleo e os processos que mais consomem" width="760"></p>

### Apps, do princípio ao fim

- **Atualizar:** mostra as apps com versão nova no WinGet e atualiza as que escolheres.
- **Desinstalar:** abre o desinstalador da própria app e depois procura as pastas que ficaram para trás. Tu decides se vão para a Reciclagem.
- **Reinstalar o Windows:** guarda a lista das tuas apps e reinstala-as em lote.

### Ferramentas para ir ao detalhe

<p align="center"><img src="docs/media/ferramentas.png" alt="Ferramentas: arranque, perfis, investigar um problema, drivers e mais" width="760"></p>

- **Arranque:** desliga o que não precisas ao ligar o PC. É o mesmo interruptor do Gestor de Tarefas e reverte-se no Histórico.
- **Perfis:** jogar, trabalhar ou poupar bateria. Vês cada alteração antes de a aplicar.
- **Drivers:** versões instaladas, dispositivos com erro e ofertas do Windows Update.
- **Arranque e estabilidade:** quanto demora a ligar e o que falhou.

### E mais

- **Junto ao relógio:** fechar a janela deixa a Clara no tabuleiro. Uma vez por semana mede o que há para limpar e avisa. Nunca apaga sozinha.
- **Atualiza-se:** avisa quando há versão nova e confirma o SHA-256 do instalador antes de o abrir.
- **Assistente:** junta a evidência num pedido para o Codex.
- **Tema claro e escuro.**

## O que a Clara nunca faz sozinha

| Ação | O que acontece |
| --- | --- |
| Limpar caches e temporários | Apaga de vez, só depois de confirmares numa janela do Windows. As apps voltam a criar o que precisam |
| Ficheiros pessoais e restos de apps | Vão para a Reciclagem |
| Limpeza do próprio Windows | Pede permissão de administrador só para essa limpeza |
| Arranque e perfis | Ficam no Histórico e podem ser revertidos |
| Os teus dados | Ficam no PC. A observação de utilização vem desligada |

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
| `npm run test:maintenance` | Testes da limpeza, disco, apps, widget, atualizações, cópias e arranque. |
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
