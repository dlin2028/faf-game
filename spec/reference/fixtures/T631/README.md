# T631 · XEL0209 builds while afloat

Generate the [construction pair](../../../../tools/differential/afloat.mjs)
and run the [T113 beach schedule](../../../changes/2027-01-01-afloat-construction.md).
Use the [recording identities](reference.tsv) with sim-123 and each
[diagnostic layer](layers.tsv). Do not add a layer on the reference
side. Use the same build order and seed 9821 throughout.

```powershell
node tools/differential/main.mjs plan --family afloat --out $cases
node --test tests/differential-construction-motion.test.mjs
```

## Attachment measurements

Three builders approach the water, begin work on separate submerged
sites, then leave without completing the products. Join the [clock](clocks.tsv)
to [local frames](locals.tsv) and [world measurements](world.tsv)
by actor and time. Read the [two local inputs](controls.tsv)
in unscaled XYZ and WXYZ order. Both channels are held at non-rest
values even when the animation rate reaches zero. Use the actual
[host samples](native.tsv) for the measured state boundary. Keep
the [position queries](points.tsv) separate from direct [beam
socket requests](bindings.tsv).

The first unequal observation is marker 1,795 at script tick 104,
slot 6 X. The [comparison](arms.tsv) distinguishes a changed
parent from a changed socket. Adding the arm channel alone leaves
36 unequal observations. Adding the socket alone leaves 15.
Together they recover all 51, including 35 working observations
and one named socket read. All 5,536 probe markers agree with
the two changes.

All four configurations match 301 states and views, seven checks,
6,326 ordered entries and 232 common markers per run. None meets
the strict shutdown check. The separate [beam trial](beams.tsv)
counts three calls and 202 emissions per view. These observations
establish a placement discrepancy without a demonstrated live
state divergence.
