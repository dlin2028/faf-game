# Install a local play build

Use Windows x64, Windows PowerShell 5.1 or PowerShell 7, and Node.js 24
or newer. Have the [pinned engine and nine FAF 3840 packages](../spec/reference/runtime-inputs.tsv)
available locally. From the repository root, choose a new folder and run

```powershell
.\Install-Play.ps1 -Output '.\out\Play profile'
```

The installer builds and verifies the [pinned local edition](../Install-Play.ps1)
without downloading anything or opening the game. It looks in
`..\scfa-re\build\clang-x64-release\src` and `..\faf\gamedata` by default.
Use `-EngineBin` and `-FafData` to point to other local copies.
If the destination exists, choose another folder. Keep previous builds
for their recordings.

Open **Maps.cmd** inside the installed folder for a local skirmish.
**Play.cmd** starts Relay Plain directly. To relocate the installation,
close the game and move the entire folder. From its new location, run
`.\Play.ps1 -Check` to verify the installed files.

This private development build includes independently authored maps.
Stock maps and service interoperability remain open. See the
[compatibility goals](../spec/GOAL.md) for the scope of testing.
