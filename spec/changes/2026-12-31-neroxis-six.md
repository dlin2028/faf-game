# T538 · Six starts and a signed seed

Run a second isolated [Neroxis 1.23.0 generation](2026-12-31-neroxis-input.md).
This is a local S4 case. The ordinary peer has only T525 in
its tested vault. Do not install this case there. Use **Syrtis Six**
as the independent display name.

## Field identity

* Encode −452609573432825669 as an eight-byte signed big-endian
  integer, hex `f9b801fdb19868bb`. The ten option bytes are
  `06080200091505001959`. Encode each sequence separately using
  lowercase Base32 without padding. Join the generator family,
  version and tokens as
  `neroxis_map_generator_1.23.0_7g4ad7nrtbulw_ayeaeaajcucqagkz`.
* Parse and generate in separate processes with the [T525 runtime](../reference/fixtures/T525/README.md).
  Keep the signed seed token exact, checking it before parsing JSON.
  Require the [measured parameters](../reference/fixtures/T538/map.json)
  including POINT2, 512 units, six starts and two teams. Reject
  mistaken sign, float rounding, incorrect casing or combination,
  trailing version suffix, unknown version and unexpected output.
* Require seven regular files, two nested directories, no aliases,
  links, extra files or partial results. The ordered file list totals
  4,594,010 bytes. Use the T525 JSON digest method. Expect
  `1cff1f1a21576c9ca06bd812c8fea7cce8bb6bc8eb01a3783695e30b868f9281`.
  Retain separate T525 and T538 file identities. The scenario script
  matches by digest. This does not justify substituting any file.
* The full playable square runs from 0 to 512 in X and Z. Preserve
  the [ordered markers](../reference/fixtures/T538/markers.tsv),
  including all six player positions, 72 mass points and six hydro
  sites. Keep no-rush radius 50 and all twelve offsets at zero.
  Use the map's FFA army list ARMY_1 through ARMY_6 in order and
  the extra names ARMY_17 and NEUTRAL_CIVILIAN under T531 rules.
  Teams using starts 1/3/5 against 2/4/6 face each other.

## Checks

Validate both generated names independently. Require a different
field for each name and reject an inventory moved under the other
name. Reproduce the exact case from the pinned jar in a new area.
Compare actual terrain, prop and scenario inputs and verify every
slot in local paired play, including every state, report, outcome,
end and replay. Track missing inputs and differences in the
same format as [T537](2026-12-31-neroxis-rosters.md).
A new registration leaves service delivery unverified.

## Coexistence with the four-start field

Create a new profile on the checked [T536](2026-12-31-neroxis-112.md)
installation. Validate it and the separate generated six-seat
folder before copying any file. Preserve all 62 earlier scenarios
and append the measured six-start case as number 63. No replacement
or additional revision suffix is permitted.

1. Extend the launcher and picker with the exact case-sensitive
   binding from each map ID to its own scenario and inventory.
   Each generated field uses the normal mounted content directory.
   Check actual bytes before loading, including on a replay plan.
   Keep the existing independent Player negotiation, adapter,
   Atlas lookup and replay conventions.
2. Append a picker entry with title Syrtis Six, description
   “Six starts in three opposing pairs on a 512-unit field.”,
   side 512, wet true and series Neroxis. Use start index, X
   and Z in numeric start order. Use X and Z in save order for
   the mass and hydro entries. Read the six-seat generator's
   own 256 by 256 preview. Do not mix expansion markers with
   deposits. Save rows 86 to 89 and 90 to 93 reuse four expansion
   names. Preserve the generator file without collapsing either
   set in the source measurements.
3. Add one local session row with the full scenario and terrain
   paths, then the ordered six army names. Use the same spacing,
   delimiters and newline convention as T536. Retain the common
   typed options and match serializer. Verify the active roster
   separately from the two extra armies.
4. Only Play.ps1, Maps.ps1, fields.json and content/field/session.lua
   may change among installed entries. Keep their source and version,
   point the four references to `tools/neroxis-library.mjs`, and
   preserve all other entries. Add seven new rows using the T525
   key order and the [T538 data source](../reference/fixtures/T538/map.json).
   Sort and serialize as in T536. Require the pinned result, verify
   the entire draft and check the published installation again.
5. Reject cross-linked slots, names, launch paths, teams or registry
   entries. Plans for both maps must pass in Windows PowerShell
   and PowerShell 7. The headless six-seat case must reach a
   natural result under the stated conditions for game coverage.
   Map generation, planning, headless play and desktop rendering
   are separate observations.
