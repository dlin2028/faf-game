# T604 · Takeoff and early loss

Generate with `node tools/differential/main.mjs plan --family carrierLift --out <fresh-folder>`.
Use the [T604 procedure](../../../changes/2026-12-31-carrier-lift.md)
and the existing differential reference and candidate runners. Keep
the unmodified controller and probe recordings distinct. The eight
[identities](identities.tsv) bind scripts, actors, runtime and write/read
inputs. The reference reviewer used read-only FAF 3840 inputs. Only
screened simulation observations and numeric recipes are included.

## Result

Killing URA0104 at 136 while it carries UAL0303 exercises the held
takeoff after open. In the 11-scout probe the first measured position
error is already visible at 102 on slot 1. That difference does not
explain the live failure. At tick 175 the carrier samples slot 38
through 0/6/23/31/38. The first unequal channel on that path is the
local Y at 23 after group 193, followed by Z and rotation. World
position rounds together there. Forward differs and world XYZ
separates on 31. The terminal Y changes from 12.1857271194458 to
11.99207878112793 across the surface at 12. Draw 37 becomes an
integer lifetime of 193 in sim-118. The reference takes a floating
delay instead. Both the ordinary and observed arms first differ at
beat 179, then at scheduled check 200. Each loses 239 states, 239
views, 380 entries across 239 beats and five checks. The controls
with nine, six and zero scouts retain live agreement.

## Reconstruction

Use [paths](paths.tsv), [local stages](stages.tsv), [consumer points](points.tsv),
[timers](timers.tsv) and [draws](draws.tsv) together. XYZ and WXYZ
words are binary32, most significant byte first. World WXYZ in the
point table is derived. XYZ and forward are observed. Do not treat a
numeric helper argument as a successful named lookup. The numeric
timer observer supplies its own route. The controller and ordinary
arms use different scripts, compared within each provider for neutrality.

The [single-parent intervention](interventions.tsv) appends just slot
23 to group 193. Both failed live streams recover but 318 probe rows
differ. The full intervention also drops the extraneous slot 1 and
appends the seven measured channels in numeric order. All 4,008 live
states, 88 checks, 42,210 ordered entries and 13,985 markers agree.
No run is strict through shutdown. In [arms](arms.tsv) the Diff fields
count differing beats for the live and tail streams. In
[scores](scores.tsv) differentEntries counts differing ordered rows.
The case cap establishes no winner.

Verify with `node --test tests/differential-carrier-lift.test.mjs`.
