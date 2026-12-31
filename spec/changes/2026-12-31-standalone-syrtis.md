# T534 · Standalone replay on Syrtis Plateau

Reconstruct the shared inputs of [Neroxis Player](../reference/fixtures/T529/README.md)
independently. Use its sim-108 edition so both sides have exactly
the provider used in the private desktop matches. Keep sim-112
and the [additional menu lookup](../reference/fixtures/T533/README.md)
separate. The [acceptance criteria](../GOAL.md#acceptance-criteria)
require a fresh installation, actual input evidence, natural results
and playback.

## Build

1. Reproduce [T513 Independent](../reference/fixtures/T513/README.md)
   with only the specification, Node and the declared runtime
   inputs. A verified independent installation from this recipe
   can be the starting point. Verify every file and the exact
   sim-108 manifest. Keep all 6,561 entries intact, including the
   191 runtime files. Reject extra files, aliases, links, case
   mismatches, unexpected edits, nested or occupied destinations.
2. Generate [Syrtis Plateau](../reference/fixtures/T525/README.md)
   independently with the pinned Java and Neroxis 1.23.0 inputs.
   No player vault, other installation or network lookup supplies
   a field file. Cross-check all seven names, lengths and SHA-256
   values before copying to `content/maps/<mapName>/`. Append the
   four-seat scenario as number 62 using its full generator name
   and path, title Syrtis Plateau. Preserve the 61 earlier scenarios.
3. Draw the [38 field textures](2026-12-31-neroxis-surface.md)
   and [three desktop additions](2026-12-31-neroxis-desktop.md)
   using the specification paint recipes and the independent
   [raster and DDS encoder](../paint/reproduction/reproduce.mjs).
   Retain the measured scorch 003 binding. Check 41 unique
   additions totaling 21,741,940 bytes. Keep the other scorch
   and UI paths unchanged. No inputs from the production
   installer, production image code or Player output may be used.
4. Set the manifest revision to `reproduction-sim-108-syrtis`.
   Preserve every existing row, including its revision. For each
   of the 48 additions use the desktop row key order, source
   `reproduction`, reference `spec/reference/fixtures/T525/map.json`
   for the map and `spec/paint/neroxis` for the images, and the
   new manifest revision. Sort strictly by path and use the
   [desktop serializer](../reproduction/desktop.mjs). Count
   6,609 entries excluding the manifest. Authenticate all content
   and the manifest before publishing into a new directory, then
   relocate to another new directory and recheck before use.

## Cross-check

Use the installed Player only after the independent tree is
complete. Check the T529 manifest pin. Compare every shared path,
byte count and SHA-256, the complete scenario list and each runtime
row. Check the 14 remaining Player entries against its manifest.
These include its launchers, notice and the local session file.
Require separate physical files. A different registry root, an
unexpected archive or an unverified map invalidates the run.

Repeat [both T531 cases](2026-12-31-neroxis-ai.md) with the same
engine. Use isolated, initially empty process directories, preferences,
profiles, caches and vaults. Preserve undeclared reads and every
failed attempt. On each installation finish an AI game and play
both unchanged recordings through game end. The pinned T531 Player
captures may serve as the Player controls if all launch, input,
native recording and observation identities are checked again.
A control may not substitute for an independent launch.

For each setting check both writers and all four reader combinations.
Compare the first differing state and check including missing rows,
ordered army outcomes, decoded orders, authority, replay shutdown
and actual loaded inputs. Preserve delivery timing, any shutdown
advance differences and local error counts. Inspect the map reads
and the ordered registry. Separate engine trace coverage from
operating system access evidence. Negative checks must expose
a substituted map, changed entry, missing runtime or changed order.
A shared reader on this computer leaves ordinary service admission
and opposite-client playback requirements open.
