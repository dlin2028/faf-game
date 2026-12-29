# T393 · XSL0401 aircraft return

[T390](2026-12-29-air-targets.md) recorded all expected births. Job seven
differed in 42 sampled positions or directions for the AA controls of
XSL0401. The first difference was on script tick 100 at slot 16,
before weapon 2 fired at the grounded target. A walk action was read.
Its presence alone does not identify the controller that moved the
point. Check the two contributing branches and their clocks before
changing the model or the action.

Keep job seven's XSL0401 lane only. Spawn at (44,16,108), heading
zero, using the T390 controller and standing orders. Introduce
UEA0107 at tick 23 at (32,25,92) and move to (56,25,92) in both
arms. Keep the five health samples, telemetry, seed and 200-state cap.
From ticks 90 through 132 inclusive, record the shooting unit and
all its existing weapon paths once per tick in the probe, including
the ordinary tick-100 sample just once. Leave the ordinary script
without pose instrumentation.

After sampling at tick 100, issue the reverse move to (32,25,92) in
one arm. Leave the comparison arm stationary. Record the order,
coordinates and target in the common stream. Record target loss
explicitly if it is destroyed before the second order. Do not replace
or heal it. Classify the new layer from the actual launch query.

Compare each recording independently and require observer neutrality.
Record the first unequal point, parent path, operation, stage and
script tick for each arm. Track samples at slots 16, 21, 29 and 18,
24, 30 separately from projectile creation. Identify shots after
tick 100 by actual layer and weapon. If the aircraft does not take
off or provoke fire, leave re-acquisition open. A missing control
cannot establish that an action has no effect. If a screened trial
changes only a contributing action, require its digest and repeat
both arms against the same recordings before accepting it.
