# T566 · Live and wreckage poses for power structures

Follow [T564](2026-12-31-power-wrecks.md). The ordinary arms
agree on sim-114. Its paired probe differs on 793 rows. All four
owners get distinct props and all four copy calls return true.
The two measured death actions are active. Observe wreck slots at
the copy, emission and two following ticks. Treat prop controls
as functional inputs separate from unit controllers.

## Live units

Use the screened T564 unit controls. For URB1201 bind Panels 1
and FX 2, for XSB1101 Orb 1, for XSB1201 B01 1, and for XSB1301
Orb 1 and TargetBone01, TargetBone02, TargetBone03 2–4. All
descend immediately from 0. Keep existing root local transforms.
Check T562 and T564 agree on every unscaled XYZ and WXYZ,
parent and scale. Use the exact model spellings for the previous
Lug slots. The three target names alone do not establish an aim
query. The probe observes their numeric poses on both objects.

Retain both active death clocks, names and root tracks. Append
the screened local-transform requirement for B01 in group 369
and Orb in 371 as track 1. Decode X, Y, Z, QW, QX, QY, QZ as
binary32 words in sample order. Repeat a single constant word
over all frames. Require 101 samples over the existing duration
for 369 and 151 for 371. Neither retime nor normalize. At
fractional phases use the existing engine. The XSB1301 rotation
about positive Y precedes the death contribution. Reversing
those contributions changes the first recorded point at 76.
The XSB1101 destruction case has no active clock.

## Wreckage

In every numeric joint of these four structures, including 0,
keep the live local translation and rotation separate from
the three observed inverse basis axes and inverse origin. Use
the twelve screened binary32 words in row order, X, Y, Z then
the first three components of the inverse origin. Preserve
signed zeros. Complete the affine rows with 0, 0, 0 and 1
respectively. Use the existing model scale once. Reject a
partial basis, non-finite data, wrong name or changed parent.
Do not introduce another object, observer, dependency or
animation into a delivered client. Preserve independent geometry.

## Isolation

Run the same recordings on successive diagnostic layers over
pinned sim-114. First change the four live frame sets. Then add
the two action paths. Finally retain those and apply the twelve
screened prop frames. Compare each set of unit, slot, prop,
emitter and delayed readings. Preserve results from unchanged
ordinary arms and keep a count of all differences per stage.
Verify the [T562 production controls](2026-12-31-power-controls.md)
together with the seven new slots. Confirm on an installed
edition with the full regression. A changed pose alone is not
a demonstrated change to state.
