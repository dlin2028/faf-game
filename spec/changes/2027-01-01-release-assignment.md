# T672 · Target assignment during release

In [T670](2027-01-01-other-passengers.md) the Aeon rider's selected
hip moves between the last unassigned frame at 260 and launch at 262.
Every acquisition in that experiment resolves to a single slot.
No head or left arm was the selected Cybran target. Test a narrower
instant before inferring whether missing motion affects a shot.

Reuse T670's map, spawn, transport, seed, slot routes, shot observations
and early fire permission. In two pairs sustain funding as in
[T665](2027-01-01-sustained-landing.md), once per rider. With URL0001
as passenger run two further pairs without the added grants. Issue an
ordinary direct attack from the waiting enemy at tick 258 or 259.
Use no predetermined target index.

Only in observed arms, take an extra frame on entry to the target
acquisition callback of weapons 2 and 6. Identify the invoking weapon,
its current entity and actual selected position before forwarding the
call with original arguments and return values. Preserve any missing
entity or unresolved XYZ. Distinguish an enabled beam from a dormant
attachment and distinguish army and entity when the shooter matches
the rider type. Check ordinary/probe neutrality through playback.
Compare sim-128 with the [T671](2027-01-01-other-landing-controls.md)
inputs. Isolate any live difference by phase and slot before release.
Retain misses and output after the cap separately.
