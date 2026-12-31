# T562 · Power, fabrication and rotating controls

Extend the [differential tests](../../tools/differential/README.md)
after [the storage cases](../reference/fixtures/T491/README.md).
Use the same flat Actor Lab field, two commanders on hold fire,
seed 9821, pinned tools and default sandbox. Capture paired
ordinary and observation arms through beat 250 inclusive. These
short controls test S4 separately from multiplayer admission.

## Setup and orders

At script tick 5 spawn four completed structures on land for
army 1 using the identity body pose and Y 16, Z 104. Use the
same prefix for all four in a case. The prefixes are UAB, UEB,
URB and XSB. Use these X coordinates and this creation order.

| Suffix | X | Declared output per second | Energy upkeep per second |
| --- | ---: | --- | ---: |
| 1101 | 48 | 20 energy | 0 |
| 1201 | 96 | 500 energy | 0 |
| 1301 | 144 | 2,500 energy | 0 |
| 1303 | 192 | 16 mass | 1,500 |

A fifth case creates only XAB1401 at X 112, with the same body
and army. Its declared storage adds 100,000 energy. Measure
actual production independently of the declarations. Authenticate
each input from the [capability](../reference/fixtures/T306/capabilities.tsv)
and [economy](../reference/fixtures/T306/behaviors.tsv) tables.

Each tick from 5 through 248 sample stored amounts, stored
fractions, income, usage and requests in energy then mass order.
At 12 and 180 take the entire displayed balance of each and
supply zero. At 32 take the balances then supply 20,000 energy
and 2,000 mass. Use take then give for each resource in turn.
At 125 drain mass only. At 40 set the fabricator's production
toggle to true. At 110 clear it. Clearing permits automatic
dispatch. Measure the actual state change. Skip both toggle
requests on XAB1401. At each change collect new balances before
leaving the tick. Keep each unit's current layer, completion,
resource fraction, production rates, energy use and applicable
toggle state. End at script tick 249. Use 17 significant digits.

## Observations

Read the [parent and slot table](../v2/attachments/controls.tsv).
Poll body XYZ and WXYZ, numeric slot XYZ and forward direction
every tick after orders. Include every slot except URB1301's
light-only points 1–36. Also capture each actual rotator,
slider and emitter request on these owners, its resolved slot
and current point when available. Keep an unresolved selector
explicit. Record original argument types and order for the
control parameters. Poll each returned rotator angle in degrees
when present. Observe fabrication and consumption transitions.
Do not generate extra random values or change control order.
A direct numeric poll alone does not establish a gameplay read.

In the first URB1301 probe the per-tick exclusion also removed
the lookup for 36 actual CreateAttachedEmitter requests. The
markers label those lookups unresolved. Preserve that probe as
a diagnostic. Supply the complete screened name-to-slot map at
creation, including BlinkyLight01 through BlinkyLight36, and
repeat the two URB arms. Keep the light exclusion local to the
per-tick schedule. Preserve the ordinary script and the eight
other scripts.

* UAB1201 and UAB1301 use Sphere 1 on X, Y and Z. UAB1303
  rotates B04 1 about Z, Y and X. It parents B01, B02 and B03.
* UEB1101 slides slots 3, 5, 6 and 4 under B02 2 toward
  minus Z, minus X, plus Z and plus X by three local units at
  speed five. Exhaust01 7 belongs to B01 1. Both parents turn
  about Y. Check both order and motion.
* UEB1303 and URB1303 use Spinner 1 about Z. XSB1303 drives
  the first three blades about Y with alternating signs.
  XSB1301 and XAB1401 rotate Orb 1 about Y.

Qualify actual consumers separately from conditional routes.
Preserve exact local XYZ and WXYZ, controller order and scaled
world measurements for activated differences. Compare all
ordinary events, observations, live streams and ordered Sync.
Check neutral instrumentation through the same cap. Reject
missing measurements, substituted production, wrong owner,
wrong parent, partial phases or altered commands. Test that a
coordinate error and a bank error are independently detectable.
Record unavailable reads and unactivated transitions separately.
