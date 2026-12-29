# T305 reference runs

Install actor-lab.mjs and reference.mjs together under tools/differential.
Use a current Windows x64 Node 24 installation. The reference reviewer needs
read access to the original installation and the FAF 3840 archives. Keep
the implementation workspace separate. The field generator works from
the specification alone.

## Independent field

From the repository root, supply a new directory for each field.

    node tools/differential/actor-lab.mjs C:/lab/flat flat
    node tools/differential/actor-lab.mjs C:/lab/slope slope

The recipe uses the T06 binary layout and Lua encodings, T01 ordered
default options and T113 trial 40 hashes. MatchSeed is 9821, Victory
is sandbox. Leave the two local human seats at (32,16,32) and (224,16,32),
factions 3 and 1, teams 2 and 3. Both belong to command source zero.
The generated files are match.lua and the map, descriptor and save under
mount/maps/actor_lab.v0001. A scenario generator supplies the fourth map
file, actor_lab_script.lua. The runner writes the supplied bytes unchanged.

The flat field is the original independent 256 by 256 Actor Lab. For
integer x and z from 0 through 256, store terrain height times 128 as
an unsigned little-endian 16-bit word at byte 50 + 2 * (257 * z + x).
At z of 144 and above, both variants have bed height 4 and water height
12. Otherwise flat terrain has height 16. The slope variant uses

    16 + max(0, min(48, x - 48, 208 - x)) / 8

The ramp therefore rises six units across 48 horizontal units, holds
between x 96 and 160, then descends to the original height at x 208.
The two fields have identical starts, match, descriptor and save.
The slope variant is a separate diagnostic. Keep its field identity
even if both scripts have the same digest.

## Reference reviewer only

Pass installation roots containing gamedata, a tool directory matching
spec/reproduction/pins.json, and a dedicated output directory outside
those roots and the repository. The optional --repo switch overrides
the inferred repository root. In PowerShell the following commands
verify the inputs first, then run one prepared scenario.

    $roots = @('--game','C:/install/game','--faf','C:/install/faf','--bin','C:/tools/engine')
    node tools/differential/reference.mjs --verify @roots
    $case = Get-Content C:/cases/walk-flat-a.json -Raw | ConvertFrom-Json
    node tools/differential/reference.mjs $case.id C:/cases/walk-flat-a.lua $case.digest $case.cap $case.field --out C:/lab/results @roots

The positional arguments are ID, script, SHA-256 of its exact bytes,
positive integer cap greater than five, and optional field (default flat).
Use a fresh ID per output directory. Run trusted local scenarios only.
The digest detects changed input bytes. The caller chooses the approved
scenario. The runner checks the ordered twenty-archive digest and binary
pins before launching and rechecks the files after use. It mounts the
generated field, nine FAF packages and eleven original archives in order.
It uses private local paths, separate empty profiles, below-normal priority,
hidden processes, no external service and no listening peer. Writer and
reader run one at a time under an exclusive output lock.

For walking tests initialize both armies, keep the commanders at home
on hold fire, and create land actors in order at tick 5. Log lines
DIFF|tick|marker with no tab or newline inside the payload. Finish
with DIFF|tick|end by the cap. Probe events recorded before the tick's
orders are script observations. GetPositionXYZ() returns the body.
Passing a numeric slot returns a world point. Convert GetOrientation()
from XYZW to WXYZ. GetCollisionExtents() gives an axis-aligned world box
with Min and Max, or no box. Bounds and watched points alone do not
demonstrate contact.

## Admission and outputs

The writer stops explicitly at the requested beat. The reader uses
the native recording, army zero views and ordered entries on every beat.
The runner requires no reference playback mismatch, an identical
registry of 5,334 records, identical markers, all writer states and
scheduled checks through the cap, and valid per-lane entry counts.
A cap is a bounded test. No terminal match outcome is inferred.

Keep private/ID local, including the recording, profiles, diagnostic logs,
launch metadata and tool copies. Release only reviewed measurements.
The screened/ID directory contains the following files.

- manifest.json records input and output digests, byte counts, provenance,
  the relative recording path, coverage, and startup and fault counts.
- state.txt and checks.txt contain beat and digest. Compare states from 0
  through the cap and scheduled checks at multiples of 50. Keep reader
  tails separate. The six initial 300-beat controls had differing tails.
- views.txt and entries.txt preserve native army-zero sequence order.
  Compare each beat's entire ordered list, including empty lanes.
- events.tsv keeps tick and marker in observed order. results.tsv records
  army, team and reported outcome, using a dash for no result.
- order.txt records registration order. access.tsv aggregates actual
  map and attachment model and action reads by provider and virtual path.

Inspect any tracebacks. T305's initial two-seat local runs showed one
SessionInit GetPreference startup warning in each process, also present
on previous Actor Lab controls. Report new scenario faults separately.
For each scenario validate the uninstrumented reference and its probe
through the same cap before attributing a difference to a candidate.
