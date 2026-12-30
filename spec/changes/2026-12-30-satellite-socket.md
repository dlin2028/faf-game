# T467 · Satellite socket after launch

Revisit [T402](2026-12-29-satellite-release.md) on the ordinary S52
recording. At state 21,502 compare the current Y of satellite proxy
30600179 and beam 5060005e as well as both previous poses. The
original-input position of the satellite proxy has word 41be8960.
Sim-100 gives 41be895f. The beam comparison alone cannot identify
the contributing model.

Group 304 already matches on the measured launch path. Group 305
has two existing unequal tracks there. Apply only the second
intervention from T402 to a separate directory above sim-102.
Use the exact 51 local samples in the T462 reviewer handoff.
Verify group 305 duration 3fd55555, scale 3d4ccccd, parent slots
0 and 4, signed rest words and channel identities for slots 4
and 5. Replace bindings 1 and 2 in place, preserving the root
and action timing. Preserve every other generated file.

Before considering a release, verify the load. Compare S52 with
and without this change using all available states, checks and
timed outcomes. Report 15,039, 21,502 and 28,088 independently.
A success requires restoration at both 21,502 and 21,503 with
no previously equal state or event lost. A shared cause for the
other windows requires a separate observation. Test S50 again if
this intervention is retained.

## Smaller control

At state 21,502 the measured slot 4 local Y differs at phase
42040001. The slot 5 local matches at both visible phases. Run
the same intervention first with only binding 1 replaced. Verify
the reference roster and functional rests for the shared FAF
model selected from units.nx2. The unrelated generated lower
detail model has only four slots. Do not bind the action to that
model. If slot 4 alone recovers this pair, retain slot 5 as a
separate measured difference without assigning it a failure.
