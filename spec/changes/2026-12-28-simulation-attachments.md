# Exact simulation attachment measurements

The [compatibility goal](../GOAL.md#simulation-critical-attachment-transforms)
allows exact time-dependent transforms in the specification and implementation
handoff. Apply this rule to new work on weapons, beams, construction, transport,
collision, deployment and any other attachment the simulation uses.

Earlier studies such as [walking supports](2026-12-28-walk-supports.md),
[commander movement](2026-12-28-commander-movement.md) and
[passenger travel](2026-12-28-passenger-travel.md) used aggregate measurements
for particular designs. Reproduce those designs as documented when rebuilding
their editions. For new editions, supply the exact values needed for parity.

## What to give implementation agents

1. Identify the consumer, unit, action, model, selector, slot and contributing
   parents. Record which mounted files and engine version supplied the result.
2. Measure the transform where the simulation uses it. Specify XYZ, rotation
   in WXYZ order, units, axes, scale, parent and coordinate space. Distinguish
   local, owner-relative and world transforms. Preserve the native precision,
   component order and sign, including signed zero. If a component was never
   observed, mark it unknown.
3. Include ordered values for the entire relevant action, with timing and
   interpolation rules. Document fractional phases, start, stop, wrap, reverse
   and transitions as applicable. Record the sampling point within the tick.
   Distinguish the clip's contribution from the effects of aiming, recoil,
   terrain, foot planting and other active controllers.
4. Give the implementation team the measured functional values and how they
   depend on inputs. A phase table can drive a reusable local behavior when
   the parent frame and controller conditions are known. World positions from
   a particular replay are expected outputs for that case. A moving unit at
   a different location needs the same behavior in its own frame.
5. Check a candidate against the reference at the same simulation stage.
   Report the first differing component, tick, phase and parent. Repeat the
   ordinary replay without observation and check earlier matches for losses.
   An exact positional match leaves orientation open until measured.

Specification agents can inspect original code and assets read-only. Share
the functional data above with implementation agents while keeping original
code, raw assets and private capture logs out of the handoff. If a method
cannot measure a required component, document that gap and choose a suitable
measurement method. Preserve independent visual design.

## First measured cases

The [reference position table](../reference/attachment-world-positions.tsv)
contains 208 exact world-space XYZ observations of four simulation points.
Each decimal round-trips to the observed binary32 value. Each unit has 52
script samples at ticks 9 through 60, including stationary controls.

| Field | Unit | Slot | Selector | Consumer | Walking samples |
| --- | --- | ---: | --- | --- | ---: |
| final1 | UEL0301 | 19 | AttachSpecial01 | Engineer pod | 39 |
| final2 | UAL0401 | 5 | Head | Beam | 41 |
| final3 | URL0001 | 7 | Center_Turret | Beam | 46 |
| final3 | URL0402 | 35 | Center_Turret_Muzzle | Beam | 47 |

These are original-provider readings from the 27 December 2026 reference
run, using the [pinned inputs](../reference/fixtures/T01/pins.tsv), the
[L02 server](../reference/fixtures/L02/builds.tsv) and the
[T06 creation fields](../reference/fixtures/T06/build-inputs.mjs) with
seed 9821. Use the [observed model and action paths](../reference/fixtures/T06/access.tsv).
The reference used FAF 3840 over the original data. The test script read
each point immediately after the move loop's completion report and once per
tick thereafter. It recorded the walk animator time in seconds and the
result of `GetPosition(slot)` in world units. A dash in `walk_seconds` means
the animator was absent. The URL0402 walk was still active at the cutoff.

All 183 completed state readings and six scheduled checks matched the
[archived T06 results](../reference/fixtures/T06/samples.tsv). The reference
logged an unavailable preference lookup at startup with the empty profile.
The script tick and completed state beat describe different sampling stages.

**Attachment rotation remains unmeasured in these rows.** The observer
read the unit's orientation. It cannot supply the slot's quaternion.
For those four points, measure the native slot transform at the same script
stage and at the consumer if it reads a different stage. Verify XYZ against
this table before adding WXYZ. Include parent-local measurements for reuse
across headings and locations. Expand coverage to other actions as their
simulation consumers are identified.
