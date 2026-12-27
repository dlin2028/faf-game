# T76 · Identifying changed objects on the creation fields

Apply the [controls](controls.md) to the four original [T06 recordings](../T06/runs.tsv) on the pinned scfa-re reader under FAF 3840. Use final4 as the bounded positive control. The other three recordings need separate answers. Follow the [evidence rules](../../rights.md). Keep all original data in the assessor's read-only setup. Preserve both synthetic scripts, all recordings, private logs and failed comparisons in that setup.

## Fix three inputs

Use the T06 creation field, save, scenario, script, one sandbox AI, seed 9821, package order, focus −1 and army 0 view. Retain the standard check period. Pin the reader, recording, map identities and ordered T02 registry. Keep three provider labels.

| Label | Input |
| --- | --- |
| R | Reference data and the pinned FAF packages |
| S | Published sim-30, with the same FAF packages |
| C | The [T75](../T75/README.md) second proposal C12 ahead of S |

Series 1 compares R with C. Series 2 compares a new R reader with S. Series 3 repeats series 1 on final1, final2 and final3 with the object observer. Every comparison stays within one recording. Keep C fixed when evaluating later designs, including a later revision of either model. A successful later pass needs a distinct label.

Count actual read, map and open operations separately from metadata checks. Normalize the virtual names to lowercase forward-slash form. For each matched residual name, preserve its winning source and every data operation. Compare the names to the [T06 inventory](../T06/access.tsv) using the data column for the recording or the all-tests marker. Check the staged candidate filenames against actual operations. Keep the NX2 package inputs unchanged. Exclude any unintended reference fallback on generated readers.

## Compare complete records

Collect the [T74](../T74/README.md) outputs. Require the two ordinary R passes to agree on the five complete files. Verify R at every live state from beat 0 through 60 and both computed checks against T06. Keep recorded reports and verdicts separate. The [final3 recording](../T59/a29-coverage.tsv) lacks the report at 50. Report all later rows separately using the actual endpoint of each stream. No reader establishes a natural game end here.

For each beat, validate all six view counts against entry records in native lane and ID order. Compare keys before values. Report added, missing, repeated or reordered keys separately and stop assigning row pairs by index if the keys differ. For a stable key, retain the exact intervals where S differs from R, C differs from R and C differs from S. A changed value may remain wrong. Count each lane independently even when both lanes update one entity. Record the earliest difference in each state, scheduled check, view and entry stream. Use the first changed beat as an observation boundary. It does not date a file read or prove an input cause.

## Confirm identities

Select each distinct observed entity ID once per recording from changed C versus R entries through beat 60. Preserve the first affected beat across lanes. Convert the eight-digit hexadecimal identifier to decimal text outside the simulation. Pass that exact string to `GetEntityById` and compare it directly to `GetEntityId()`. Do not format IDs as Lua numbers. Zero is a real identifier.

Sample immediately after the T06 creation loop at tick 5 for the first group. For later groups, sample one tick after their first changed update. Sample all observed IDs again at tick 50. Use one forked thread and the elapsed tick count plus one for each later wait. Check the reported tick at each callback. A missing object or returned ID mismatch is a missing observation.

For the object, its direct parent and any launcher, record the entity ID, the unit key when available and the registered key only if the handle matches the T06 actor list. Keep self-parent returns explicit. If `GetLauncher` exists, record its result even when `IsEnabled` is unavailable. Query the enabled flag when both methods exist. Never infer a parent or unit from a prefix, a creation sequence number or a similarly named model. Require the instrumented state, scheduled check, army view, ordered entries and registration files to match the corresponding clean run through the entire reader output.

## Qualify a file intervention

Rank only positively read residual inputs on the measured parent, launcher or affected unit. A retained model can still have a generated clip. If an actor uses an alternate key, require independent evidence for the model binding. Keep exceptional callers and unresolved links explicit. The first-stage observer establishes relationships at sampled ticks. It cannot establish which file changes a result.

For a proposed set of generated inputs, compare the set alone over R and the converse with just those inputs restored in the selected complete provider. Use S or C consistently. Confirm all positive reads. Compare exact affected values on every beat, all other entries, all states and both scheduled checks. Require reproduction and reversal on the claimed interval. A new difference outside the proposed group defeats a claim that the effect was isolated. Keep interactions unresolved unless a paired test separates them. Retain any failure of the observer or native checks. Limit claims to the tested recording, input identity and endpoint.
