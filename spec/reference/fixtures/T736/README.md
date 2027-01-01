# Megalith construction and the five one-shot producers

Use the [orders and comparison rules](../../../changes/2027-01-01-mobile-egg-production.md)
with the T637 Syrtis terrain and seed 9821. Generate the two plans from
the repository root.

```powershell
node tools/differential/main.mjs plan --family eggPilot --out out/eggPilot
node tools/differential/main.mjs plan --family eggRest --out out/eggRest
```

All [twelve recordings](arms.tsv) matched [installed sim-132](readers.tsv)
through beat 800 across 9,612 states and views, 262,910 ordered entries and
204 computed checks. One XRL0005 probe lacks the stored report at 800.
The other 203 are present. All six ordinary runs and the DRLK005 probe
also matched every marker. Each ordinary and instrumented pair agreed on
the shared stream, 16,831 markers in total. See [loads](loads.tsv) and
[post-cap differences](suffix.tsv). No strict tail matched. The armies
remained unresolved. These local tests use controlled map mounts and
synchronous logging on the reference side.

## Completion and interruption

Every egg first appeared as entity 2 at poll 82. At 84 it reached
0.10000000149011612. Each [recipe](recipes.tsv) produced one mobile unit
at (708.5, 36.9609375, 500.5) with identity rotation. [Birth ticks](paired.tsv)
were 164 for XRL0004, 240 for XRL0002, 384 for DRLK005, 514 for XRL0005
and 564 for XRL0003. All outputs were present at 798. DRLK001 and URL0304
[changed height and tilt](output-poses.tsv) one tick after birth.

Stopping XRL0004 after poll 120 [preserved entity 2](interruption.tsv).
Its fraction held at 0.50500005483627319 through 124 and then declined.
At 140 the placement check returned false. The builder reacquired 2 at
142 with progress 0.5027502179145813. Growth resumed at 143. Only helpers
6 and 13 remained from the first attempt. Ten more joined. Output 25
appeared at 187. The other orders produced entity 15. See [orders](orders.tsv).

## Measuring the points

Poses use binary32 XYZ WXYZ. [Controller rows](pose-stages.tsv.gz) have
observed XYZ and forward. World rotations are reconstructed. Join actor
0 and 42 to keys 1–2 at tick 5 and 3–4 thereafter. Egg slots 0–3 use keys
5–8 before birth, then 9 + 4 × (poll − birth) + slot. Apply [rest](rest.tsv)
and the [opening control](opening.tsv) with phase equal to 30 times the
observed animation time capped at 20. Opening is visible at age 1,
reaches the end at 67 and holds. Root translation decreases by 0.5 in
unscaled local Y each tick from 68 through 107. Destruction is observed
at 108 and absence at 109.

The [reference reconstruction](pose-check.tsv) covers 18,388 actor and
egg readings. [Sim-132](closures.tsv) matches 12,976 of them. The
[5,412 differences](differences.tsv) are all on egg shell slots 1–3,
starting at tick 82, row 659, entity 2, slot 1 on four recipes and the
retry. DRLK005 matches. The output uses the egg body and the slide
controls root 0. These tests found no simulation decision that depended
on shell coordinates. Damage during opening could select a numeric
emitter slot. It remains untested.

[Helper polls](helper-samples.tsv) reference inclusive sample ranges in
[helper poses](helper-poses.tsv.gz). Point ordinals advance in steps of
four. The 19,654 polls include [first sightings](helper-starts.tsv) and
[endpoint changes](helper-transitions.tsv). Arm rotation remains unknown.
No direct query or beam hook fired. The 104 random calls observed per
probe cannot be attributed to the moving endpoint from these samples.
