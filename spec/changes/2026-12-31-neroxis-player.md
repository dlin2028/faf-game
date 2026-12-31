# T527 · Player installation with the generated field

Start with the exact [T512 Player](../reference/fixtures/T512/README.md)
and the independent [T525 output](../reference/fixtures/T525/README.md).
Keep both inputs unchanged. Make an additional private installation
in a fresh directory, fully materialized without links. Do not install
the generator, the Java runtime or the peer's map. Do not redistribute
the generated field as part of this project.

## Assembly

1. Verify the pinned Player manifest and all files. Verify the
   complete T525 map, including the folder and generator version.
   Reject unknown or changed files. Preserve the original engine,
   nine packages, mount order and Player negotiation and isolation.
2. Append scenario 62 after the 61 local scenarios. Its ID and folder
   are the exact unversioned generator name, including the generator's
   internal version component. Use the full ID again as the file stem.
   Install all seven files under `content/maps/ID/`, so the existing
   content mount resolves them for play, lobby and playback.
   Record these files separately as generated Neroxis inputs with
   their source version and the relative manifest of expected hashes.
3. Use the existing ordered map list, setup catalog and custom seat
   encoding. Add the scenario and terrain virtual paths and four army
   keys in numeric order to the private skirmish directory before the
   personalities table. Append the four-seat entry to fields.json.
   Give it the local title “Syrtis Plateau”, series “Neroxis”, water
   enabled and side 1024. Take each army number and X/Z pair in save
   order from [the points](../reference/fixtures/T525/markers.tsv).
   Use the same order for mass and hydrocarbon pairs. No axis flip or
   playable-area shift. This title is a picker label only.
4. For this exact ID allow only its literal scenario path in
   Play.ps1 and Maps.ps1. Keep every existing Atlas ID and path
   check. For this field show the embedded 256 by 256 generator PNG
   companion, using the whole canvas. Scale site overlays with side
   1024 and indicate the playable size separately. All other previews
   retain their current terrain readers. Keep the original quick start.
5. Record the four changed local files against the new recipe and
   recompute the sorted installation manifest. Before each launch
   check the exact seven case names, sizes, bytes and hashes against
   the tested profile. Reject a change even when the local manifest
   has been edited. Recheck the installation before publishing it.
   Reject an existing destination and an output inside either input.

## Checks

Rebuild twice. Verify both full inventories against the same recipe
after moving one copy. Exercise the native checks in both PowerShell
editions, custom setup for four seats, exact scenario, rejection of a
nearby ID, a one-byte map change and a missing companion. Inspect the
picker data and decoded preview and test an existing local field.
Use the [paired checks](2026-12-31-neroxis-input.md) to distinguish
controlled desktop evidence from an ordinary service match.
Report remaining faults or desktop fallbacks separately. No claim of
general version or seed coverage follows from this single field.
