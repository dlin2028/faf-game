# Atlas trial reports

[The initial sim-5 report](sim-5-initial/README.md) records the first installation tested. Keep later iterations in separate directories. The two [trial modes](../../changes/2026-12-26-atlas-trials.md) share a manifest and local map paths. Capacity measures every occupied slot. Duel compares the first two slots with the recorded T02 digests.

## Make a follow-up report

From the project root, pass a new label and two existing private run directories.

```text
node spec/atlas/trials/report.mjs sim-6 CAPACITY_RUN DUEL_RUN
```

The tool reads results and logs. It starts no simulation. Use the same case selection for both runs. A T02 difference, exit 2, still supplies valid native evidence. A failed native trial, missing log, different manifest, or inconsistent coverage stops the report. Inspect the private run's `summary.json` for failures. Use a new label on each iteration.

Each label gets three files.

* `README.md` gives the tested manifest, native and T02 totals, first differing beats, warning counts, and cases with empty marker caches.
* `handoff.tsv` gives one row per tested world. Each comparison names the first differing beat, reference value, and measured value. A dash means no difference. Counts cover beats 0 through 75 inclusive. Extra playback states belong to shutdown.
* `markers.tsv` gives one row per world, mode, and process. Read the counts for `Expansion Area`, `Large Expansion Area`, and `Rally Point` separately. A zero is a logged empty cache. A dash means no count was logged. Keep repeated counts in observed order. Count an empty expansion cache only when both expansion types report zero. Report a missing count as unknown. Count the specific rally generation warning separately from all other warnings.

These logs show what the native AI cached. A saved marker alone does not establish that the AI used it. No report contains host paths, user preferences, raw logs, replays, or install files.
