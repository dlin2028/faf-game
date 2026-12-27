# Place the engineering pod at its own builder socket

For [T114](../reference/fixtures/T114/method.md) final1 the earlier
[deployment and docking change](2026-12-27-docking.md) brings the first
difference to beat 6, on entity 116. The UEL0301 engineer at 108
creates a UEA0003 pod at slot 19 with zero heading, pitch and roll.
A second object (ZXA0003, 117) attaches to that pod. The pod is
independent at tick 7 and reports the engineer as its parent at 50.
Preserve the timing and behavior of the mounted rules.

An independent specification reviewer verified the [T01 identities](../reference/fixtures/T01/pins.tsv),
[T06 file choice](../reference/fixtures/T06/access.tsv), UEL0301 and
UEA0003 consumers, and [T76 owner samples](../reference/fixtures/T76/identity-objects.tsv)
on 27 December 2026. These four operating points specify P in
[T76](../reference/fixtures/T76/interventions-files.tsv). Use the
[local frame convention](2026-12-27-attachment-frames.md) on the
25-control design. Keep the engine scale 0.17. Let `e = 2⁻²²`.
All rotations have zero Y and Z.

| Slot | Parent | Local XYZ | W, X |
| --- | ---: | --- | --- |
| 0 UEL0301 | −1 | −0.269158244, 6.01499987, −1.72718787 | 1−e/4, −1.68587391e−7 |
| 3 Torso | 0 | 7e/8, 0.044675868, 0.0793408081 | 1, −e |
| 18 AttachPoint | 0 | −e/8, 4.80732489, −2.2923367 | 1, e |
| 19 AttachSpecial01 | 3 | 1.83030283, 3.57286119, −0.230156913 | 1, e |

The capital P at 18 matters for the distinct transport interface.
Keep the build socket at 19. Neither socket has its own animation
channel. Preserve the independent walk, whose reference parent
movements have no verified compact equivalent. Recheck
[the prior interaction](../reference/fixtures/T76/interventions.md)
on entity 108 and unit 116 through beats 14–47. Reject any lost
matches, including the 68 previously disturbed updates. Require
recovery of both 116 and 117 on beats 6–13. Compare unaffected fields
and check the full set of 60,092 live entries before promotion.
