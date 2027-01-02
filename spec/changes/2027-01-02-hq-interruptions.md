# T785 · Interrupt four land headquarters during production

Use one ordinary/probe pair. [T706](../reference/fixtures/T706/operations.tsv)
credits factory production on these four IDs and leaves interruption open.
[T306](../reference/fixtures/T306/capabilities.tsv) identifies each as a
base LAND TECH3 RESEARCH factory, build rate 90, with the direct T05
[build edge](../reference/fixtures/T306/build-options.tsv) below.
[T725](../reference/fixtures/T725/routes.tsv) ran these headquarters
continuously at site 2. Its pause at 30 applied to SUPPORTFACTORY sites
3 and 4. T722 and T726 used XSB0201, T731 used XSB0103, and the later
satellite, egg, service and helper trials through T778 do not cover this
interruption. Keep those recordings unchanged.

## One shared case

Reuse the [T725 positions](../reference/fixtures/T725/terrain.tsv) and
[T637 setup](2027-01-01-storm-replacement.md) on
`neroxis_map_generator_1.23.0_azd74asom6luk_aqfqeaqjcucqagkz`.
Require the pinned Syrtis terrain, save, mounts, settings and seed 9821.
This is a two-seat local diagnostic. Hold both starting commanders.
At tick 5 give army 1 the T722 storage and energy grant, then create
these complete Land factories in order, identity, army 1, hold fire.
Use Z 502 throughout. Give 1,000 mass after placement and every twentieth
tick before polling. Preserve terrain adjustment.

| Site | HQ → product | X, Y | East rally X, Y | Socket | Source slots | T725 done/free |
| --- | --- | --- | --- | ---: | --- | --- |
| 1 | UAB0301 → UAL0106 | 562, 36.90625 | 578, 36.921875 | 30 | 35–37 | 32/33 |
| 2 | URB0301 → URL0106 | 610, 36.8828125 | 626, 36.890625 | 64 | 65–70 | 30/31 |
| 3 | UEB0301 → UEL0106 | 658, 36.9375 | 674, 36.9453125 | 28 | 32–34 | 28/29 |
| 4 | XSB0301 → XSL0104 | 706, 36.9609375 | 722, 36.9296875 | 15 | 16–18 | 39/40 |

Poll before commands at ticks 5–148. End at 149, cap 150. In site order
append the rally at 10, issue one factory build at 12 if permitted,
pause each HQ at 20 and resume at 35. Preserve default destinations.
Record blocked inputs and misses without intervention. T725 first saw
focus at 13, attachment at 14 and growth at 15 on all four routes.
These [controls](../reference/fixtures/T725/sites.tsv) motivate the
window. The new mixed roster can change timing. Only Cybran retains
its original site.

## Measurements and falsification

* Reuse the industry census and T722 clearance probe, indexed per
  factory and child lifetime. Install shared hooks once. Preserve
  arguments, returns and call order. Require observed growth, the same
  partial product in focus and attached with the same binary32 fraction
  while paused on polls 21–35, then growth on that lifetime, completion,
  focus release and detachment. Keep eligibility, queue, resources,
  busy state, callbacks, move-off, exit choice, clearance and later
  movement separate. A recycled ID, stalled progress or missing sample
  cannot establish successful interruption.
* Probe every live tick and at actual attach, effect and release reads.
  Keep body world XYZ/WXYZ from Lua XYZW, slot XYZ and signed forward,
  numeric and named Attachpoint, child anchor (check −2), child root,
  source paths and both endpoints of actual beam calls. Record emitter
  selectors, event order and random draw indices where observable.
  Watches alone do not prove consumption. Retain absent calls and
  inaccessible values explicitly.
* Use V2 roster, controls, actions and channels. Scale local translation
  once, then compose through every parent with V2 binary32 rounding.
  Preserve exact local XYZ/WXYZ, fractional phase, clock time, duration,
  signed rate, hold and restart, controller order, socket rotation and
  child slider contributions where available. Check actual loads.
  T725 loaded Cybran group 218, 101 keys over 1.5 seconds. Its 24 moving
  channels feed six arms, including 0/3/14/36/50/65 and 0/4/22/42/56/70.
  Slot 64 under 0 is rest in this clip. Measure the build clock separately
  from the upgrade clock. Mark inferred rotations and unresolved twist.
* Compare every state, view, ordered entry, scheduled check, order,
  outcome and marker. Require ordinary/probe neutrality on each provider
  before credit. Report the first unequal field and inputs separately
  for native streams, observations and tails. Keep script ticks distinct
  from completed beats. A changed held fraction, parent, release timing,
  signed beam coordinate or missing sample must be detectable.
