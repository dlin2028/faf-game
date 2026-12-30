# T453 · Install the local play profile

Provide a single Windows PowerShell 5.1 or PowerShell 7 command from the
source tree. Keep the historical builder defaults, engine, launcher and
generated installation unchanged. This is a local development build for
FAF 3840. The [assembly contract](../reference/assembly.md) and
[runtime input list](../reference/runtime-inputs.tsv) still apply.

## Contract

1. `Install-Play.ps1 -Output <new folder>` takes one destination string.
   Accept spaces and resolve relative paths from the caller's filesystem
   directory. Optional `-EngineBin` and `-FafData` strings select local
   dependency directories for the build only. Omission uses the builder's
   defaults. Never prompt for a directory, fetch inputs or start the game.
2. Reject absent or blank output, ambiguous Windows paths, network paths,
   existing directories (even empty ones), existing files and linked
   ancestors. Retain the builder's input-tree exclusions and protect the
   neighboring game, faf and scfa-re trees. Never replace or remove a
   destination, including one that appears during generation.
3. Maintain one edition and lowercase SHA-256 pair in the installer. Use
   the local launcher identity from the accepted edition's installation,
   never a hash learned from the directory under test. Initially select
   sim-99. Change the pair together when advancing this profile.
4. Choose an unused sibling of the destination. Invoke the repository's
   `build.ps1` with that output, the pinned edition and `-LocalLauncher`.
   Repeat with the same selection and `-Verify`. Require both commands
   to succeed and hash the exact bytes of `manifest.json`. Only on a
   match rename the whole directory to the requested destination using
   a same-volume move that fails if occupied. On failure, return a
   terminating error and retain any draft for inspection. On success,
   print the edition and location of `Maps.cmd`. Add no files to the
   package. A whole-folder move must leave the installed identity intact.

## Checks

Use a disposable builder to record both argument lists from a different
working directory. Exercise spaces, omitted overrides, incorrect paths,
occupied outputs, build failure, verification failure, an incorrect
manifest and a competing creator. Check sentinels byte for byte and
require no published output after a failed check.

For a real installation compare the manifest against the pinned hash
after moving it. Run `Play.ps1 -Check` and `Play.ps1 -Map relay_plain
-ShowPlan` from the relocated package. Follow the [L41 local game and
reader method](../reference/fixtures/L41/method.md) with the current
edition and empty private profiles for a separate gameplay check.
Record actual accesses and missing evidence. Installation checks alone
cannot establish offline gameplay, stock map support, service login or
exchange with an ordinary peer.

## Profile advance

After the local launcher and ordinary S34 checks on sim-100, select
sim-100 and the corresponding local digest
`305ab14b540f425bd291553395c1ae81d6ae7c6444d5e39865b034693fb8f6e2`.
Require the existing target refusals, both supported PowerShell
versions and a real check under a relocated path containing a space.
Previous versions retain their original installation and replay identity.

## Closed-recording check after relocation

Take the retained local skirmish from [L41](../reference/fixtures/L41/readers.tsv)
on Relay Plain. The W32 and W34 writers produced the same 22,890
bytes. Require their SHA-256 to be
`18a12b2b4cf8efb8453738cfd3eec5731343d0299f834a3d7d9f96ebb5de10e1`.
Check both before and after playback. Count one recording. Make
fresh local builds of the two profile editions in separate new
directories and move each as a whole to a different path. Run
`Play.ps1 -Check` from the relocated copies. Reject stale roots,
changed input digests or undeclared dependencies.

Use the existing headless path with the actual, unconverted file.

```powershell
node tools/compare-replay.mjs skirmish "$recording" "$flight99" "$flight100" "$newFolder"
```

Require ordinary native commands and authority, no live state or
scheduled check mismatch, defeat at 2301 and victory at 2353.
Report missing checks, tail differences, script warnings and final
outcomes separately. Compare to both earlier readers. A matching
pair may still differ from an earlier edition. Count only the
measured playback scope. This exercise does not include an installed
FAF peer, service negotiation or an isolated desktop.
