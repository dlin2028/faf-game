# T481 · Engineer controls on shipyard release

Use the T479 [four factory pairs](../../tools/differential/YARDS.md).
In the installed sim-103 comparison all states agree. The first
differences are on the products at observation time. The factory
attachment and the mounted product position agree in all observed
attached states. Keep both factory rigs and both product models.

## Local requirements for the isolated test

Use the signed measurements in the T479 products tables. Validate
each input against the V2 rest pose, parent, active selector,
scale and frame count. Expand singletons over the full key count,
check the digest of interleaved binary32 XYZ WXYZ in little endian,
and preserve the existing time base. Keep the order of existing
channels. Append missing channels in ascending slot order.

* On UAL0309 group 91 replace the transforms bound to slots 1 and
  2. Supply slot 4. All three are children of 0. Read the held
  opening control at key 0 from script tick 14. Child 9 follows
  4. Withhold its independent channel for this trial. The measured
  local at 9 alone does not recover the missing motion of 4.
* On UEL0309 group 169 add slots 4, 5 and 6, under 3, 4 and 5
  respectively. Use the effective generated selectors. Preserve
  the separate held group 168. Apply group 169 before 168, then
  the parent transform, retaining the simulation's component
  rounding. Fitted group 169 phases at ticks 135, 140, 150 and
  160 are 3, 18, 48 and 50. Keep children 13–15 unchanged.

Generate only the two actions over the installed manifest in
a private diagnostic mount. Compare unchanged scripts and
recordings on all four factions. Expect 436 and 138 point
discrepancies to vanish, including those on the inherited paths.
Require all 2,808 live states and views, 64 scheduled checks,
61,040 ordered entries and common events to remain exact.
Keep any tail differences visible. An improvement to an observed
pose cannot establish an effect on a damage or build operation.
Do not extrapolate a fitted time beyond this observation window.
