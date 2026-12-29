# T384 · Shield operation and intercepted fire

## Scope and inputs

Use the pinned T305 Actor Lab match, seed 9821. Select every nonempty
shield declaration from all 675 T306 capabilities. Join the measured
shield and health fields, available layers, model counts and muzzle
paths from T306 and V2. Retain the original T325 and T328 cases.
This experiment isolates activation and received fire under ample
supply. The T328 brownout remains a separate control.

Create a powered and a disabled pair per batch. Each pair has the
same ordinary and observed inputs, with both commanders holding fire.
Grant army 2 the T362 million energy storage and supply at 5. Then
create its defenders with identity XYZW and weapons held. At 30 set
RULEUTC_ShieldToggle true in powered and false in disabled. At 60
place army 1 URB3101 at (128,16,112) and spawn the corresponding
shooters with automatic fire. Do not force a hit, health, target,
shield strength, or repair. At 180 set the bit true on both sides.
Stop marking at 399 and compare completed states through 400.

| Batch | Defenders in increasing X | Shooter | Distance | Hold tick |
| --- | --- | --- | ---: | ---: |
| personal | UEL0303 UAL0202 UAL0303 UEL0401 | UAL0301 | 29 | 92 |
| static | UAB4202 UAB4301 UEB4202 UEB4301 | UEL0101 | 25 | 115 |
| stages | URB4202 URB4204 URB4205 URB4206 | UEL0101 | 25 | 115 |
| final | URB4207 XSB4202 XSB4301 | UEL0101 | 25 | 115 |
| mobile | UAL0307 UEL0307 XSL0307 | UEL0101 | 25 | 115 |
| air | UAA0310 XEA0306 | UEL0205 | 24 | 105 |
| sea | XES0205 | URS0201 | 70 | 91 |
| civil | XAC2101 | UEL0304 | 75 | 130 |

Use X 44, 108, 172, 236 in that order for the five land batches.
At Z 96 spawn on Land at Y 16. Use the same ground for the air
shooters. For air defenders use X 72 and 184 and spawn in Air at
Y 25, then issue a move at 58 to the same X with Z 116. Sea uses
the T348 beach with X 164, Z 192 and Y 12 for both vessels. Use
X 160 for civil. All shooters start west of their corresponding
target. The XAC2101 binding is static and Land is inferred from
its available layers. Guard placement, record a rejected input and
preserve unsuccessful routes. Keep it in its own batch.

## Evidence and comparison

Both modes observe hull, shield charge, active status, script bit,
consumption and army resource availability every script tick 5–398
after inputs. Keep losses and absent shields distinct. Record all
inputs before submission. A changed command bit alone earns no
activation credit. Require a live active observation with positive
charge before the firing window in the powered case. For disabled
cases separately record prior activity, loss after the command and
sustained return after the restore command. Track damage depletion,
subsequent reactivation and positive regeneration separately.

The probe checks receiver body XYZ WXYZ, every numeric slot XYZ and
forward, and shield entity XYZ WXYZ when available on the input
boundaries and changes to charge, activity or hull. Guard missing
shield reads. Include each shooter's runtime weapon count, launch
target, selector, contributing parent path, actual projectile identity,
XYZ WXYZ and velocity. Wrap each creation once, forwarding its result.
Independently observe unit and shield damage callbacks when accessible.
Preserve exact round-tripping decimals and distinguish script ticks
from completed states. A direction cannot establish full rotation.
Further local controller decomposition needs screened measurements.

Classify a shield hit using a positive projectile birth targeting that
defender, an actual shield damage callback and an active charge loss
without simultaneous hull loss. Require consistent lane and timing.
Keep unmatched callbacks, missed shots, unattributed losses, absent
shields, rejected spawns and incomplete recovery distinct. Do not infer
an exact projectile-to-contact identity from time coincidence. Require
the ordinary live comparison and probe neutrality for a confirmed
simulation failure. Compare every live state, check, view, ordered
entry and marker. Keep missing reports and tails separate. Test changed
orders, inactive toggles, lost targets, partial recovery, corrupt
poses, wrong shot identity and unavailable shield readings.

The first screened personal probe distinguishes two damage routes.
The UEL0401 shield callback receives the hit at 75. For UAL0303,
UEL0303 and UAL0202 the receiver unit callback runs at 78 or 79.
At the next status reading 300 points leave charge while hull is
unchanged. Record this latter pattern separately as absorption at the
unit callback. Require the same source entity, a targeted birth before
the callback, and a charge debit equal to the reported damage for this
credit. Keep partial spillover separate. Use same-tick or next-tick
status readings only, and require three consecutive active observations
for a sustained return.

Join candidate reports only within a common manifest and layer, with
unique regenerated jobs. Keep all 22 IDs in the coverage output. For
each condition require both jobs, probe neutrality and all scheduled
reports before counting a witnessed contrast. Compare powered absorption,
disabled hull damage, and return on each provider separately. Keep event
equality and live equality independent. An unequal batch cannot be
attributed to every participating shield. Treat an absent batch, an
incomplete pair, blocked placement, missing contact and failed comparison
as separate results.

## XES0205 survival control

The original sea probe records two URS0201 launches at each of 71,
81 and 91. The final volley still launches at the original hold tick.
With the shield disabled the ordinary receiver falls from 550 to 320
at 96 and 90 at 106, then disappears at 116. Retain this outcome in
the initial roster. It cannot test return after the toggle at 180.

Generate four separate jobs using `--family barrierSeaRecovery`.
Use the same powered and disabled pairs, changing only the hold tick
from 91 to 76, between the first and second measured volleys. Require
actual projectile births and damage in each condition, then check for
survival through 398, disabled hull loss, and three consecutive active
observations after restoration. Keep a missed launch and any further
loss as negative results. Compare ordinary and probe behavior and do
not merge this extra trial into the original 22 receiver counts.

## Delayed contact

Follow shots already in flight through the final sample. The civil
attack launches at 114. Powered contact occurs at 184, and charge
drops by 750 at 185. In the disabled trial XAC2101 reports active at
180 only briefly, then takes 750 hull damage at 200 while inactive.
The bit has already been set true, and sustained activity resumes at
232. Report the bit and the actual inactive reading separately when
attributing this damage. A launch or hold deadline cannot bound the
last contact.

## Screened roster results

The [receiver table](receivers.tsv) joins the ordinary and probe jobs
by batch, receiver and condition. All 18 reference pairs have identical
common markers. The first 22 rows belong to the initial 32 jobs. The
last row records only the four sea recovery jobs. This table measures
reference activity. Use the [comparison report](../../../../tools/differential/BARRIER.md)
for candidate differences, checks and probe neutrality.

Births count live projectile entities with the intended target. Other
numeric columns give first script ticks. The two callback columns give
the status tick corroborating a hit. Dashes indicate unobserved events.
All 22 initial receivers lose charge when powered and hull health
when inactive. Eighteen have a qualifying shield callback. Four have
the separate unit damage and charge debit observation. For UAA0310
the first debit occurs at 87 and the first fully attributed one at 93.
Of the 22 disabled receivers, 21 survive to regain sustained shields at
232. XES0205 also returns at 232 in its separate two-projectile trial.
