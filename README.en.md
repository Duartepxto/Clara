<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo/clara-lockup@2x.png">
  <img src="brand/logo/clara-lockup-ink@2x.png" alt="Clara" width="260">
</picture>

**Your PC, made clear.**

Find out why your PC is slow, clean up what's left behind and choose what starts with Windows.
Clara reads what Windows already knows, explains it in a few words and changes nothing until you confirm.

[![Release](https://img.shields.io/github/v/release/Duartepxto/Clara?label=release&color=2a6bff&labelColor=0f1220)](../../releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/Duartepxto/Clara/ci.yml?branch=main&label=CI&labelColor=0f1220)](../../actions/workflows/ci.yml)
![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-7fd0ff?labelColor=0f1220)

<img src="docs/media/visao-geral.png" alt="Clara overview: CPU, memory, GPU, disks, network, live processes and the “Is your PC slow?” shortcut" width="860">

<sub>This is the real app reading this PC. The interface is in European Portuguese. Screenshots are taken by a script (<code>scripts/render-brand.cjs</code>).</sub>

**[Download for Windows](../../releases/latest/download/Clara-Instalar.exe)** · [Portable](../../releases/latest/download/Clara-Portatil.exe) · [What's new](CHANGELOG.en.md) · [Brand](brand/) · [Run from source](#run-from-source)

[Português](README.md) · English

</div>

---

## What it is

### Slow PC? Four steps.

**Otimizar tudo** (Optimise everything) walks you through it: analyse, clean temporary files, choose what starts with Windows and review disk space. One step at a time, in plain words, with a summary at the end. You can skip any step.

<p align="center"><img src="docs/media/otimizar-tudo.png" alt="Optimise everything: analysis results for memory, free space, temporary files and startup apps" width="760"></p>

### What's weighing it down, live

CPU, memory, GPU, disks and network, with a chart, per-core usage and the top consumers. If something feels slow, **Diagnose slowness** matches the symptom against Windows events.

<p align="center"><img src="docs/media/recursos.png" alt="Resources: CPU chart, per-core usage and the processes using the most" width="760"></p>

### Nothing changes without you

- **Startup:** turn off what you don't need at boot. It uses the same mechanism as Task Manager, uninstalls nothing and can be reverted from History.
- **Cleanup:** old temporary files go to the Recycle Bin, never straight to deletion.
- **Profiles:** gaming, work or battery. You see every power plan change before applying it and can revert it.
- **History:** backups, profiles and startup changes in one list, with **Revert**.

### And more

- **Storage:** a map where each block's size is the space a folder takes.
- **My apps:** what you have installed, by size, with rarely used apps flagged.
- **Drivers:** versions, history and Windows Update offers, with a baseline to compare later.
- **Reinstalling Windows:** save your app list and reinstall it in bulk through WinGet.
- **Assistant:** gathers the evidence into a request for Codex.
- **Private by default:** data stays on the PC and usage observation is off.

## Install

| | |
|---|---|
| **Installer** | [`Clara-Instalar.exe`](../../releases/latest/download/Clara-Instalar.exe): installs for your user, no administrator rights, adds shortcuts |
| **Portable** | [`Clara-Portatil.exe`](../../releases/latest/download/Clara-Portatil.exe): runs without installing |

> The installer is not signed yet. If Windows shows "Windows protected your PC", select *More info → Run anyway*.

SHA-256 hashes are attached to each [release](../../releases). To uninstall, use Windows **Settings → Apps**.

## Run from source

Use **Node.js 24** on **Windows x64**.

```powershell
npm ci
npm start
```

| Command | Result |
| --- | --- |
| `npm run check` | JavaScript syntax check. |
| `npm run test:maintenance` | Tests for the maintenance and startup modules. |
| `npm run preview` | Preview at `http://127.0.0.1:4173`. |
| `npm run dist:win -- --publish never` | `Clara-Instalar.exe` and `Clara-Portatil.exe` in `release/craft-fey/`. |
| `npx electron scripts/render-brand.cjs` | Exports the logo, brand pieces and brand book pages. With `--screens` and the preview running, it retakes this README's screenshots. |

## Brand

The symbol is an arc and a light: the whole PC, and the one point that needs you. The brand book, with colours, type, voice and applications, is in [`brand/`](brand/).

<p align="center"><img src="brand/book/01.png" alt="Cover of the Clara brand book" width="760"></p>

## Development

- [Architecture](ARCHITECTURE.md) and [visual system](DESIGN.md)
- [Roadmap](docs/ROADMAP.en.md) and [technical audit](CLARA_AUDIT.md)
- [Changelog](CHANGELOG.en.md), [verification](VERIFICATION.md) and [design history](docs/historico/)
