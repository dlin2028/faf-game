# T39 · Helper updates after travel

**The 30-tick delay restored every helper update on this route.** All three generated walks differed on every helper update with the one-tick delay. The two helpers already differed at birth. G1 and the static G4 matched each other in all nine measured streams on all four recordings. Changing the six generated limb samples in this way had no measured effect.

| Recording | First build | Birth | Helper failures with G0, G1 or G4 | Failed states | Failed scheduled checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| T30 ordinary | 176 | 177 | 626 / 626 | 436 / 561 | 8 / 12 |
| T30 reserve | 181 | 182 | 626 / 626 | 441 / 561 | 8 / 12 |
| Short delay | 169 | 170 | 630 / 630 | 431 / 621 | 8 / 13 |
| Long delay | 198 | 199 | 0 / 642 | 117 / 621 | 2 / 13 |

Each count applies to one walk against the unchanged control on its own recording. F8 with the unchanged walk kept every helper entry in all four cases. It still missed 128, 133, 117 and 117 states respectively. Every F8 condition missed checks 100 and 150 in each recording. The additional six failures in the first three generated-walk cases run from 200 to 450 in steps of 50.

## What the delays establish

With the short delay, both helpers first appeared in the native packets on beat 170. Their first whole-unit observations differed at 171. All ten preceding beam updates differed and the final beam difference occurred on beat 172. The last differing helper updates occurred at 485 and 483. With the long delay, the last beam difference occurred at 171. All ten beam entries before birth at 199 matched, as did both first observations at 200. Events, reported unit activity and economy matched the controls throughout.

The result is consistent with a short-lived movement effect at creation persisting in subsequent helper updates. It does not identify the affected field or establish an ongoing connection to a walk channel. The elapsed time and absolute build beat both changed. Distinct generated walks still produced different beam values on the long case, even with identical failure counts. Keep G0 in production. Neither delaying gameplay nor substituting the static diagnostic follows from this test.

## Frozen protocol and controls

* G4 retained G1's six channels and 21 frames over two seconds. An independent byte comparison replaced only the six key payloads in each later G1 frame with the first frame's payloads. The resulting 3,840 bytes matched G4 exactly. See [input identities](sources.tsv).
* The [T30 method](../T30/methods.md) supplied the two original movement recordings. G4 ran on ordinary travel before reserve. The prior reference, model, G0 and G1 passes were checked against T38.
* The two new runs used T30's travel match, T07 Relay Plain, seed 4165 and army 0 URL0001. The authored placement at tick 15 was (128.5, 16, 120.5) at zero yaw. A move at 30 targeted (146.5, 16, 120.5). The URB0101 site was (154.5, 16, 120.5). Both runs stopped at 620 inclusive.
* The movement-only control logged command status and moving and idle flags on ticks 30 through 320. Positive movement spanned 53 to 164. The first subsequent tick with movement off, idle true and command complete was 166. The two predeclared delays fixed the build beats at 167 and 196 before either recording. The same arm's state, check, view and ordered-entry prefixes through 166 matched across schedules. No commander reported another move after either build request.
* The initial host assertion expected a return value from IssueBuildMobile. The check failed on the short live recording. The engine discards the command result and returns zero Lua values in `scfa-re/src/moho/sim/CCommandLuaFunctionRegistrations.cpp` lines 2683–2691. The corrected check retained that recording and verified build eligibility, site validity, prior command completion, building, focus and all three unit births. Neither the script nor the schedule changed.

The three new live controls reached their caps. All 42 new and 24 reused reader passes used focus −1, army 0 and the same 5,334 registry entries. Clean, army and supplemental passes agreed on the four native streams. Original and empty mounts agreed on both delay fields. All seven ordinary warnings per pass were unchanged. Both helper IDs were confirmed in the clean packet stream and absent from the ordinary inventory before supplemental observation. The delay fields used only the first whole-unit observation for each unit. No pass was omitted.

## Reading the tables

[Inputs](inputs.tsv) pin the recordings and script variants. [Orders](orders.tsv) record movement, construction, focus and birth times. Prior beams cover the ten beats immediately before helper birth. [Passes](passes.tsv) give native stream digests and model then walk reads, R for original and G for generated. The prefix covers the two new delay schedules only.

[Pair comparisons](deltas.tsv) count failures against each recording's control. Fixed counts repaired failures, gained counts new failures and changed counts persistent failures with different values. Direct sums these three. Outside excludes the primary beam update. [Entries](entries.tsv) group differing ordered updates by identity. [Checks](checks.tsv) retain every scheduled comparison. [Warnings](warnings.tsv) compare each pass with its corresponding unchanged reader.

Run `node --test facts.test.mjs` here for portable tests and `node validate.mjs .` beside T30 and T38 for cross-checks. Reproducing the native runs requires the private recordings.
