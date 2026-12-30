# T486 · Isolating upgrade point differences

Apply the [measurement requirements](../../../changes/2026-12-30-extractor-controls.md)
to the unchanged [T484 recordings](../T484/recordings.tsv). The
[diagnostic layers](layers.tsv) use sim-104, the same engine and
independently generated surfaces. An isolated result cannot credit
an installed edition.

## What changed

| Layer | Cases | Unequal readings before | After |
| --- | ---: | ---: | ---: |
| rest | Mass pair | 16,479 | 10,050 |
| motion | Mass and shield pairs | 21,264 | 0 |
| signed | Mass and shield pairs | 21,264 | 0 |
| scout | Second land support pair | 40 | 0 |
| local | All eleven pairs | 21,304 | 0 |

The [rest controls](upgrade/rest.tsv) change 33 children, including
22 parents. This resolves the [first product difference](differences.tsv)
at tick 13. URB1302 then differs at 14 during the held pump frame.
The other three products first differ at 1,950 after completion.
The source units have their own controls. The motion layer uses
61 bindings. Adding the two signed orientation bindings restores
25 projected rotations invisible to a forward-vector check.
Twelve more channels restore 1,788 active locals that round to
equal world transforms on these samples.

On URL0101, slot 14 corrects all 40 unequal readings. Slot 7
also needs correction for 38 [local differences](url0101/local-verify.tsv).
The [walk phases](url0101/fit.tsv) are fitted to observed slots
0–13. Their use is limited to verifying these samples.

The final [intervention](interventions.tsv) uses four generated
models and ten actions. It agrees on all 680,269 measured XYZ and
forward readings, every live state and check and all ordered events.
None of the 22 recordings passes both tails. The first attempt at
the motion layer failed preflight because four listed models were
absent from the staging directory. The rerun used all twelve listed
files with their existing digests.

## Reconstruct the checks

Use the [75 bindings](upgrade/local-inputs.tsv), their
[values](upgrade/local-values.tsv) and one [shared digest](upgrade/local-reuse.tsv).
Include both the URL0101 [parent](url0101/parent-inputs.tsv) and
[child](url0101/minimal-inputs.tsv). Resolve the corresponding values
in the same directories. Payload digests use little-endian binary32
XYZ WXYZ in frame order. The frame count and duration stay fixed.

The [clock table](upgrade/clocks.tsv) records pre-order script samples.
Treat dashes as inactive. The upgrade frame coordinate uses binary32
division of the last frame index by duration, then binary32 multiplication
by the observed time. The displayed upgrade rate is zero. The clock
holds at ticks 31–46 and advances at 47. The pump coordinates are
fitted. URB1202 composes its pump before the upgrade. UEB4202 composes
the two rotor controls on their respective slots before the upgrade.
See the [intermediate samples](upgrade/stages.tsv) and the
[local corrections](upgrade/local-stages.tsv).

Start the rotor magnitude at zero on tick 5 with no active rotor
stage. At every later tick add binary32(10 × binary32(0.0017453292)).
Round the sum to binary32 and, if above binary32 π, subtract twice
that π and round again. Use the negative angle about local Z on slot
1 and the positive angle about Y on slot 2. Retain signed zeros in
the axis components. Compose the rotor with the local orientation
and preserve translation.

For each actor, use script tick order then ascending slot order.
For the [local digest](upgrade/local-verify.tsv), emit the accumulated
local after each active controller in order, including unchanged
slots. For the world digest emit one final world transform per slot.
Write each XYZ WXYZ as seven lowercase eight-digit binary32 hex words
separated by spaces, with LF after each row, no header. Hash UTF-8
with SHA-256. The checks cover 20,287 controller stages and 24,261
world poses. These signed transforms are projections. The native
observations directly measured point position and forward direction.
