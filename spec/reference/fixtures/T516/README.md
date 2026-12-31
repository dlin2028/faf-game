# T516 · Loss of an XSL0104 over water

Two prior scouts made the difference visible in an ordinary replay.
The [ordered comparison](trials.tsv) for both sim-108 and sim-109
first differs at beat 274. The first unequal scheduled check is at
300. Both arms miss 167 states and three checks. The same installations
match every live state with three prior scouts, despite 515 differences
in the observed script sequence.

## Replay

Follow the [experiment](../../../changes/2026-12-31-seraphim-cargo.md)
and [paired runner](../../../../tools/differential/README.md).
Use separate directories and the pinned inputs for each reader.
Use the `cargoSeraphim` family for two and three scouts. Reuse
only the XSL0104 pairs from [T422](../T422/README.md) `cargoLand`
and `cargoLandScout` for zero and one. Compare the script and recording
digests, check the [reference reader](native.tsv) against its writer
and compare both arms [through beat 500](through-cap.tsv). All four
new recordings have 11 distinct reports, including beat 500.
Each reference run records one startup fault. The ordinary and
observed arms agree on their common streams through the cap.

All riders board at tick 41 and leave the carrier at 250. Use the
[actual loads](reads.tsv) with the [attachment events](visits.tsv)
to distinguish the death actions. Zero and one select 413. Two
select 412, which also has 66 frames. Three select 411.

## First wrong read

With two scouts, the first unequal control is the root at script
tick 265. At tick 267 the game creates the [sinking helper](sinkers.tsv)
at slot 0. Its [position and orientation](helpers.tsv) differ.
The call at slot 15 on the same tick is a [timer](selected.tsv).
The body still agrees when the rider [attaches to the helper](reattach.tsv)
at 274. The first displaced body is observable at script tick 275.
The unit disappears at 439 instead of 441. The four timer decisions
and the sequence of random draws still agree on this path.

On sim-109 apply one [diagnostic layer](files.tsv) at a time.
Replace each existing [binding](bindings.tsv) in place and append
new slots in numerical order. Use [local signed XYZ and WXYZ](inputs.tsv)
and the [binary32 columns](values.tsv) with the current model.
Expand a singleton across all frames. Otherwise take one value per
frame. Check each channel's little-endian SHA-256 and each file
digest. Leave clocks, other tracks and all unrelated inputs intact.

| Change | Two scouts, states unequal per arm | Two scouts, observed markers unequal | Three scouts, observed markers unequal |
| --- | ---: | ---: | ---: |
| Sim-109 | 167 | 1,075 | 515 |
| Root of 412 | 0 | 1,019 | 515 |
| Fold only | 167 | 1,075 | 514 |
| Both deaths | 0 | 7 | 2 |
| Both deaths and fold | 0 | 0 | 0 |

Correcting just the root restores the live comparison but moves
slot 6 [above the surface](samples.tsv) at tick 294. The
[45th draw](helper-draws.tsv) becomes a floating-point wait in place
of a lifetime of 153. Correcting both deaths restores the [water
decisions](water.tsv). The held fold still contributes to the exact
positions and directions read by the timers.

## Scope

The [29 control stages](consumer-stages.tsv) give the parent, rest,
scale, held fold, fractional death phase, controller contributions
and world transform. World XYZ and forward are measured. Full world
rotation is computed except where the helper supplied a direct
measurement. Check the [sampled stages](stages.tsv) against the
[fit counts](fit.tsv). The reconstruction omits the walking
contribution on 230 early samples. The later held and sinking
samples agree. Do not infer early walking parity from that calculation.

The combined layer matches 4,008 live states and views, 88 checks,
37,552 ordered entries, 11,175 markers and 198 random helper calls
on eight runs including the T422 controls. All eight have differences
in [views and entries after the cap](tails.tsv). These are private
diagnostic runs. They establish neither a complete outcome nor
a result for an installed successor.
