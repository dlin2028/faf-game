# Air, naval and ground fire

Follow the [V2 weapon contract](../v2/README.md#weapon-queries)
and [T223 measured controls](../v2/weapons/controls.tsv).
Read unscaled local XYZ and signed WXYZ for the named paths
below. Retain every ancestor through slot zero, all other
selectors and the independent hull. Multiply each translation
once by the binary32 display scale when evaluating the model.
All numbers in the routes are zero-based slots. These cases
use no action on the shooter. Preserve actions on other actors.

## Controls

Use native body motion. On each aimed joint, postmultiply rest
by heading about positive local Y, then by negative pitch
about local X. Apply only the axes assigned to that joint.
Aim has priority 10. Sliders at priority 11 rotate the scaled
local Z offset by the resulting local rotation before adding
it to the translation. Combine with the active parent pose.
The first sampled return step follows the full recoil sample.
Clamp each step to zero. Keep controller clocks, activation,
target selection, spread and flight in the engine.

## Aircraft

Each [aircraft](../reference/fixtures/T228/method.md) has
a root at zero. All other exits are direct children. Aim on
each fighter muzzle independently. Bombers use no aim joint.
No rack recoils. Preserve shot order within a single tick.

| Unit | Slots | Exits in order | Direction at birth |
| --- | ---: | --- | --- |
| UAA0102 | 5 | 2, 1 | Firing solution |
| URA0102 | 4 | 1, 3 | Firing solution |
| XSA0102 | 4 | 2 | Firing solution |
| XRA0105 | 2 | 1 | Muzzle |
| URA0103 | 11 | 8, 4, 7, 3, 6, 2 | Bomb |
| UAA0103 | 6 | 0 | Bomb |
| UEA0103 | 4 | 3 four times | Bomb |
| XSA0103 | 4 | 2 | Bomb |

For UEA0103 compare the selected point with the first release.
The next three callbacks report the target unit origin. Exclude
child detonations when counting direct releases for URA0103.

## Surface and air contacts

Keep the [submarine](../reference/fixtures/T229/method.md)
torpedo outlets 4 and 5 directly under zero. UES0203 fires
4 and 5 on separate racks. URS0203 alternates 5 and 4 on one
rack. Both have a separate gun. Keep the reversed local yaw
frames on URS0103 slot 2 and XSS0103 slot 1. An identity rest
there can reverse the turn and change the first firing beat.

| Unit | Slots | Heading, pitch, aim | Muzzle order | Recoil slot |
| --- | ---: | --- | --- | --- |
| UES0203 | 13 | 2, 3, 12 | 12 | None |
| URS0203 | 7 | 1, 2, 6 | 6 | None |
| UAS0102 | 6 | 1, 2, 5 | 5 | None |
| URS0103 | 16 | 1, 6, 8 | 8 | 6 |
| URS0103 | 16 | 2, 7, 7 | 15, 14, 13, 12 | 7 |
| XSS0103 | 13 | 1, 3, 9 | 10, 8, 9 | None |
| XSS0103 | 13 | 2, 4, 12 | 11, 12 | 4 |

Use the [measured slider controls](../reference/fixtures/T229/controllers.tsv).
The absent XSS0103 main rack must stay absent. Keep the small
nonzero displacement at age five for URS0103 slot 7. Test
surface and air targets separately.

## Ground guns

Both [Seraphim guns](../reference/fixtures/T230/method.md)
use the chain 0 → 1 → 2. Apply heading to slot 1. Recoil at
slot 2 starts at −1 model unit. XSL0103 uses pitch at 1 and
exit 4 of five slots. Return at 0.43103450536727905 model units
per second. XSL0201 uses pitch at 2 and exit 7 of eight slots.
Return at 0.9615384936332703 model units per second. Check
the residual motion on the first shot and spread on XSL0103.

[UEB2204](../reference/fixtures/T231/method.md) has eight slots.
Heading uses 1, pitch and aim use 3. Alternate 4 → 6 and
5 → 7 below slot 3. Only the active rack recoils. Start at
−1 model unit with a return speed of 1.5625 model units per
second. Compare seven direct births separately from fragment
creation. Measure birth rotation independently of socket aim.

## Acceptance

Compare all 391 direct launches. Require provider reads for
each model promoted to a load. Recheck all 18 uninstrumented
windows including every live state, view, ordered entry and
scheduled check. UEB2204 exposes a failure that checks alone
miss. Repeat T114, T03, T07, AI, combat and transport and
recompute the ordered weapon survey. Fail on changed resources
outside the intended paths or any previously matching regression.
