# T707 · Airborne intercepts

Use the [T684 operation inventory](../reference/fixtures/T684/operations.tsv).
Among base IDs with RULEUMT_Air and a T306 Anti Air projectile,
select those with movement, targeting and weapons untested there.
Exclude aircraft in the [T704 direct-fire panel](2027-01-01-air-direct.md).
Keep the original live weapon index and label, selector type, rack
and muzzle order. This selects 15 mounts on ten aircraft. An
available declaration cannot count as an observed shot.

## Scenario

Use the flat Actor Lab field, case seed 707 and match seed 9821.
Reuse the T704 schedule and T306 airborne target crossing. At
script tick 5 spawn the interceptor at (64,25,96) on the air layer,
facing east with fire held. Create UEA0107 on the air layer at
(76,25,80) at tick 8, and order it to (52,25,80). It is initially
20 units away in the horizontal plane. At tick 10 enable the
interceptor and issue an attack on the moving target. Preserve
the T704 health schedule and the 400 beat limit. Keep other
ground, sea, air and bombing recipes byte-identical.

Generate the UAA0104 ordinary and probe pair first. Record the
target's actual layer, body position and WXYZ, aircraft flight,
target position requests and the outer and inner launcher calls.
UEA0107 has no declared target slots. Compare its body and root
at the request. A coincident aim point alone cannot prove a slot
selection. Record aim before the air-target sample. Log exact
source paths, position, direction, birth XYZ WXYZ and velocity,
including failed releases. Distinguish immediate velocity from
flight after creation. Check relevant parent transforms, controller
order and fractional or held motion where measured. Distinguish
a loaded clip from an active controller.

## Checks

Verify both arms against their opposite reader through every live
state, check, stored report, view, entry, common event and outcome.
Verify that observation preserves behavior before assigning coverage.
Separate target layer, target identity, unmatched selectors and
inactive mounts. Report all later differences separately. An altered
target layer, reversed crossing, swapped weapon, altered launch time,
missing birth or changed trajectory sample must be detectable.

Stop at the first reproducible ordinary live divergence for
isolation. Otherwise run the other nine pairs in lexical order and
stop. Report unresolved observations. This controlled field gives
no evidence of lobby delivery.
