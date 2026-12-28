# Apply the child root when a tree splits

Extend the [split-pine rule](2026-12-27-split-pine.md) to the 61
distinct children of 655 [observed creations](../reference/fixtures/T08/children.tsv).
A specification reviewer used the pinned [reference](../reference/fixtures/T01/pins.tsv)
read-only and checked the gameplay adjustments with scfa-re's native
inversion and scaling. This concerns the child root only. Keep the
group, its markers, order of creation, drawing and surface unchanged.
Do not infer any group layout.

## Single-root rule

Only use the observed level-zero paths. Each has one root. Use an
X pitch of −π/2 at the origin except as listed. These are the ordinary
families at the origin.

* Desert cactus01 sizes 1 and 2.
* Evergreen brch01 and oak01 sizes 1–3, pine07 plain and sizes 2 and 3.
* Redrocks redtree01, tropical ficus01 and ficus02 and tundra
  tund_pine01 sizes 1–3. Both tropical palm families use sizes 1–5.

Set both rest and local translation to each listed gameplay offset
divided by the decimal scale and rounded once to binary32. Unlisted
components are zero.

| Family | Sizes | Offset | Scale |
| --- | --- | --- | ---: |
| desert cactus01 | 3 | Z +1.3330444748e−10 | .018 |
| evergreen dc01 | 1–3 | X +8.6644837438e−9 | .06 |
| evergreen pine06_big, pine06_big_v1 | plain, 2, 3 | Z +9.6644453151e−9 | .08 |
| evergreen pine06_v1, pine06_v2 | plain, 2, 3 | Z +6.040278322e−9 | .05 |
| swamp cypress01 | 1–3 | X and Y +4.6541894783e−10 | .05 |
| lava dead01 | 2, 3 | X −9.7697759047e−5, Y +6.0526798099e−19, Z −9.7707649693e−5 | .06 |

Desert manzanita01 and lava dead01 use +1.685874053692e−7 radians
for sizes 1–3. Redrocks carotenoid01 sizes 1–3 use −1.571025352763,
−1.850493710486 and −1.256637371374 respectively. These nine include
the two offset dead01 children above.

For angle a store binary32 WXYZ (cos(a/2), sin(a/2), +0, +0).
Use the ordinary inverse pitch with negative zero in zero-based
lanes 1 and 8 of the stored matrix for the 59 angles at or above
−π/2. Leave lanes 2 and 4 positive. The two angles below −π/2 use
positive zero throughout those four lanes. Distinguish this convention
explicitly in the design record so previous editions stay reproducible.
It gives the measured signs on the inverse quaternion. No change in
a match result is attributed to zero signs alone.

## Controls

Require exact coverage of T08 children, both independent encoders,
unchanged surfaces and all unrelated paths. Compare against the same
[T28 interactions](../reference/fixtures/T28/README.md) and
[T89 starts](../reference/fixtures/T89/README.md) as sim-42.
With the original group held fixed require the updated children to
preserve the reference states and checks. With an independent group
compare against the matching group-only substitution where available.
Report differences against the full reference separately. A correct
child root does not establish a correct parent or a complete match.

## Transfer decision for sim-43

Keep the tested rule here for future use. Leave the installed trees as
in sim-42. The isolated child substitution preserved 608 live states,
35 later rows and 16 checks on each of two fixed providers across
SCMP_001, 006, 010, 020, 029, 030, 033 and 035. Replacing only the
groups with independent groups reproduced the SCMP_020 check failure
at 50 and the additional SCMP_029 difference at 37, even with the
original children. Thus these results depend on which parent is held
fixed. No relative transform of an original group was obtained.

| Independent package, same 54 private maps | Exact starts | Differing live states | Failed checks |
| --- | ---: | ---: | ---: |
| Sim-42 | 19 | 486 | 0 |
| New children | 19 | 488 | 1 |
| New children and matching pitch on each authored marker | 19 | 486 | 0 |

The child-only transfer also lost beat 37 on SCMP_036. For the third
trial, apply each child's pitch as the corresponding marker's local
and rest pitch, without moving the marker. That restores all three
prior matches but does not improve on sim-42. The 20 T28 interactions
were unchanged in all three counts, with 7 exact, 329 unequal states
and 21 unequal checks. The marker trial changed eight values on
SCMP_033 relative to its earlier group-only control. Neither proposal
qualifies for the standalone package.
