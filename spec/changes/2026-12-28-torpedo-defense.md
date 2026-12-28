# Launch torpedoes and defend against them

Extend [sim-43](../reproduction/sim-43.md) for three craft read in full
matches. Keep every prior edition, gameplay rule, clip, effect selector
and visible surface. Integrate only the live controls on LOD0. Preserve
the [confirmed absences](../inventory/attachments.md).

## What moves and fires

On 28 December the specification reviewer checked the [T01 pins](../reference/fixtures/T01/pins.tsv),
winning 3840 definitions, [weapon declarations](../inventory/attachments.jsonl)
and [case-sensitive slots](../inventory/attachment-reference.tsv). Every
outlet below mounts directly to hull 0. No turret, clip or recoil moves
these ports during play. The engine controls depth and heading. XAS0204
wakes use 3 and 2, exhausts 7 and 8. XRS0204 wakes retain 6, 7 and
Flare_Muzzle04 at 5. Keep the unassigned brackets where they are.

| Craft | Slots | Attack order | Defense | Target points |
| --- | ---: | --- | --- | --- |
| XES0102 | 6 | 2 four times | 1 then 5 together, range 10–25 | 5, 1, 0 |
| XAS0204 | 9 | 2, 3, 2, 3 | 5 and 6 independently, range 10–32 | default |
| XRS0204 | 8 | 6, 7, 1 twice | 2 then 3 together, range 5–25 | 2, 0 |

Use the mounted packages for timing and acquisition. Attacks repeat
the port cycle at 0.4 second intervals. XAS0204 has two independently
targeting weapons labeled `AntiTorpedo01`. Inspect them by index.
The other two defenses release paired charges with radius 5.

## Parent-local placement

Divide each ordered XYZ triple by the stated decimal scale, then round
once to binary32. Round each WXYZ component once. Use the identity
where omitted. Let h = 2⁻²⁴ and use (1−h, h, 0, 0) on the two level
hulls. Keep every other control at its current world rest point.

| Craft and scale | Slot and selector | XYZ | WXYZ |
| --- | --- | --- | --- |
| XES0102 0.07 | 0 | 0.000049087927, 0, 0 | level |
| | 1 Anti_Torpedo_Right | −0.16442998, 0.056278762, 0.002261058 | 0.70710677, 0, −0.70710677, 0 |
| | 2 Projectile01 | −0.0019847688, −0.07881389, 1.03917866 | |
| | 5 Anti_Torpedo_Left | 0.16444141, 0.056293286, 0.002250139 | 0.7071067, 0, 0.7071068, 0 |
| XAS0204 0.055 | 0 | 0, 0, 0 | 0.99904823, −0.043619305, 0, 0 |
| | 2 Projectile_Front_Right | 0.19669213, −0.11856627, 1.27986 | 0.99904823, 0.04361938, 0, 0 |
| | 3 Projectile_Front_Left | −0.20213461, −0.11856627, 1.27986 | same as 2 |
| | 5 Projectile_Right_Center01 | 0.26647892, −0.015413218, 0.20336605 | 0.7064337, 0.030843476, 0.70643383, 0.030843476 |
| | 6 Projectile_Left_Center01 | −0.2669642, −0.015413179, 0.20336605 | 0.7064338, 0.030843727, −0.7064337, −0.030843727 |
| XRS0204 0.04 | 0 | 0, 0, 0 | level |
| | 1 Torpedo_Muzzle03 | −0.17636, −0.106512375, 0.9850685 | |
| | 2 Flare_Muzzle01 | 0, 0.082, 0.007999854 | 0.5000001, −0.49999994, 0.49999988, −0.49999994 |
| | 3 Flare_Muzzle02 | 0, 0.082, −0.08800015 | 0.50000006, −0.5, −0.49999994, 0.5 |
| | 6 Torpedo_Muzzle01 | 0, −0.025798874, 0.9850685 | |
| | 7 Torpedo_Muzzle02 | 0.17635962, −0.106512375, 0.9850685 | |

## Observable result

Reuse the T113 two-army field, seed 9821. Hold both commanders. Create
each attacker at tick 5 at X112 Z172, XES0102 on Water Y12 and the other
two on Sub Y8. Attack at tick 8. First use a held UES0302 at X112 Z214
with a held UES0103 spotter at X105 Z207. Stop at 250. Then omit the
spotter and face an active XES0102 at X112 Z202 heading back toward the
attacker. Order both to attack. Stop at 160. Require the full live
state, check, view and ordered entry streams to agree with both
repeatable reference readers. Each sim-43 reading first differs at
beat 10, check 50.

In craft order above, the held ship finishes on 49,000, 49,110 and
48,720 HP. The two-way pairs finish on 1,440/1,440, 760/1,550 and
310/1,325 HP. The first two defenses fire at 30, the third at 38.
No actor dies or changes layer. These observations constrain the
test only. Do not encode them in the generated content.
