# T133. The first fourth-muzzle lookups preceded the check on beat 14,400

The first seven observed fourth-muzzle requests all fell **on tick
14,400 before the check**. The next seven fell on tick 14,407.
Each [interval](requests.tsv) had equal bounds. Both predictions in
the [method](method.md) held. Changing the parent or point left all
four intervals unchanged for each of J, R and H, despite three distinct
[state and check histories](../T130/windows.tsv) at 14,400.

## What the diagnostic recorded

We replayed four [Outer Beacon recordings](../T130/recordings.tsv)
without rewriting them. B retained `Lug10` at slot 10. J named it
`Turret_Muzzle04` and changed both parent and rest point. Starting
from J, R restored the original parent and H the original point.
The table gives the results on the fourth selector of UAA0203 at
**each** of the two ticks.

| Arm | Attached emitter | Weapon projectile | First pair of bounds in the marked trace |
| --- | --- | --- | --- |
| B | Error | Absent | 2,299,238 < 2,299,501 < 2,299,509 |
| J, R, H | Slot 10 | Slot 10 | 2,299,238 < 2,299,501 < 2,299,503 < 2,299,511 |

The outer numbers are the two [marker ordinals](markers.tsv).
Ordinals start at one after the header. The emitter request was
number 2,299,100 after removing 401 markers. The first three
muzzles supplied 48 controls. Both methods resolved to slots 7,
8 and 9 on ticks 14,397–14,399 and again on 14,404–14,406 on
every arm. Those 48 and the 14 fourth-muzzle requests account for
all 62 measurements. The extra row with occurrence zero preserves
the missing method on B. An absent call has no time or slot.

The [Lua task](clock.lua) and its child placed A and Z around each
measured request within one tick. None of the 62 measured requests
fell between Z of one tick and A of the next. Those gaps held 4,661
other rows on B, 4,663 on R and 4,667 each on J and H.
The [load clock](clocks.tsv)
identified beat and tick 14,391 at index 14,390 and 14,401 at index
14,400. Ten one-tick advances link them. Thus A and Z of tick 14,400
both ran in the Lua stage of beat 14,400, before its scheduled check.
The [reports](../T130/reports.tsv) for this beat occur much later in
record order, after 14,406–14,408 advances.

## How the controls held

O used the original scenario script. S logged the same actors and
times as M without probing a model. M added a test lookup per marker.
The first six [readings](runs.tsv) covered J and B. An independent
review of those six preceded R and H. The second review covered all
12. Both checked the full histories and projected requests. The
reviewer checked 144 output identities in all.

* Each reader exited zero and repeated its T130 observer's 14,454
  states including the three extra states, 290 checks, 5,334
  registrations and warning order. B retained 19 warnings in
  total. After excluding the startup warning, the two selector
  warnings occupied positions 16 and 18. Each recording still held
  289 equal reports and lacked the report at 14,450. These are
  stopped trials.
* Each private script and model came from its intended mount. The
  normalized access comparisons retained 20,230 distinct keys.
  Ten readings changed the multiplicity of one to four metadata
  keys. Net changes ranged from −4 to +2 operations. BO changed
  two keys with no net change. There were six reader-local
  operations per run. No shared data read changed.
* S and M each logged 500 markers with the same actor identities,
  phases and ticks. The [raw traces](traces.tsv) on O and S matched
  the earlier files byte for byte. M added exactly 500 rows and
  42,000 bytes in each case. Removing only the verified test rows
  restored each original byte stream, including every natural miss,
  error, duplicate and line ending.

## A separate observation about counts

All 12 [load traces](clocks.tsv) agreed on the positions of 1,446
load samples, 206 collections and 14,452 dispatches. The counters
use the [engine's definitions](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L1557-L1573).
The sampled unit and entity counts agreed across roles within
each arm. The private recount confirmed that all four arms agreed
through the sample at 14,391.
The [last seven samples](counts.tsv) show three histories.

At 14,401 B had 6,205 entities and the other three arms had 6,206.
At 14,411 B had one fewer unit than J, yet two more entities.
R then had one fewer entity than J. J and H agreed on **every**
sampled count, even while their states differed at 14,400–14,416.
These sparse totals cannot identify a particular entity or the
first update on which counts changed.

Only the lookups are dated here. The marker's commander supplies
a clock. It cannot identify the unit making a natural request.
A resolution establishes neither creation nor lifetime of an effect
or projectile. We have no actor-level link from these calls to
damage, a check value or a particular reason for the split. No
product input changed.

## Recheck the tables

Run [clock.test.mjs](clock.test.mjs) and
[evidence.test.mjs](evidence.test.mjs) with Node's test runner.
The [receipt](evidence.json) identifies the scripts, programs,
sealed plan, admissions and independent reviews. The combined
hash covers the six result tables and receipt in filename order
with LF endings. The public tests reconstruct the first release,
all three time sequences, marker positions and each interval
against the [T130 ordinals](../T130/requests.tsv). Raw traces
and reviews remain private.

Derived hashes use tab-separated fields without headers and one
LF per row. The three clocks use index, beat and tick for L and
C, and the first two integers for D. Population hashes add units
and entities to each L row. Probe hashes use raw ordinal, phase
and tick. Identity hashes use phase, tick and a private composite
of army, decimal ID and blueprint separated by vertical bars.
The original state, check, warning, registry, position and request
hashes follow [T130](../T130/findings.md).
