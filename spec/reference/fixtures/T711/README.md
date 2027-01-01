# T711 · Naval air defense

All [eight recordings](trials.tsv) matched installed sim-131 through
beat 400, including 3,208 states and views, 72 computed and stored
checks, 49,136 ordered entries and 2,874 markers. In all four pairs
observation preserved common behavior. Neither army had a final
result. All strict comparisons differed after the cap. The first
reference versus installed reader difference was a view and an
entry at 412 on the reverse URS0303 probe.

| Ship | Heading | Active anti-air mounts | Active paths | Births |
| --- | ---: | ---: | ---: | ---: |
| UAS0102 | 90° | 1 | 1 | 27 |
| UAS0303 | 90° | 2 | 2 | 3 |
| URS0303 | 90° | 2 | 8 | 8 |
| URS0303 | −90° | 4 | 10 | 10 |

The [declarations and calls](paths.tsv) cover seven anti-air mounts
and 19 distinct muzzle paths. The first three pairs covered 11 paths.
Reversing only the ship's heading activated the other eight. Both
left batteries also fired once on that approach. The missile
interceptors on the two carriers remained bound and silent.

UAS0303 has two weapons labelled AntiAirMissiles01. Their launch
order was 2, 1, 2. On URS0303 the front left slots fired in the
order 21, 24, 22, 23 on the eastward heading. Compare the
[launch sequence](shots.tsv) by unit, heading, tick and serial.
All 48 projectiles were aimed at airborne UEA0107. All started
at the queried muzzle with zero immediate velocity. Later motion
and particular damage sources were outside the probe.

Join `before`, `after`, `target` and the [sample references](samples.tsv)
to [world measurements](poses.tsv). A body holds XYZ and WXYZ.
Each slash-separated slot holds XYZ and forward XYZ. The body
and root of UEA0107 are separate from the requested aim.
A birth holds XYZ, WXYZ and velocity XYZ. Decode each group of
eight hex digits as one binary32 word in most significant digit
order, including [health](health.tsv). A dash indicates no reading.

The [40 parent records](parents.tsv) give local rest XYZ scaled
once, followed by unscaled WXYZ. No hull action appeared in the
observed reads. The target takeoff action, group 121, was read
once per trial. Its root channel is at rest in the static table.
Active masks, phase, slot rotations and controller order remain
unmeasured. These tests add targeting and firing observations for
three ships to [T684](../T684/operations.tsv).

Use the [case specification](../../../changes/2027-01-01-naval-air.md)
and the [paired procedure](../../../../tools/differential/README.md).
The match uses seed 9821 on the beach, with case seed 711.
The reference recorder used synchronous logging. The candidate
reader ran one batch per family with no overlay.

```powershell
node tools/differential/main.mjs plan --family fleetInterceptPilot --out "$work/pilot"
node tools/differential/main.mjs plan --family fleetIntercept --out "$work/rest"
node tools/differential/main.mjs plan --family fleetInterceptReverse --out "$work/reverse"
node --test tests/naval-air.test.mjs
```
