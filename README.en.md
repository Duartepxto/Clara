<p align="center"><img src="assets/clara-handoff-mark.svg" width="64" alt=""></p>

<h1 align="center">Clara</h1>
<p align="center">Troubleshooting, optimization, and maintenance for your Windows PC.</p>
<p align="center"><a href="README.md">Português</a> · English</p>
<p align="center"><a href="#install"><b>Install</b></a> · <a href="#features">Features</a> · <a href="#run-on-windows">Run</a> · <a href="CHANGELOG.en.md">Changelog</a> · <a href="docs/ROADMAP.en.md">Roadmap</a></p>

**Clara** helps you work out why your PC is slow, what is taking up disk space, and which settings are worth changing. It brings Windows readings and maintenance tools together and lets you review changes before applying them.

- **Slow startup or app launches?** Track CPU, memory, GPU, disk, and network activity live. Investigate symptoms alongside Windows events, startup entries, and device and driver status.
- **Running out of disk space?** Explore an interactive map where each block represents the space used by a folder or file. Review temporary files, candidates for uninstallation, and folders that may be left over from old installations.
- **Setting up your PC for gaming, work, or battery life?** Choose a profile and review its proposed changes to the power plan, Game Mode, and the Game Bar shortcut.
- **Reinstalling Windows?** Save a portable list of apps you want back. After reinstalling, import it into Clara and review which apps can be installed together through WinGet.

**Current status · 0.26.0 in development.** Clara can check Windows Update for driver offers and prepare reports to share with Codex. In-app AI chat is planned. [Clara roadmap](docs/ROADMAP.en.md)

## Features

| Area | What you can do |
| --- | --- |
| Resources | Track CPU, memory, GPU, disk, network, and uptime when Windows provides readings. Search and sort processes and review startup entries. |
| Storage | Explore folders and disks in a treemap. Partial scans are marked. |
| My apps | Review installed apps and observed usage, sort by reported size, open Windows app management, and export or import a portable profile for reviewed WinGet installation batches. |
| Drivers | Inspect device codes, installed versions, and installation history. Look for Windows Update offers and save a baseline to compare after a change. |
| Optimization profiles | Review proposed changes to the power plan, Game Mode, and the controller shortcut for Game Bar. Apply and undo changes in the Windows app. |
| Temporary files | Select files from your Windows user Temp folder and send them to the Recycle Bin after native confirmation. |
| Space review | Inspect program and app data folders without an exact inventory match. Measure a folder before deciding what to do with it. |
| Assistant | Prepare a request with selected evidence, save a local case, and copy or export Markdown to use in Codex. |
| Troubleshooting | Investigate slow app launches, crashes, boot delays, and device problems with readings and Windows events. |

## Install

**[⬇ Download the Clara 0.27.0 installer (Windows x64)](https://github.com/Duartepxto/Clara/releases/download/v0.27.0-teste/Clara-0.27.0-Instalar.exe)**

1. Download `Clara-0.27.0-Instalar.exe` and open it.
2. Windows may show "Windows protected your PC" because this test build is not signed yet. Select **More info** and then **Run anyway**.
3. Pick a folder and finish. It installs for your user only and does not ask for administrator rights. It adds a desktop and Start menu shortcut.

Prefer not to install? Use the [portable build](https://github.com/Duartepxto/Clara/releases/download/v0.27.0-teste/Clara-0.27.0-Portatil.exe), which runs without installing. All builds and their SHA-256 hashes are on [Releases](https://github.com/Duartepxto/Clara/releases).

To uninstall, use Windows **Settings → Apps**.

## Run on Windows

The project builds an installer and a portable executable for Windows x64. These are unsigned development builds. See the [roadmap](docs/ROADMAP.en.md) for what still needs release validation.

To run from source, use **Node.js 24** on **Windows x64**.

```powershell
npm ci
npm start
```

| Command | Result |
| --- | --- |
| `npm run check` | Check JavaScript syntax. |
| `npm run test:maintenance` | Run the maintenance suite. |
| `npm run preview` | Start the local browser preview at `http://127.0.0.1:4173`. |
| `npm run dist:win -- --publish never` | Build the installer and portable executable in `release/craft-fey/`. |

## Development

- [Architecture](ARCHITECTURE.md) and [design system](DESIGN.md)
- [Release roadmap](docs/ROADMAP.en.md) and [technical audit (Portuguese)](CLARA_AUDIT.md)
- [Changelog](CHANGELOG.en.md), [verification notes](VERIFICATION.md), and [design history](docs/historico/)

Preferences stay on the PC. Usage observation is optional and disabled by default. Process samples provide limited evidence for review. Folder review helps investigate portable apps or files left after an installation. Uninstallation and driver changes use Windows tools. App installation and recovery still need end-to-end validation on a clean Windows installation.
