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
* Prioritize isolating the original-map dependency. The [L27](reference/fixtures/L27/findings.md)
  matches used original data on both seats. The [L29 reader test](reference/fixtures/L29/findings.md)
  uses sim-32 with the original SCMP_012 folder as its only additional
  game data. Four files matched the reference reader. The question
  behind [L30](reference/fixtures/L30/README.md) is whether that
  narrower configuration also works live. Keep this separate from
  standalone play and from service verification.
* [T71](reference/fixtures/T71/findings.md) is the last reviewed
  complete standard Atlas series. Preserve its missing and extra
  reports. The [producer barrier](reference/fixtures/T69/findings.md)
  is an experiment. Keep normal recording and verification unchanged.

## Active investigations at this checkpoint

| ID | Scope and owner | Resume rule |
| --- | --- | --- |
| T67 | Private settings-pair assessor | Preserve all segments, held cases and controls. Reconcile the full 5,214-case plan before summarizing. |
| T73 | Local producer comparison on sim-30 | Allow all eight groups to close. Reopen every recording against T71, including timing, state, outcome and report placement. |
| [T81](reference/fixtures/T81/README.md) | Standard sim-31 series | Compare with T71. Keep every queued group under its existing worker. |
| [T86](reference/fixtures/T86/README.md) | Standard sim-32 series | Compare each field only after its T81 predecessor closes. Schedule unowned groups once resources allow. |
| [L29](reference/fixtures/L29/findings.md) and [L30](reference/fixtures/L30/README.md) | Map-dependent replays and local desktop pair | L29 evidence verified. Two x64 desktop playbacks qualified for L30. Check active desktop ownership and memory before either live role. |
| [T89](reference/fixtures/T89/README.md) | sim-32 on each pinned T02 field | SCMP_001 confirmed the group and child effect. Check SCMP_033 before expanding. |
| [T90](reference/fixtures/T90/README.md) | Controller binding | Offline predictions only. Coordinate a separate synthetic fixture before a native test. |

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
