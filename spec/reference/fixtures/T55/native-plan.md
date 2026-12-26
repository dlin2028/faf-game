# T55 native comparison plan

The question is whether the extra bindings in A or the vertical motion in B change the first helper updates after a walk. Freeze [both walk identities](variants.tsv) before playback. Compare A directly with G3 and B directly with A. Assess each against the unchanged control, F8 alone and G0. A change between two wrong entries counts as a persistent failure.

## Inputs and order

Use the existing four synthetic recordings and exact scripts in [T39 inputs](../T39/inputs.tsv). Use [the T30 method](../T30/methods.md) for each isolated replay. No new recordings, gameplay changes, timing changes or observations.

| Case | Order | Last beat inclusive | Saved arms | New arms in order |
| --- | ---: | ---: | --- | --- |
| travel | 30 | 560 | control, model, G0, G1, G2, G3, G4 | A, B |
| auditfour | 30 | 560 | control, model, G0, G1, G2, G3, G4 | A, B |
| short | 167 | 620 | control, empty, model, G0, G1, G4 | G3, A, B |
| long | 196 | 620 | control, empty, model, G0, G1, G4 | G3, A, B |

The last two cases test sensitivity to the existing schedules only. Their move order stays at 30. Compare each arm's prefix through 166 across those schedules. G2 has no delay trial. Use the unchanged T30 reader locally in sequence at focus −1 and packet army 0. Check map, save, scenario, settings, script, recording, F8, selected walk and reader identities. Require all 5,334 registry entries in order. Confirm actual file reads. Preserve missing reads, samples, warnings, faults and mismatches. A tool failure invalidates the affected comparison.

## Measures

1. Verify live stop and identity. Require exact live states and checks in the unchanged clean control. Match saved passes to T38 and T39 receipts before reuse.
2. Run clean, army and supplemental passes in order. Require clean births of units 2 and 3 and their absence from the army inventory before the supplemental pass. Require exact states, checks, views and ordered entries on all three passes, plus agreement on shared observations.
3. Compare the union of keys in the unchanged control and both arms. Count restored, newly failed, persistently failed and changed persistent rows. Count missing and extra rows. Preserve every scheduled result. Separate births, birth updates, later helper updates, first public observations, beam entries, remaining entries, activity, focus, economy and events. Compare only public whole-unit observations already in the scripts. Export no spatial values, private paths, raw samples or original content.
4. With unchanged timing, a change at helper birth shows sensitivity. A changed beam alone rejects this intervention. If neither changes, activation remains uncertain. File access alone cannot show which channels ran.
5. Keep G0 unless an arm preserves all exact states and checks and reduces discrepancies on both travel cases under [T38](../T38/README.md). Any qualifying arm requires separate review for the stationary, T36, T03, T04 and T25 checks in [the design](README.md). Stop after these four cases.
