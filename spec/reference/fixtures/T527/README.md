# T527 · Install Syrtis Plateau

This [Player profile](../../../changes/2026-12-31-neroxis-player.md)
adds the [T525 field](../T525/README.md) to all 61 local fields.
It accepts one complete generator ID. Its picker name is **Syrtis
Plateau**. The playable area is 704 units square on the 1,024 square
canvas. Keep the full canvas for the preview and the site overlay.

Use [T529](../T529/README.md) for the current build. For this control,
place `--t527` before `install` or `verify` in the same commands.
The input Player is [T512](../T512/README.md). The new map is a
separate local generator output. No installation files from the
original game enter the build. The creator needs the declared engine,
FAF packages, Node, generator and Java. Play and verification of the
finished package need no generator or Java.

## Two installations

Two separate generator runs produced identical installations.
The second installation moved before verification. Both passed the
complete installation check. The count of 6,582 files and
3,507,519,541 bytes excludes the manifest itself.

| Input | SHA-256 |
| --- | --- |
| Manifest | `fab74f6f9e4456a63fe70a68a5036e7138501f7ee3f9a0dbe5e7d76849c93bb4` |
| Play.ps1 | `f10cdb8d637ae21ed85ba39ed90589bd607d01854d3a0ce8cb50e19599c1535d` |
| Maps.ps1 | `4b0123db8642751a39708f6f74b254f3d7c3aacf2a0c24618d5d7db139d526ed` |
| fields.json | `0acafef04c68216e83f77ef0412606015f767c34cc0f3542c88d2c7036a429b9` |
| content/field/session.lua | `23b0934a939bec976276db1e1df2ab21b0796b9b5c5710f0b4ab4f0bb6ad51c3` |

[The shell checks](../../../../tests/neroxis-player.ps1) passed in
PowerShell 5.1 and 7.7. They exercised both 256 square previews,
four-seat setup, the exact generated scenario, ordinary Relay Plain,
automatic Player negotiation and three invalid aliases. These are
launch plans. They do not measure a live game.

On a scratch copy both shells rejected a single changed terrain
byte at offset 65,536 even after the matching manifest entry had
been changed. They also rejected a missing map_shadows.dds. An
initial Windows PowerShell subprocess inherited a PowerShell 7
module search path and could not resolve Get-FileHash. Repeating
with the shell's own module search path gave the intended rejection.
Existing generation output was also rejected and remained intact.
