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

<img src="docs/media/visao-geral.png" alt="Clara overview: what needs attention, and CPU, memory, GPU, disks and network live" width="860">

<sub>This is the real app reading this PC. The interface is in European Portuguese.</sub>

**[Download for Windows](../../releases/latest/download/Clara-Instalar.exe)** · [Portable](../../releases/latest/download/Clara-Portatil.exe) · [What's inside](#whats-inside) · [What's new](CHANGELOG.en.md) · [Brand](brand/) · [Run from source](#run-from-source)

[Português](README.md) · English

</div>

---

## What's inside

| Page | What it's for |
| --- | --- |
| **Visão geral** (Overview) | What's fine, what needs attention and the PC live |
| **Otimizar tudo** (Optimise everything) | Four steps, from diagnosis to cleanup |
| **Limpeza** (Cleanup) | Caches, temporary files and Windows leftovers, with the size of each |
| **Disco** (Disk) | Folder map, largest files, duplicates and volumes |
| **Apps** | Installed, updates, uninstall and saved lists |
| **Recursos** (Resources) | CPU, memory, GPU, disks, network and top consumers |
| **Ferramentas** (Tools) | Startup, profiles, drivers, stability and troubleshooting |
| **Histórico** (History) | Everything Clara changed, with **Revert** where possible |

### Slow PC? Four steps.

**Otimizar tudo** walks you through it: analyse, clean, choose what starts with Windows and review disk space. One step at a time, with a summary at the end. You can skip any step.

<p align="center"><img src="docs/media/otimizar-tudo.png" alt="Optimise everything: the cleaning step, with the space found by category" width="760"></p>

### A desktop widget

It sits behind your windows, attached to the desktop. You pick the style, the shape and what it shows.

- **Style:** liquid glass, light or dark. The glass blurs your wallpaper and bends it at the edges.
- **Shape:** square, rectangle, extra wide, vertical or large square.
- **Content:** CPU, memory, disk, GPU, network, battery, time, uptime and space to clean.

<p align="center"><img src="docs/media/widget.png" alt="Widget settings: liquid glass style, five shapes and what to show" width="760"></p>

Turn it on in **Definições → Widget**. Drag to move it, right-click to change it.

### What's filling the disk

On the map, each block's size is the space a folder takes. Next to it are your largest and duplicate files. Clara always keeps at least one copy, and what you pick goes to the Recycle Bin.

<p align="center"><img src="docs/media/disco.png" alt="Disk: a block map showing the space of each folder" width="760"></p>

### What's weighing it down, live

Charts updated every second, per-core usage and the top consumers. If something feels slow, **Diagnosticar lentidão** matches the symptom against Windows events.

<p align="center"><img src="docs/media/recursos.png" alt="Resources: CPU chart, per-core usage and the processes using the most" width="760"></p>

### Apps, start to finish

- **Update:** lists apps with a newer version in WinGet and updates the ones you pick.
- **Uninstall:** opens the app's own uninstaller, then looks for folders left behind. You decide whether they go to the Recycle Bin.
- **Reinstalling Windows:** save your app list and reinstall it in bulk.

### Tools for the details

<p align="center"><img src="docs/media/ferramentas.png" alt="Tools: startup, profiles, troubleshooting, drivers and more" width="760"></p>

- **Startup:** turn off what you don't need at boot. It's the same switch Task Manager uses, and History can revert it.
- **Profiles:** gaming, work or battery. You see every change before applying it.
- **Drivers:** installed versions, devices with errors and Windows Update offers.
- **Startup and stability:** how long the PC takes to start and what failed.

### And more

- **Next to the clock:** closing the window keeps Clara in the tray. Once a week she measures what can be cleaned and lets you know. She never deletes on her own.
- **Updates itself:** tells you about new versions and checks the installer's SHA-256 before opening it.
- **Assistant:** gathers the evidence into a request for Codex.
- **Light and dark themes.**

## What Clara never does on her own

| Action | What happens |
| --- | --- |
| Cleaning caches and temporary files | Deleted for good, only after you confirm in a Windows dialog. Apps recreate what they need |
| Personal files and app leftovers | Go to the Recycle Bin |
| Cleaning Windows itself | Asks for administrator permission for that cleanup only |
| Startup and profiles | Kept in History and can be reverted |
| Your data | Stays on the PC. Usage observation is off by default |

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
| `npm run test:maintenance` | Tests for cleanup, disk, apps, widget, updates, backups and startup. |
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
