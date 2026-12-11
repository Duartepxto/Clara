<p align="center"><img src="assets/clara-handoff-mark.svg" width="64" alt=""></p>

<h1 align="center">Clara</h1>
<p align="center">Investigate problems, review disk space, and prepare your apps for a fresh start.</p>
<p align="center"><a href="README.md">Português</a> · English</p>
<p align="center"><a href="#features">Features</a> · <a href="#run-on-windows">Run</a> · <a href="CHANGELOG.en.md">Changelog</a> · <a href="docs/ROADMAP.en.md">Roadmap</a></p>

Clara is a Windows desktop app for troubleshooting, storage analysis, app review, and keeping a portable list of software to reinstall. The current development version is **0.26.0**.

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
