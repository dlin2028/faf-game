# T77 · Three placements match and one still differs

[P4](alternative.md) restores all 740 live projectile updates on the original field without losing a matching update. Full sim-30 with P4 still differs on 383 other live updates. In isolation P4 matches three placements. Three projectiles differ on the oblique field.

## Isolated tests

Each cell counts differing entries through beat 60, then later rows, against reference R at the same [placement](launch-fields.tsv) on [final3](../T06/runs.tsv). At 0 / 0 all five files and every sampled trajectory matched. West P3 uses the repeat.

| Placement | P2 live / later | P3 live / later | P4 live / later |
| --- | ---: | ---: | ---: |
| Fixed, 0° | 0 / 0 | 0 / 0 | 0 / 0 |
| East, 90° | 740 / 72 | 0 / 0 | 0 / 0 |
| West, −90° | 740 / 72 | 0 / 0 | 0 / 0 |
| Oblique, 27° | 524 / 48 | 370 / 36 | 138 / 12 |

P2 used the [direct mounts](layout.md) below. Its first east left shot had X = 52.4385185 against 52.43853. [P3](supports.md) used fixed and east during development and [reserved](reserve.md) west and oblique. P4 is exploratory because its tests followed the oblique failure.

| Generated P2 control | World X offset | World Y offset | World Z offset |
| ---: | ---: | ---: | ---: |
| 25 | 1.062672 | 1.686644 | 1.43849 |
| 26 | −0.997643 | 1.686644 | 1.43852 |
| 27 | 1.062672 | 1.686644 | 0.01058 |
| 28 | −0.997643 | 1.686644 | 0.01062 |
| 29 | 1.062672 | 1.686644 | −1.42824 |
| 30 | −0.997643 | 1.686644 | −1.4282 |

Oblique P2 missed groups 25 to 28. P3 restored 26 and 28 but introduced 108 live and 12 later differences in 29. P4 restored 27 and 29. Only 25 remains. IDs 268435458, 268435462 and 268435470 first differ at beats 6, 11 and 28. Both samples give X = 211.599915 against 211.599899, one binary32 step higher. All other components agree. [Isolated differences](launch-effects.tsv) affect only projectile updates.

## How the groups were measured

[The protocol](README.md) follows 18 [T76 projectiles](../T76/identity-objects.tsv). Every qualifying observation found URB0304 ID 84 with constant pose and scale per field. Shots retained X, Z and identity orientation across samples. The first fixed reference pair rose from Y = 17.0666447 at tick 7 to 18.3666496 at 50.

The isolated sim-30 launcher (S30) and indicator (P1) each missed 740 live and 72 later updates on fixed. P1 separated six [selector responses](../T06/model-queries.tsv). Round the scaled local offset to binary32, add the owner position and round again. The first S30 and P1 samples match this projection in X and Z. Y differs by −0.6199989318847656 in both.

| P1 groups, left then right | First update beats | First sample ticks |
| --- | --- | --- |
| 26 and 25 | 6, 11, 28 | 7, 12, 29 |
| 28 and 27 | 10, 17, 32 | 11, 18, 33 |
| 30 and 29 | 16, 23, 36 | 17, 24, 37 |

Groups follow shot IDs across trials. No original control transform was queried. Every affected projectile differs from birth through view 64. Isolated failures differ at states 6 to 63, views 6 to 64 and computed check 50.

## Full provider and rejected observations

In the [reader table](launch-readers.tsv), S30 and P1 through P4 change only the launcher over R. C12 is the [T76 control](../T76/identity.md) with UEA0001 over sim-30. Its launcher and projectile updates agree with S30.

| Fixed trial | Live projectile | Live other | Later projectile | Later other |
| --- | ---: | ---: | ---: | ---: |
| full30, unchanged sim-30 | 740 | 383 | 72 | 18 |
| C12 | 740 | 271 | 72 | 10 |
| full2, full3 and full4, each over sim-30 | 0 | 383 | 0 | 18 |

Full P2, P3 and P4 agree byte for byte in [all five files](launch-streams.tsv). Every non-projectile entry agrees with unchanged sim-30. All full cases first differ from R at state and view 5, then at check 50. After full2a wrote its files, a comparison failed to find a sibling reference. A fresh full2 reader reproduced those outputs.

Nineteen of twenty observer pairs preserved all five files. The excluded west P3a observer (N11) added views 65 to 67 and 903 entries after an identical prefix. States, checks and registry agreed. Plain P3a and both P3 repeats matched west R.

## Limits and verification

Only the report at 0 is stored. All 45 readers exited 0 with zero reported mismatches despite computed differences at 50. None reported a crash or natural end. Each logged eight warnings and one traceback, with no detected script error or fatal line. Each ordinary run has 61 states and 17,102 entries through 60, then three states and four views with 1,278 entries. These local FAF 3840 playbacks establish no match outcome, service result or peer replay interchange.

All 30 isolated staged models matched their assigned [hashes](launch-inputs.tsv) after the trials. Positive reads confirmed paths, with 9,746 package operations and 111 residual operations over 110 residual names per run. Receipts alone cannot distinguish overlays. Profiles group exact five-file matches. Hashes cover file bytes. The 18 IDs' entity updates, all remaining entries and each [group](launch-gates.tsv) retain native order and CRLF endings.

Run `node --test evidence.test.mjs` here to check changed keys and 684 accepted samples against the screened [shots](shots.tsv), [owners](owners.tsv) and [group positions](launch-gates.tsv). Heights follow fixed R except P1 uses P1 and S30 and C12 use S30. Trajectory hashes use tab-separated tick, shot ID, launcher ID, launcher unit and registered key, then shot and owner poses (XYZ, WXYZ) and owner scale. Key hashes use space-separated beat, lane and hexadecimal ID. Both use ordered UTF-8 rows with LF endings. The test uses public evidence only.
