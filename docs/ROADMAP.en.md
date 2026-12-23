# Clara roadmap

[Português](ROADMAP.md) · English

The first release focuses on Windows maintenance, troubleshooting, storage, and app reinstallation. The main workflows and the redesign are done. They still need validation on more PCs.

## 1. Apps and initial troubleshooting

- [x] Bring together inventory, app selection, a portable profile, and reviewed WinGet installation.
- [x] Review local app folders and hand off uninstallation to Windows.
- [x] Investigate symptoms using recent events, device inventory, and manual app launch timing.
- [x] Suggest name matches for WinGet packages and require confirmation.
- [ ] Validate portable profiles, earlier plan imports, and app reinstallation on a clean Windows installation.

## 2. Continuity, cleanup, and PC review

- [x] Restore the latest WinGet batch record on reopening and require an inventory review after interruption.
- [x] Add optional observation with per-app coverage, 90-day retention, and a filter for review candidates.
- [ ] Validate candidates across a week of real use and adjust coverage as needed.
- [x] Review user temporary files and recycle a selected set after Windows confirmation.
- [x] Clean by category with specific rules, large and duplicate files, and WinGet updates.
- [x] Uninstall apps and look for leftovers, and clean Windows itself with administrator permission.
- [ ] Validate a real cleanup and recovery from the Windows Recycle Bin.
- [x] Add optimization profiles with explicit changes, confirmation, and undo where available.
- [x] Show Windows device installation records alongside device failure evidence.
- [x] Look for driver offers in Windows Update, open the relevant Windows tools for installation, and compare readings after a change.
- [ ] Validate the before-and-after flow with a real device and update.

## 3. Assistant and release

- [x] Prepare, review and save reports to share with Codex from Troubleshooting and Drivers.
- [x] Widget, tray icon, weekly check and updates for Clara itself.
- [ ] Sign the installer.
- [ ] Connect an assistant that cites official sources and explains evidence before proposing actions.
- [ ] Evaluate assisted installation for compatible drivers and optional profile sync.
- [ ] Validate keyboard use, themes, Windows scaling, the installer, and the portable build.
