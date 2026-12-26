# Validation of the revised civilian models

The four revised models matched the reference in the original four calibration scenes and four new scenes. At the live boundary of beat 60, all 488 state records, 488 army 0 view packets, 3,744 view entries and 16 scheduled checks agreed. All 64 public child observations agreed at the printed binary32 precision. These totals count each scene once, with a separate observer replay to check measurement effects.

## Fixed inputs

Freeze the [eight generated model identities](civic1-files.tsv) as `civic1` before the new trials. For a scene, substitute just the selected building's level 0 file. Test it in a fresh process with the same reference mounts as the corresponding clean run. Confirm the new model, independent terrain and selected script were read. Retain the original sim-5 results as failing controls. This isolates the selected input on the private assessor side.

[Calibration comparisons](civic1-a.tsv) cover the two-building scenes in the original T21 procedure. [Validation comparisons](civic1-hold.tsv) cover the new single-building scenes. A dash in a first-difference field means agreement through beat 60. A differing entry counts once for the affected lane, entity and beat. A differing observation counts once for each unequal child sample. [Reader receipts](civic1-readers.tsv) include the full counts at shutdown. Scene `a` is calibration. Scene `hold` is validation. Every candidate reader exited 0. The observed trial for each scene also matched the corresponding unobserved run in every compared channel.

## Independent placements

Reserve the validation inputs before the first calibration run. Create each new scenario with the calibration procedure, the scenario stem `relay_civic_hold_` followed by the unit ID, and [hold.lua](hold.lua) in place of the calibration script. Create one building at tick 5 at (118.5, 16, 66.25) with heading minus 37 degrees. Rotate it in place at 22 to 117 degrees. Keep the same two human seats and seed 4165. Compare through beat 60 in every case. The live inputs, script variants and original substitution failures are in [hold-pins.tsv](hold-pins.tsv).

Each reference produced a single corresponding child at beat 5 with ID `50000000` hexadecimal. For the observer replay set `local observe` to true and replace `FIRST_CHILD` with the decimal string `1342177280`. Confirm its parent is the test unit. Sample this child's world position and orientation at ticks 7, 16, 24 and 56. The early and late samples agreed at each heading. [Child readings](hold-children.tsv) use the T21 calibration column convention. [Reference samples](hold-samples.tsv) give every state digest, scheduled checks and child updates. A dash indicates no sample in that channel at that beat.

The [validation control readers](hold-readers.tsv) use the same labels as the calibration cases. In all four new scenes the former sim-5 model changed each child update from beat 5 through 60 and the check at beat 50. Each clean and observed reference pair agreed throughout. Each clean and observed sim-5 pair agreed throughout. These tests would detect the earlier defect even at the withheld inputs.

## Replay checks on 20 controlled starts

Repeat the T20 procedure with the same T02 recordings through beat 75. Select every start that read at least one revised model. This covers the 13 previous check failures and six starts with matching checks. Add SCMP_002 as a control with no read of the revised models. Keep focus minus one. Collect the army 0 view, all 5,334 registrations, disk operations, unfocused states and the checks at 0 and 50. Each reader used the same eight frozen files in a private overlay. The data operations selected only level 0 models. Every recording retained its original identity. Both tests still use the private scenario control.

| Provider beneath the revised models | Starts matching both checks | Starts matching every state and view | Different state samples |
| --- | ---: | ---: | ---: |
| [Reference](stock-isolated.tsv) | 20 of 20 | 20 of 20 | 0 of 1,520 |
| [Complete sim-5](stock-full.tsv) | 20 of 20 | 4 of 20 | 226 of 1,520 |

All 40 readers exited 0 without a native mismatch. Neither comparison showed another family 5 update difference. In the complete provider the seven prior check successes retained exactly the same states, checks and views as before. This includes five starts with existing state differences. Of the 13 prior check failures, SCMP_011 and SCMP_017 now match throughout. The other 11 still have at least one different state. In total, 11 of the 20 starts have changed prop updates and six have changed projectile creations. SCMP_036 has both. The revised models resolve the tested attachment failures. They leave these other differences open.

Each table compares the new replay with the paired T20 reference. `models_read` counts distinct revised files with a data operation. The `old_first` fields give the previous complete sim-5 comparison against the reference. Fields ending in `_vs_old` compare the new run against that previous complete candidate. The family and event columns give the first unequal beat in that view, using the T20 conventions. Entry counts pair records by beat, lane and entity ID. A dash means no observed difference in the live interval. A natural finish, an untested actor and a standalone stock scenario remain outside these measurements.
