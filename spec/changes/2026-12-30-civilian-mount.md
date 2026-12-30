# T471 · XAC1401 and the shared civilian mount

[Land group 3](2026-12-30-uncovered-land.md) places XAC1401
as actor seven at 144,16,124. The ordinary and observer replays on
installed sim-102 first differ at completed tick 5 in entity
50000001. Each has 99 unequal states, views and ordered rows
with two unequal scheduled checks. The entity persists through
103. XAC1401 receives OnDestroy on 104 and is gone on 105.
Test the connection directly by changing only that actor's mount.

The V2 [roster](../v2/attachments/roster.tsv) and
[control measurements](../v2/attachments/controls.tsv) require
the following. The actor has one slot, zero. Its selector
is UAC1401, case sensitive, parent −1, scale 3dcccccd.
Its unscaled local XYZ is zero. Its local WXYZ is 3f7fffff
33b504f3 00000000 00000000. These are signed binary32
words. Preserve that orientation exactly even though normalising
or rounding toward identity would change it very little. Use
the same functional orientation as the existing UAC1401
civilian mount. Keep the XAC1401 path and independent artwork.
No new model dependency, script or gameplay parameter is needed.

Verify the exact root on the generated model. Require changes
only at its tested path. Check both recordings again, including
the ordered entry, marker agreement, checks, endpoints and
sampled actor-seven position and direction. Separate the other
seven actors' point residuals and any changes after the live
interval. Check ordinary playback again on an installed kit.
