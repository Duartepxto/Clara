# Changelog

[Português](CHANGELOG.md) · English

## 0.28.0

- **Desktop widget**: liquid glass, light or dark, five shapes and nine readings to choose from. It stays behind your windows.
- **Cleanup** by category, with specific rules for each browser, app and developer tool. Cleaning Windows itself asks for administrator rights for that step only.
- **Disk** brings together the map, largest files, duplicates and volumes. Analysis now reads the whole drive.
- **Apps** uninstalls and looks for leftovers, and updates through WinGet.
- **Overview** shows what's fine and what needs attention, with the right button next to it.
- **Resources** updates every second with less load on the PC, and can close an app that is using too much.
- **Next to the clock**: Clara stays in the tray, runs a weekly check and lets you know. She can start with Windows if you want.
- **Clara updates**: tells you about new versions, checks the SHA-256 and installs them.
- **Shorter menu** and a **Tools** page with startup, profiles, drivers, stability and troubleshooting.

## 0.27.0

- The interface now uses the brand: Cobalt as the main colour, Paper and Night backgrounds, Manrope headings and Inter text (the app previously fell back to the system font), and the Arc gradient on the “Is your PC slow?” shortcut.
- New brand identity: the “arc and light” symbol, palette, type, voice and a brand book in `brand/`. The app icon now uses the same symbol as the interface. README rebuilt with real app screenshots and a direct download.
- Executables are now named `Clara-Instalar.exe` and `Clara-Portatil.exe`, so the download link never changes.
- New **Otimizar tudo** guided flow: analyse, clean, startup and space, one step at a time, with a summary at the end. «Otimizar» is renamed «Ferramentas» for people who want fine-grained control.
- **Startup**: Optimize can turn apps that start with Windows on or off. Clara only flips this user's switch, like Task Manager, asks for confirmation and records the change.
- **History** combines copies, optimization profiles and startup changes in one list, with filters and a **Revert** button.
- **Resources** follows the prototype: area chart, stat tiles, per-core usage, top consumers and a "Feeling slow?" card.
- **My apps**: coloured initials, quick filters and sorting by name, size or least used.
- **Settings**: local data size, open folder and delete local data with confirmation.
- Overview sparklines fill the card from the first reading. The empty notification no longer flashes on launch.

## 0.26.0

- New desktop interface based on Clara’s design prototype, with side navigation, light and dark themes, and an overview with six metrics and a process table.
- Resources now has a dedicated page for performance and startup. Selecting a drive in the storage map starts a scan of that drive.
- Pulse shows operation progress and links to the result.

## 0.25.0

- Assistant with evidence selection, prompt review, local cases, and export for Codex.
- Optimization history retries writes after a temporary Windows file lock.

## 0.24.0

- Optional process observation, local history, a filter for apps to review, and sorting by installer-reported size.

## 0.23.0

- Drivers view with Windows Update search, hardware ID matching, device details, and a baseline that can be compared after a restart.

## 0.22.0

- Optimization profiles with per-setting review, native confirmation, and undo through the history.
- Device troubleshooting includes recent installations recorded by SetupAPI.

## 0.21.0

- Review and send selected user temporary files to the Recycle Bin after native confirmation.
- My apps brings together inventory, space review, portable profiles, and WinGet batches. It suggests packages by name for confirmation and retains the latest batch record after interruption.
- Troubleshooting by symptom brings together Windows events, device status, and manual app launch timing.
- Pulse targets the displayed task when stopping an operation. WinGet stops after the current installer finishes.

## 0.20.0

- File browsing in Protection and Library, with backup review in the same workspace.
- App search and filters, plus expandable backup history.
- Inspection of performance samples and selection of boot records.
- Pulse moves to the corner and dismisses completed operations automatically.

## 0.19.0

- Reinstallation preparation with file copies, a portable JSON plan, and selective WinGet app recovery.
- Boot and stability diagnostics backed by Windows data.
