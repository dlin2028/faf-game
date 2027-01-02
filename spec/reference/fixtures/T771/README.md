# T771 · How engineering helpers respond to their owners

The two [owners received orders](orders.tsv). None went directly to
the four helpers. Each helper worked on the intended repair, stopped
and resumed on the same lifetime. The UEF pod also joined the reclaim.
These [nine observations](service.tsv) include two UEF controls and
seven previously untested operations in [T706](../T706/operations.tsv).

| Helper | Entity | Repair with rising HP | Stopped | Resumed | Full HP |
| --- | ---: | ---: | ---: | ---: | ---: |
| UEA0003 | 6 | 86 | 100 | 107 | 126 |
| URA0001O | 8 | 94 | 103 | 115 | 145 |
| URA0002O | 9 | 94 | 103 | 113 | 145 |
| URA0003O | 10 | 94 | 103 | 113 | 145 |

These are script ticks. The [lifetimes](lanes.tsv) also record the
completed native beats. Join by entity and serial. [Guard and ownership](links.tsv)
alone cannot show work. At tick 100 the bots still repaired. They
stopped three ticks later. The same objects returned after the owners'
new orders at 104. Use [work states](services.tsv.gz) and [target health](health.tsv)
to check each response.

## Reclaim

The owner reclaimed structure 5 on ticks 181–190. The pod joined it on
183–190. Actor progress stayed zero throughout both intervals. The
structure fell from 555.20001220703125 HP at 182 to 17.600053787231445
at 190. Its [reclaim callback](callbacks.tsv) credited the owner at
191 and the structure disappeared. This proves joint activity only.
At 194 the pod worked on a different target. The overlapping
[mass changes](money.tsv) cannot isolate its contribution.

## Comparison

The [original recordings](arms.tsv) and [sim-132 reads](readers.tsv)
matched through beat 240. The two comparisons covered 482 states
and views, 26,786 ordered entries and all ten checks. Each ordinary
run had 3,528 markers. Each probe had 14,977 markers, including
141 random calls. All matched, including the common markers between
the two arms. Both armies remained unresolved. Each process reported
one startup warning. After the cutoff the first [extra output](shutdown.tsv)
came at 257 on the ordinary read and 261 on the probe. The reference
pair also has [unequal output after the cutoff](tails.tsv).

The first candidate pass wrote both native captures before its report
failed on the new case type. After adding the classification, a fresh
pass matched those captures through the cutoff. The [first repeat
differences](repeat.tsv) occur at 263 and 261, in shutdown views and
entries only. The fresh pass supplies the verified receipt.

## Locations and control inputs

The probe matched all 5,720 measured [slot positions and forward
vectors](points.tsv.gz) across providers. Of 33 [effect calls](effects.tsv),
28 had a same-tick source poll and agreed exactly. The other five used
UEB1101 slots 3 and 6. Their actual source positions are recorded.
Those branches lack polled poses and active local rotations.
See [ordered queries](queries.tsv) and [observed model reads](loads.tsv).
UEA0003 uses the UEA0001 model. The three URA variants use the
declared FAF units package.

Apply [scaled rest](locals.tsv) once and compose with the parent and
[world body](bodies.tsv.gz) using V2 binary32 arithmetic. The eight
hex digits per value preserve the sign. World positions are XYZ with
Y up. Convert Lua XYZW to WXYZ. A forward vector leaves twist unknown.
The local and world quaternions in the point table are predictions.

* Use [owner clocks](clocks.tsv.gz) in radians. Apply yaw around Y at
  slot 3 and negative pitch around X at UEF 16 or Cybran 28. The
  getters retain stale values during release. From one tick after
  clear at 100, repair completion at 126 or 145 and UEF reclaim stop
  at 196, return yaw to zero by π/10 per tick. Hold pitch at zero
  until reacquisition. In this trace pitch also starts at zero at
  Cybran 81, both 105 and UEF 181.
* For the [245 bot fits](botFits.tsv) undo the body and root rest on
  the observed forward. Use atan2 of X and Z for heading and Y and
  horizontal length for pitch. Try adjacent binary32 pairs on slot 0,
  applying heading then negative pitch. Require both points' XYZ and
  forward to agree. Fits are nonunique. The solution count covers
  only the first successful neighborhood.
* Use [rotor yaw](rotors.tsv) on UEB1101 slot 1 from tick 13. Slot 7
  follows it. The separate slot 2 subtree remains unmeasured.

These [offline fits](fits.tsv) explain 5,715 points, including all
3,276 owner, 928 pod and anchor and 490 bot readings. Five structure
samples at tick 5 remain unexplained. Neither the game nor the
comparison uses those fitted values as replacements.

## Repeat

Follow the [helper specification](../../../changes/2027-01-02-yard-helpers.md).
Use the [T731 field](../T731/yard-inputs.tsv) as `FAF_GAME_YARD_FIELD`.
Run the pair through the existing differential runner with the pinned
readers. This is a diagnostic two-army case on generated terrain.

```powershell
node tools/differential/main.mjs plan --family helpers771 --out out/helpers771
node --test tests/differential-yard-helpers*.test.mjs
```
