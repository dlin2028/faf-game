# T510 · Reach additional XEA0002 waterline slots

The [T509](2026-12-31-air-waterline.md) six-slot correction recovered
the zero and one scout pairs. The current selector can also reach
slots 3, 8, 9 and 12 through 15. Their sim-107 local Y words differ,
but neither initial trial consumes those locals. Exercise those
paths with the same controlled [aircraft procedure](2026-12-31-air-losses.md)
and the [guarded impact listener](2026-12-31-impact-handler.md).

Use family `airShells` with selector 508 and counts 2 through 5
inclusive, in order. Change only the number of preceding scouts
and generated labels. Match seed, position, orientation, layer,
cap and script schedule remain fixed. Require eight recordings and
separate ordinary and observed comparisons for each count. Preserve
the controls with zero and one preceding scout. In addition to the
prior checks, intersect the sampled numeric paths with the seven
unreached slots and record the first witness for each new slot.
Compare the unmodified installation with the six-slot intervention.
Only extend the correction to observed unequal paths. Check helper
identity, draw bounds, position and direction, waterline side,
removal tick and every live stream. Report slots still unobserved.

## Extension after the first four pairs

Count 3 reached new slots 3 and 8. Count 4 reads 13 through 2
and 10, and 14 through 9 and 12. Apply the [T509 slot recipe](2026-12-31-air-waterline.md)
to those six additional numeric locals. Preserve the six original
T509 changes. Slot 3 keeps parent 1. Slots 8 and 9 take parent 1,
12 takes 9, 13 takes 10 and 14 takes 12. Require the exact signed
local measurements and generated names in the screened witness
table. Compare the 12-slot set on both T507 and T510. In particular
check the count 4 slot 13 lifetime draw after the scale at tick 11.

To seek the remaining slot 15, generate `airShellSearch` with the
same T508 selector and counts 6 through 16 inclusive. Visit pairs
in increasing count order and stop after the first verified path
through 15 or after 16. Preserve every attempted pair, including
those with no new reads. A generated unused pair is untested.
Do not change 15 without an actual observation. Check the final
generated model against every retained recording.

## Count 7 closes the search

The count 7 observer consumed Lug15 at script tick 17 after
selection draw 13. Its chain is 0, 1, 3, 15. Require parent 3
and local words `bf8b7780 bfcacb80 c073a544 35709ac7 3f3504f5 3f3504f1 34f2de41`.
Keep scale word `3d4ccccd`. Verify scale draw 14, lifetime 116
at draw 15, then wait 0.49067506194114685 at draw 16. Test the
prior twelve-slot model on 6 and 7, then the final thirteen-slot
variant on every count 0 through 7. No other search counts were
run. Preserve the previous names, inverse bind procedure and
the four untouched numeric controls above zero.
