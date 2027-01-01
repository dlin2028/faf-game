# T732 · Satellite loss and replacement on Syrtis

Measure the XEB2402 factory operation still open in T684. The
[T632 launch](../reference/fixtures/T632/README.md) exercises initial
deployment. Require the first satellite to leave the launcher, die
and be replaced while its parent survives. Keep the automatic first
launch separate from the construction order that follows the loss.

## Setup and command

Use the [T637 Syrtis field](2027-01-01-storm-replacement.md), two
armies and seed 9821. At script tick 5 create a complete XEB2402 for
army 1 at (706, 36.9609375, 502), Land, identity WXYZ. The 9 by 9
skirt and default rally fit within the checked six-unit margin. Ground
ranges from 36.953125 to 36.9765625. The nearest prop and marker are
25.5 and 20.5 map units away by maximum axis. Hold commander fire.
Give the owning brain 1,000,000 energy and corresponding storage at
5. Add 1,000 mass at 5 and every positive multiple of 20 thereafter.
Use the T306 order XEB2402 to XEA0002. The replacement requires
10,000 mass, 160,000 energy and 30,000 work at 300 per second, or
1,000 active ticks. Let the surviving building initiate it.

At 180 require a live, detached satellite owned by army 1. Keep
the launcher alive. Use two separate pairs of ordinary and observed
scripts, each with a final poll at 1498 and end at 1499. Compare
through completed beat 1500.

* In the command pair query permission for army 1 and dispatch
  ToggleSelfDestruct through the simulation callback using owner 1,
  noDelay false and the selected live satellite. Never grant permission
  or change the active source. If unavailable, report it. Verify actual
  countdown and death separately. Expect a delay around 50 ticks for
  an accepted command. Do not infer authority from a successful call.
* In the loss pair explicitly kill only that product at 180, as an
  isolated trigger. Do not issue a replacement build by hand. Credit
  this pair only for the measured simulation response. A scripted
  loss cannot establish player order delivery.

## Evidence and checks

Record ownership, factory focus, completion, parent and attachment
state each poll. Follow construction even before the satellite is
published in the launcher's active field. Distinguish an unavailable
reference, a discarded object and a new live entity. Observe progress,
release, first and second free flight and any further build. Require
the original instance to be absent, a distinct second instance with
partial and increasing progress, completion and release. Retain blocked
and missing transitions explicitly.

Inspect the base slots 0 through 7 including paths 0/4/5 (Attachpoint01),
0/2/3 and 0/6/7. On the satellite measure 0, shell slots 3 through 6,
their parents and the T632 beam path. Compare XYZ, WXYZ, forward,
clocks and phase holds through both launches. Compare observed calls
and watch reads separately. Include the pre-loss velocity, horizontal
components below 0.1 in magnitude, debris attachment and random draws
where observable. Preserve the death call order. Record actual model
and animation loads, including whether groups 304, 305, 297 and 298
are used. Never infer a transform from the name of a file.

Require script and replay identity, live states, checks, scheduled
reports, ordered entries and outcomes. Require pair neutrality before
crediting observed calls. Identify the first unequal operation, entity
and inputs, count post-playback differences separately and keep unknowns
visible. Reject a different site, missing samples, swapped product IDs,
duplicate release or premature claim from initial deployment alone.
Only screened functional measurements enter the handoff.
