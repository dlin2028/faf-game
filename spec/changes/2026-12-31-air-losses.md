# T507 · Air losses with uncovered waterline slots

Start with [T493](../reference/fixtures/T493/operations.tsv) rows
lacking a death-effects trial, joined to motion `RULEUMT_Air` in
[T306](../reference/fixtures/T306/capabilities.tsv). Of 52 IDs,
46 have a generated sim-107 model. At numeric slots above zero,
compare the V2 parent and local XYZ and WXYZ binary32 words to
the generated joints. Four models have unequal local Y values.
Keep the other six providers unclassified by this comparison.

| Actor | Reference parents in numeric order | Unequal local Y slots |
| --- | --- | --- |
| xea3204 | -1,0,0,0,2,1,3,4 | 1,3,5,6 |
| xea0002 | -1,0,1,1,1,1,1,1,1,1,2,7,9,10,12,3,4,11 | 2,3,4,5,6,8,9,10,12,13,14,15,16 |
| daa0206 | -1,0,1,1 | 1,2,3 |
| xsa0402 | -1,0,0,0,0,0,0,0,0,0,0,1 | 1,11 |

## Pilot

Use the [T421](2026-12-29-aircraft-impact-coverage.md) aircraft
procedure unmodified, with selector 507. Keep match seed 9821,
the beach field, both held commanders, creation and kill at tick 5
at (128, 12.5, 192), zero heading, and cap 450. Generate family
`airLosses` in table order, zero then one preceding scout per
actor, ordinary then observed. Use `air-water-507-ID-N-a` and
`air-water-507-ID-N-p`. Reject an unknown selector, mismatched
parent vector, label, field, role or count. Keep every previous
family byte stable.

Require a valid spawn, death and final marker. Record unavailable
actors and incomplete cases separately. Require the observer to
preserve live streams through the cap. Compare each recording with
its own reference, including reports, ordered stages and tails.
Check actual model and action reads, numeric slot choices, XYZ,
direction, random calls, impact and removal. For a difference
supply screened signed transforms, fractional clock and parent
chain where applicable. Compare the first decision that changes
a call or its timing before reporting a cause. Vary only the scout
count on affected or uncovered actors to reach additional numeric
slots or waterline branches. A difference in a rest value alone
does not justify a generated change.
