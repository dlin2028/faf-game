# T458 · Two S28 differences on separate clocks

Use the [ordinary recording](../T441/README.md), [interval procedure](../../../changes/2026-12-30-s28.md)
and [control requirements](../../../changes/2026-12-30-death-bindings.md).
The shortened runs below preserve the original commands. Their extra
state rows are counted separately. The spec reviewers kept the private
dumps and supplied screened functional measurements. The hashes of
[stock notes](stock/S28-diagnostics.tsv) and [target notes](target/pins.tsv)
include the final CRLF of each Markdown file. The body uses LF.

## Target position and the first check

At 8,110, the first different [path](stock/S28-8150-paths.tsv)
has nine cells in place of eight. The same actor starts at (1434,1193).
The [dying target](target/T458-target.md) crosses two rounding
boundaries. Its measured world position predicts the observed goal
rectangle on both arms. The previous and current buffers give the
same projection. The snapshot does not identify the exact buffer or
retain a target key on the path request.

The [two isolated tests](prefix.tsv) use installed sim-100 and the
[specified prefix](../../../changes/2026-12-30-navigation-target.md).
Both keep group 411's root. One adds Torso. The other adds Torso
and Turret. Each reads its one changed action four times, matches
all 9,001 states and 181 checks including 8,150 and has no native
mismatch. Even the three extra state rows match the reference
prefix. Torso suffices for the measured position. The [signed poses](target/controls.tsv)
also require Turret for rotation.

## Projectile creation and the first live state

The [later measurement](stock/S28-23958.md) finds only three
unequal entity keys among 5,045 entries at state 23,958. Each
projectile starts at a [previous-buffer hip position](stock/S28-23958-poses.tsv)
plus 0.5 on world Y. The completed state includes one step of motion.
Both arms have the same random table and cursor. Preserve the
distinction between the measured [birth and completed poses](stock/S28-23958-births.tsv)
and the inferred input direction, speed and draw attribution.
The [isolated death case](../T460/README.md) exposes this behavior
without playing the long game.

Run `node --test tests/stock-death-windows.test.mjs` for the
reference identities, paths, prefix comparisons and projectile keys.
Only a complete ordinary replay can establish recovery through the end.

## Full S28 playback

The [three ordinary runs](replay.tsv) share the same native
recording, sim-100 installation, orders and mounts apart from
the isolated action layers. Both interventions recover all
31,284 states and eight timed results. Group 341 alone leaves
one check unequal at 8,150. The combined 341 and 411 layer recovers
all 626 checks with zero native mismatches. Both interventions
produce the same state and sync streams, including the two final
reader states. The action reads are one for 341 and seven for 411
in the combined run. No additional controller change was necessary
on this recording.

These are isolated content comparisons. Track the installed
edition separately.
