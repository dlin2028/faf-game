# T476 · Transport loss and the XEL0305 muzzle

The [first T468 trial](2026-12-30-death-targets.md) recovered the
48 observed target getters. It left [42 differences](../reference/fixtures/T468/residual.tsv)
at slots 7 and 13 of XEL0305 after carrier destruction.
The differences occur at script ticks 265 through 285 inclusive.

In group 309 keep the existing root, torso and turret corrections.
Append the signed functional local channel of Turret_Barrel at
7, then Muzzle at 13, using the measured parent slots and scale.
Check the generated labels, rest words, channel digests and action
duration first. Retain group 310 at its existing held phase zero.
The aim controller applies a separate pitch at slot 7. At tick 265
its scalar word is 3aa31200 and the observed WXYZ contribution is
3f7ffffd ba2311ff 00000000 00000000. In the evaluation convention
compose it before the local quaternion, keeping the contribution
outside the action. Verify the parent and then its child, including
the ten later samples that differ with only the parent corrected.

Use the original six recordings with the same runtime and installed
sim-102. Compare with and without these two additional local channels.
Require all 42 observations recovered, the 48 target readings still
matching, all live states, scheduled checks, ordered entries and
markers unchanged or restored. Retain the unobserved alternate
group 308 separately when selecting the installed changes.
