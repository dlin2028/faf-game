# T559 · Manufacture and use a strategic missile

Use [the T243 firing observations](../reference/fixtures/T243/method.md)
as controls. Retain the original granted-ammunition cases. Add
scheduled tests in the [differential suite](../../tools/differential/README.md)
that build the rounds at native rates. Use Actor Lab flat, two armies,
seed 9821, the existing sandbox options, no mods, and both commanders
on hold fire. Run ordinary and observed pairs. Keep script ticks
distinct from completed states. This diagnostic tests S4 locally.

## Inputs

Create the units on land at tick 5 in the order shown, body
XYZW (0,0,0,1). All positions below are world XYZ. Hold fire
with string state 1. On each silo set automatic production false,
stop any existing silo job and hold fire. At 12 submit one manual
job per silo in actor order, using a single-unit list. Use tactical
production for an interceptor and strategic production for a nuke.
Never grant ammunition or replace the build rate.

| Case | Army 1 | Army 2 | Target | Fire tick | Inclusive beat cap |
| --- | --- | --- | --- | ---: | ---: |
| experimental | XSB2401 (112,16,48) | UEB1301 (112,16,176) | (112,16,176) | 690 | 1,050 |
| interception | UEB4302 (196,16,98) | UEB2305 (36,16,98) | (196,16,94) | 3,100 | 3,450 |

Before creating the units give the silo armies additional storage,
30,000 mass then 3,000,000 energy. Give the same resources in the
same order. [The second storage request](../reference/fixtures/T361/api.md)
replaces the first. The first experimental pilot has 650 mass and
3,003,900 energy at tick 6. For interception add 500 mass to each
army every 100 ticks from 100 through 3,000 inclusive, in actor
order before sampling. At 40 request pause on every silo, then
resume at 65. At the fire tick switch the defense if present and
then the attacker to string state 2. Issue one ground strike.
Keep the Y of 16 in the experimental order even where the target
surface is at 12.

| Owner | Round capacity | Rate | Mass | Energy | Funded steps |
| --- | ---: | ---: | ---: | ---: | ---: |
| XSB2401 | 1 | 2,160 | 600 | 6,000 | 600 |
| UEB2305 | 5 | 1,500 | 12,000 | 1,500,000 | 3,000 |
| UEB4302 | 7 | 1,080 | 3,600 | 360,000 | 2,400 |

## Observations

Use the first weapon. Record the unit entity, ID, position and
army. Sample before each tick's orders. Preserve the command
sequence and the observed changes in stock, work activity,
pause and target damage in both arms. Use native getters. The
probe adds progress and economy measurements, contributing slot
positions and directions, selector and target at launch, projectile
entity, XYZ, WXYZ and velocity at birth, impact type and other
entity. Lua orientations arrive as XYZW. Convert once. Preserve
flags and empty results. Log numbers with 17 significant digits
and forward all arguments and return values. Do not consume any
random draws. Preserve final markers at cap minus one.

The specification reviewer ran the following pilot observations
on FAF 3840. Use them to qualify activation in the integrated
generator. A new script identity always requires a new capture.

* XSB2401 ignores the pause. Its work advances through 40–65.
  Observe ShowBone for Nuke at 19. There are two emitter calls
  per N01, N02 and N03 stage at 71, 137 and 203. The slider
  follows prior progress at 20–609 and holds from 610. The
  round is visible from 615 to 741. Check Attachpoint 5 at 741,
  water impact at 916 and target removal by 1,006.
* UEB4302 and UEB2305 hold at their respective 26/2400 and
  26/3000 work fractions at 41–65. Both resume at 66. A round
  appears on each at 2,440 and 3,040 respectively. Check the
  strategic birth at Muzzle 5 at 3,128 and defensive birth at
  Turret_Muzzle01 4 at 3,238. Require the defensive projectile
  to hit the strategic projectile at 3,253. End with no rounds
  in either tested lane.

Require a neutral probe on both providers. Compare every state,
computed digest, view, ordered entry, common marker and full probe
row through cap. Attribute the first unequal observation to its
tick, stage, owner and field. Keep complete and missing stored
checks and post-cap rows separate. Reject missing observer output,
unknown actors, substituted stock grants, unsupported arms and
a probe that changes the live simulation. A launch request alone
cannot qualify a shot or an interception.

The full pass checks both the positive pause and the ignored
pause, a projectile hit with the wrong victim, and a changed
attachment coordinate with unchanged state. This scope leaves
the other faction matchups, cancellation and resource starvation
open. Preserve any unobserved controls as such.
