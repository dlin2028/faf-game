# Late matches and recording interchange

Each row below contains two independent experiments using the ten [T23 setups](../T23/trials.tsv). The first reads the original sim-5 recordings with a later provider. The second starts new matches with the same settings on that provider and reads their recordings back with it. Cases 001–003 cover authored Atlas fields and 004–010 the seven Relay fields with two to eight players. All runs use the pinned scfa-re tools with the supplied 3840 packages.

| Provider | Sim-5 recordings exact | Fresh strict passes | Fresh live states | Computed checks | Reports present | Gap by case and beat |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [sim-8](sim-8/trials.tsv) | 2 | 8 | 75,996 | 1,526 | 1,524 | 006 at 12,450 and 008 at 9,850 |
| [sim-9](sim-9/trials.tsv) | 2 | 9 | 75,720 | 1,520 | 1,519 | 008 at 9,850 |
| [sim-10](sim-10/trials.tsv) | 0 | 9 | 73,540 | 1,476 | 1,475 | 006 at 11,050 |
| [sim-11](sim-11/trials.tsv) | 0 | 10 | 72,892 | 1,463 | 1,463 | None |

## What counts as a match

In each folder, `history.tsv` measures the new reader against both the old live interval and the old reader through its own tail. It pins the recording, distinguishes missing samples from changed samples, and records an absent end as a dash. Use the prior field files on cases 001–003 to avoid changing the scenario under an existing recording. Only 002 and 005 remain exact in [sim-8](sim-8/history.tsv) and [sim-9](sim-9/history.tsv). In [sim-10](sim-10/history.tsv) and [sim-11](sim-11/history.tsv) even those first differ at 62 and 2 respectively. A matching end beat by itself can conceal thousands of differing states.

The old recordings have their own report coverage. Case 004 has one extra report and case 006 lacks the 11,550 report. For 006 the native mismatch count is one below the count of differing computed checks in all four experiments. Keep both figures even on a run that ends early. The tables do not attribute that difference to a particular command.

Each `trials.tsv` uses the new server recording only. Compare every live state and scheduled check through the natural end inclusive, excluding the two additional reader states. Require the full ordered, timely sequence of reports from the expected source as well. All 40 trials reached a reported victory for team 2 and reproduced each live state and computed check. Four recordings omitted the last scheduled report. No trial supplied a duplicate, extra, mistimed, altered or wrong-source report. A truncated report sequence fails the strict test even when both native streams agree.

## What was exercised

The `observations.tsv` files count successful historical reader accesses to 23 paths identified by T23. The operation totals are 174, 175, 166 and 158 respectively. Counts depend on the path the match takes. `warnings.tsv` covers all three roles separately. Fresh servers reported 14, 0, 1 and 0 selector errors. The return to zero does not establish a repair. The [controlled sleeve test](../T32/historical.md) reuses the sim-10 recording to isolate one such failure. Location lookups, discarded objects, AI and other faults remain visible in the warning breakdown.

Run `node --test late.test.mjs` to check these tables against the original recording identities, expected sources, counts, time bounds and the T23 path inventory. The [provider identities](findings.md) identify private builds. These results establish no replay agreement with an unmodified FAF 3840 client.
