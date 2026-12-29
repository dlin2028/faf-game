# T395 · Coverage-guided naval death trials

The [selection rules](../../../changes/2026-12-29-sinking-variants.md)
take completed batch results as feedback. Anchor the initial batch at
the [sim-94 installation](../../../reproduction/sim-94.md) with the
404 T388 jobs. From the repository root run the first window as follows.

    node tools/differential/water-variants.mjs --seed 395 --feedback BASE --batches 2 --out JOBS
    node --test tests/differential-water.test.mjs tests/differential-water-variants.test.mjs

Use new directories for each step. Follow the
[reference and candidate procedure](../../../../tools/differential/README.md)
on JOBS. Only a specification reviewer collects the private reference.
For each later window preserve all previous arguments to `--feedback`
and append `--feedback RESULTS` for the just completed candidate
directory. Set `--batches` to 6, 11 and 12 successively. Each selection
includes one uninstrumented and one observed job per actor.

| Window | Pairs | Paired paths so far | Live matches | Event matches | Unequal states | Failed reports |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| T388 | | 32 | | | | |
| 395 | 2 | 33 | 2/4 | 2/4 | 216 | 4 |
| 395b | 6 | 38 | 4/12 | 4/12 | 1,824 | 36 |
| 395c | 11 | 46 | 6/22 | 6/22 | 3,452 | 68 |
| 395d | 12 | 53 | 8/24 | 7/24 | 4,446 | 108 |

All 31 pairs preserve live behavior between arms on each side. The
writer windows contain 27,962 states, 620 checks, 216,350 ordered
entries and 16,770 script events. Every report arrived. Each reference
leg records one script fault. No trial passes the strict tail test.

* [Installed results](sim-94.tsv) bind scripts, recordings and screened
  manifests to the installed pin. `points` counts comparison rows.
  Insertions and alignment shifts contribute to `pointDiff`. An
  unequal row need not identify a separate control defect.
* Each window retains reviewer native, pairing and action receipts.
  Count jobs by distinct ID. UES0401 also opens three non-death actions.
  The action table gives reference reads. The planner independently
  requires candidate reads and an unchanged pair for the same path.
* [Declaration coverage](declarations.tsv) retains other and overridden
  roles. Of 83 eligible water paths, 30 lack paired reads, including
  five with a moving, unequal root. Reads alone do not establish the
  clip weight, first consumer or simulation effect.

The regression test regenerates the 62 scenario digests without
a game installation. Private recordings remain necessary to repeat
the native comparisons.
