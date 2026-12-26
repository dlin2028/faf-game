# A generator built by a commander

All nine [cases](trials.tsv) first saw UEB1101 on tick 8. The first progress was tick 10 and completion was tick 134. There were no other actors besides the commander, measured generator and requested test neighbor. The [log review](warnings.tsv) found no adjacency callback error on either side. This reproduces resource effects under active construction. It leaves the larger-match error unresolved.

## Reproduce the measured values

Use the [case definitions](plan.mjs) and [script](build.lua) on the T62 synthetic field. The [flow table](flow.tsv) has 181 rows per case, ticks 5 through 185. A dash means the actor is absent. In the formulas below round each decimal operand, each addition and each observed value to binary32 before comparison. The formulas describe these specific observations and have no validation outside this control.

* Ticks 8 and 9 show fraction zero and health 1. Starting at 10, add 0.008 to the previous fraction and 4.8 to previous health on each tick, capping at 1 and 600 respectively. All 1,602 live construction observations match including the fractional rounding. Using a single multiplication to sum all steps need not agree.
* The army reports 0.6 mass usage on each tick 9 through 134 inclusive. Energy usage attributable to this isolated build is 6 on the same ticks. The baseline reports zero usage outside the interval. These are the per-tick values returned by the brain. The status getters on each unit give rates per second.
* UEB1101's energy rate getter already returns 20 while the structure is unfinished. This alone cannot establish actual delivery. With touching UEB1105 it returns 25 starting at the later of completion and the neighbor's arrival. Removal at 170 leaves the old rate at 170. At 171 the rate is 20. The separated control stays at 20.
* UEB4202's energy demand is 200 when separate. When adjacent it is 200 until UEB1101 completes, then 195.83999633789. A neighbor added at 150 next to the completed generator starts with the lower value. The actor is absent starting at removal on tick 170.
* For UEB4202 at a distance, add 20 to the baseline army energy usage from one tick after its arrival through tick 170. In contact, add the same amount until the generator is complete. With arrival at 30 the measured total at 135 is 19.167999267578, then 19.583999633789 from 136 through 170. With arrival at 150 the measured total is 19.583999633789 from 151 through 170. Keep the one-tick transition explicit. These measurements alone do not explain it.

## Playback

The nine readers reproduced all 1,764 live states and 36 scheduled checks and every measured command and actor observation. Each had [5,334 registry entries](access.tsv). The [reader files](checks.tsv) contained 1,895 states including shutdown. The server stopped at 195. Eight recordings also contain a [report for beat 200](reports.tsv). That report agrees with each reader's own computation, and there is no live value against which to compare it. The separated early storage case omits this extra report. Keep the eight excess reports out of strict successes. None of the nine is a completed match.

Run `node --test spec/reference/fixtures/T65/*.test.mjs` to check each measured row, state and checksum counts and the falsification cases without launching the game.
