# T640 · Torpedo targeting during the water transition

## Scenario

Use the independent T113 beach with seed 9821, the T626 crossing,
the T629 UEB2109 and cap 252. Keep the two commanders passive. At
script tick 5 create army one's URS0201 on Land at (112,14,136) facing
+Z, then move it at tick 50 towards (112,12,158). On tick 160 create
army two's UEB2109 on Water at (112,12,172), Lua XYZW (0,1,0,0).
Allow both automatic weapons with fire state 2. For the second pair
change only that creation tick to 183.

Use the same signed animation rate, positions, commands, settings,
profiles and army order in each ordinary and observed recording.
Track the four script identities under the fixed match seed.
Observe regular layer and health changes until the end. Record the
binding, target entity, target point, selector type and value, muzzle,
projectile creation and movement, flight target, contact and loss for
ship weapon 4 and launcher weapon 1. Capture the ship's pose at the
entry to and return from each call. Retain engine callback order even
for pairs born on the same tick.

## Control paths

The front exit at 43 descends through 0, 12, 22 and 24. The rear
exit at 44 descends through 0, 7, 19, 23 and 25. Measure the actual
read of group 273 and use the screened T431 slot 7 samples and V2
rest frames. Check each contribution at the clock phase in the
callback, including signed travel, endpoint and held poses. Convert
Lua body and projectile XYZW to WXYZ. Keep observed forward vectors
separate from derived rotations. Record target choices by exact
measured association and preserve ambiguous matches as such.

The reference reviewer observed UEB2109 aim coinciding with 44 at
tick 194 on the first trial. The delayed trial gave front then rear
defensive launches at tick 187 and a later control at tick 227.
Compare both actors and every live stream before assigning a cause.

## Falsification

After confirming the load and operation, change only the contribution
of slot 7 in the generated action in a private diagnostic. Keep the
front path, later shots and pre-transition poses as controls. Check
entry and return, fractional clocks, contacts, projectile motion, the
first unequal script and state rows, all scheduled reports and the
ordinary recordings. Reject missing binds, extra or dropped callbacks,
swapped selectors, wrong parent order and perturbed shot coordinates.
Report probe-only and ordinary differences separately. This laboratory
case does not test ordinary Neroxis delivery.
