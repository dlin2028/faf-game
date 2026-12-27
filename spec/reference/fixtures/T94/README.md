# T94 · Does remote water change the initial state?

See [the twelve results](findings.md) and [admission procedure](run.md)
alongside the original offline fixture and predictions.

[T92](../T92/README.md) found agreement among B, D and W. DW alone in
that comparison changed the state at beat 0 and the reported navigation
counts. Both scheduled checks and the army 0 view agreed. The effect
survived a change of start. The flag alone, dry relief alone and any
arbitrary map byte change each fail as sufficient explanations there.
The source of the changed state remains unknown.

## Inputs and units

Use [T92's generator](../T92/stage.mjs) for every common byte, including
the four Lua files, seed 9821, typed defaults and virtual test ID.
D and DW here reproduce the respective T92 inputs. Keep one diagnostic
mount at a time. Never install these maps in the playable set.

Use [format 60](../../map-contract.md), little endian, zero-based offsets.
The terrain has 509704 bytes. For integer vertices x,z in 0 through 256,
store a u16 at `262322 + 2 * (257*z + x)`. In world units each word
represents its value divided by 128. Use the T92 remote depression at
A = (128,32) or the reserved site R = (136,40). With d the greater
absolute coordinate difference from the center, use word 1792 at d up
to 3, words 1856, 1920, 1984 at 4, 5, 6, and word 2048 elsewhere.
R replaces A entirely. The translated 13 by 13 vertex square fits inside
one 16 by 16 block aligned at the origin. A crosses block boundaries.
This choice probes sensitivity to location without assuming a grid size.

Write the enabled byte at 394520 and the exact f32 surface `q/128` at
394521. Keep deep and abyss at 8 and 5. Only P changes the first
preview pixel's blue byte at 162 from 32 to 33. No local water bodies.
Every other byte equals D outside the listed fields.

| Arm | Site | Enabled | q | Maximum depth in 1/128 | Wet vertices | Level vertices | Fully wet cells | Cells with any wet corner |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| D | A | 0 | 1920 | off | 0 | 0 | 0 | 0 |
| DW | A | 1 | 1920 | 128 | 81 | 40 | 64 | 100 |
| P | A | 1 | 1920 | 128 | 81 | 40 | 64 | 100 |
| L0 | A | 0 | 1791 | off | 0 | 0 | 0 | 0 |
| S0 | A | 0 | 1793 | off | 0 | 0 | 0 | 0 |
| L | A | 1 | 1791 | -1 | 0 | 0 | 0 | 0 |
| E | A | 1 | 1792 | 0 | 0 | 49 | 0 | 0 |
| S | A | 1 | 1793 | 1 | 49 | 0 | 36 | 64 |
| H | A | 1 | 1855 | 63 | 49 | 0 | 36 | 64 |
| J | A | 1 | 1919 | 127 | 81 | 0 | 64 | 100 |
| RD | R | 0 | 1920 | off | 0 | 0 | 0 | 0 |
| RW | R | 1 | 1920 | 128 | 81 | 40 | 64 | 100 |

Count a vertex as wet only for an enabled plane strictly above ground.
Count equality separately. A fully wet cell has four wet corners.
These are geometric diagnostics. [Terrain queries](../../terrain.md)
distinguish touching the plane from standing above it. Neither these
counts nor the 16-cell blocks define an engine navigation rule.

## Predictions frozen before measurement

Compare each arm to D. Let 1 mean its state at beat 0 differs from D
and 0 mean equality. Predict 0 for D, L0, S0, L and RD. Predict 1
for DW, P and RW. Require P to match DW exactly. Predict equality
to D for all states 1 through 75, checks 0 and 50, and every live army
0 packet, lane and entry, including beat 0. Compare digests by equality
only. A 1 does not imply equality to DW.

**Primary prediction.** A positive depth anywhere on this pad suffices.
The cheapest new contrast is L against S with L0 and S0 as disabled
controls. E tests contact alone. Read the five bits in E, S, H, J, DW
order. Keep the first rejected prediction even when a rival survives.

| Candidate rule | Predicted bits | What distinguishes it |
| --- | --- | --- |
| Contact suffices | `11111` | E already differs. |
| Any positive depth suffices | `01111` | S differs and E matches. |
| A threshold above 1 through 63 raw units | `00111` | H differs despite the same wet vertices and cells as S. |
| A threshold above 63 through 127 raw units | `00011` | J adds a wet ring. Area and depth remain confounded. |
| A threshold above 127 through 128 raw units | `00001` | DW adds contact on the next ring without adding wet vertices to J. |

These are intervals for a monotone onset on the measured grid. A smaller
positive threshold than the sample step is unresolved. Fractional
shoreline and submerged volume can change even when corner counts agree.
A changed state with unchanged counts rules out those counts alone.

**Independent navigation test.** Keep the ordered five counters for
each of Air, Amphibious, Hover, Land and Water as a single 25-integer
tuple N in T92 order. Predict D = L0 = S0 = L = RD and DW = P for N,
with DW different from D. Record the same five bits separately for N
relative to D. Test whether these bits match the state bits. Also compare
every pair within the study. Equal N with unequal initial states rejects
N as sufficient to predict state. Unequal N with equal initial states
rejects a required one-to-one relationship. Both tests use all 25 fields.
Neither agreement nor failure establishes a causal role for navigation.

**Held prediction.** RD must match D. RW versus RD should change only
the initial state among live streams and change N. The stronger prediction
is that RW retains DW's exact initial state while N differs from DW,
because translation preserves depths but changes grid alignment. Test
these two equalities separately. A miss rejects that extension even
when the broad onset prediction transfers. Report both. Never infer an
original layout, hidden actor, or simulation correction from these arms.
