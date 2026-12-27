# Resume faf-game

Checkpoint on 27 December 2026. **[GOAL.md](GOAL.md) controls scope and
acceptance.** Read this page, [KNOWLEDGE.md](KNOWLEDGE.md) and
[RESEARCH.md](RESEARCH.md) after it. These pages are for orientation. For implementation, follow the
reading order in GOAL.md and use the relevant domain references. The [README table](../README.md#project-status)
is the public release summary. Update that one table when a result
changes what players can do.

## Working baseline

The Windows x64 package uses scfa-re and nine pinned FAF 3840
packages. The current edition is [sim-32](forms/sim-32/edition.json).
The [independent rebuild](reproduction/sim-32.md) reproduced all
6,276 generated files. The opt-in [sim-33 rebuild](reproduction/sim-33.md)
adds 19 original images and preserves every earlier file. The opt-in
[sim-34 rebuild](reproduction/sim-34.md) changes three models for seven
observed names. Use the [declared inputs](reference/runtime-inputs.tsv)
and [build procedure](reference/assembly.md). A normal launch has
54 independently designed Atlas and seven Relay maps. No stock
identifier is an alias for a new map. Never add an original file
to the package or require one for its ordinary use.

For the implementation handoff start with the relevant section of
[UPDATES.md](UPDATES.md). The [original specification](SPEC.md) and
[frozen evidence](BASE.sha256) remain intact. Keep earlier editions
to replay their own fixtures. Except when testing a declared change,
compare an edition with its own manifest and predecessor. The engine,
FAF packages and independent content have distinct provenance.

## Latest decisions

* Keep the [carrier and five name changes](reference/fixtures/T85/README.md).
  [T85](reference/fixtures/T85/ordinary-findings.md) measures 1,130 live
  differences on the four short recordings. The largest remaining
  group is the [first recording](reference/fixtures/T87/README.md)
  with 971. None of the T83, T84 or T88 diagnostics qualified for a
  release. Do not promote reduced distance or an equal final digest.
* [L30](reference/fixtures/L30/findings.md) reached both results
  locally against a regular FAF 3840 peer in each role. Like the
  [L31 desktop reads](reference/fixtures/L31/findings.md) on sim-33,
  these required original SCMP_012. Main playback texture misses
  cleared. Keep the live alert, receiver timing and service tests open.
* [T86](reference/fixtures/T86/findings.md) finished all 54 Atlas
  games on sim-32, with 48 strict replays. Only A29 changed live
  states since [T81](reference/fixtures/T81/findings.md). All 277
  result strings agreed. Keep the [private producer](reference/fixtures/T73/findings.md)
  separate. Its 54 passes used another build on sim-30.
* [T89](reference/fixtures/T89/survey.md) preserved all 108 scheduled
  checks with the original maps. Only 19 starts matched all 76 live
  states. The five [pilots](reference/fixtures/T89/findings.md)
  isolate group and child model effects. [T91](reference/fixtures/T91/timing.md)
  separated a one-beat change from a six-tick shift in reclaim work.
  Preserve both effects when testing a new independent design.

## Active investigations at this checkpoint

| ID | Scope and owner | Resume rule |
| --- | --- | --- |
| T67 | Private settings-pair assessor | Preserve all segments, held cases and controls. Reconcile the full 5,214-case plan before summarizing. |
| [T73](reference/fixtures/T73/independent-check.md) | Closed producer comparison on sim-30 | All 108 recordings reopened. Preserve the ordinary arm. A within-build comparison remains open. |
| [T81](reference/fixtures/T81/findings.md) | Closed standard sim-31 series | Preserve all eleven rejections. Check timing separately from changes in play. |
| [T86](reference/fixtures/T86/findings.md) | Standard sim-32 series closed | Preserve six recording defects. Do not infer actor use from a model read. |
| [T100](reference/fixtures/T100/findings.md) and [T101](reference/fixtures/T101/findings.md) | A29 attribution closed | UAA0203 switched the measured prefix both ways. Separate the name, transform and timing. |
| [T102](reference/fixtures/T102/findings.md) | Local A16 exchange closed | Two sim-33 builds read both files. Preserve the earlier sim-24 exercise. |
| [T104](reference/fixtures/T104/findings.md) | Seven creation pairs confirmed | Both blind reviews passed. [Sim-34](reproduction/sim-34.md) reproduced the predicted bytes. Verify live callers and simulation before promotion. |
| [T110](reference/fixtures/T110/method.md), [T111](reference/fixtures/T111/method.md), [T112](reference/fixtures/T112/method.md) | Separate sim-34 tests | Compare fixed recordings, fresh games and an independent build exchange separately. Preserve the historical controls. |
| [L31](reference/fixtures/L31/findings.md) and [L32](reference/fixtures/L32/findings.md) | M1 desktop controls closed | Preserve rejected attempts and [helper capture revision](reference/fixtures/L32/completion.md). No mixed game on sim-33 yet. |
| [T93](reference/fixtures/T93/README.md) and [D11](reference/fixtures/D11/README.md) | Desktop captures closed | Keep [sim-33](paint/d11/edition.md) opt-in until separate qualification. |
| [T89](reference/fixtures/T89/survey.md) | All pairs reviewed | Keep R and M separate, including historical path prefixes, repeated mappings and shutdown rows. |
| [T90](reference/fixtures/T90/review.md) and [T95](reference/fixtures/T95/findings.md) | Clock, attachment and frame controls closed | Keep the failed first clock separate from its replacement. |
| [T96](reference/fixtures/T96/findings.md) and [T98](reference/fixtures/T98/findings.md) | D1 stopped at held prediction | Preserve the rejection at 9 and both earlier parser rejections. No further runs in this series. |
| [T91](reference/fixtures/T91/timing.md) through [T103](reference/fixtures/T103/findings.md) | Queue timings closed | [T105](reference/fixtures/T105/findings.md) confirmed the subset reversal. Preserve all three review stages. |
| [T92](reference/fixtures/T92/findings.md) and [T94](reference/fixtures/T94/findings.md) | Thirty independent field trials closed | The stronger translation prediction failed. Do not search additional positions or water levels. Use an independent mechanism to test causation. |

This table names investigations. Current attempt ownership, paths,
receipts, process handles and resource readings belong to the private
run ledger. Ask the current coordinator for the private run ledger if the local
workspace handoff is unavailable. Check both before scheduling.
A working directory, partial log, quiet terminal or expired handle
does not tell you a job is unowned. Never replace an attempt or start
a queued batch. If private evidence is unavailable, do a public
verification or specification task.

## Working agreement

1. Pick one question from [RESEARCH.md](RESEARCH.md). Check its prior
   evidence and the scope of each negative result. Define inputs,
   competing explanations, prediction, discriminating test, rejection
   and independent check before a new measurement or change.
2. The assessor works read-only against authorized inputs. The designer
   and implementer use screened behavior, independent recipes and
   declared dependencies only. Reviewers challenge the evidence
   independently. Keep all raw observations, private paths and binaries
   outside Git. Follow the [rights boundary](reference/rights.md).
3. Keep original, same-build, mixed local and actual service evidence
   distinct. Mark missing, rejected and untested observations. Preserve
   the first differing row, not just totals. Keep a reserve case away
   from design and test it only after freezing the proposal.
4. After each investigation update these three pages, using short
   links to detailed protocols and results. Retire answered questions
   into scoped knowledge. Record active work privately. Verify a fresh
   reader can select the next test without restarting a job.
5. Run the affected Node tests and `node spec/reference/audit.mjs`
   from the project root. Recheck the exact clean export, links and
   relevant broad regressions before a milestone. Preserve evidence
   of failure. Publish only screened original work.
