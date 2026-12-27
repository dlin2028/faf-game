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
6,276 generated files. Use the [declared inputs](reference/runtime-inputs.tsv)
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
  locally against a regular FAF 3840 peer in each role. As in the
  [L29 playback](reference/fixtures/L29/findings.md), sim-32 required
  original SCMP_012. One preflight missed a texture fault. Requalify
  the desktop before further live trials. Keep service acceptance open.
* [T81](reference/fixtures/T81/findings.md) finished all 54 fields on
  sim-31. Only 43 recordings passed. All army results matched
  [T71](reference/fixtures/T71/findings.md) despite changed server
  states on 30 fields. Keep the [private producer](reference/fixtures/T73/findings.md)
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
| [T86](reference/fixtures/T86/README.md) | Standard sim-32 series | All groups have owners. Compare with T81 once every group closes. |
| [L30](reference/fixtures/L30/findings.md) | Closed mixed pair, desktop faults open | Keep the missed preflight and the live host alert. |
| [T93](reference/fixtures/T93/README.md) and [D11](reference/fixtures/D11/README.md) | Desktop captures closed | Check [sim-33](paint/d11/edition.md) as a separate candidate before any live trial. |
| [T89](reference/fixtures/T89/survey.md) | All pairs reviewed | Keep R and M separate, including historical path prefixes, repeated mappings and shutdown rows. |
| [T90](reference/fixtures/T90/review.md) and [T95](reference/fixtures/T95/findings.md) | Clock, attachment and frame controls closed | Keep the failed first clock separate from its replacement. |
| [T96](reference/fixtures/T96/findings.md) | Transfer to moving cargo confirmed | Preserve the rejected lane reader. Change only the consumer for a counterexample. |
| [T91](reference/fixtures/T91/timing.md) and [T97](reference/fixtures/T97/findings.md) | Queue timings closed | At 250 the mismatch followed a removal in two timings. Test another sampled beat. |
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
