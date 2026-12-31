# T616 · Audit producer output after the last consumed state

The reviewed pinned scfa-re reader can publish change-set views and ordered
entries before the consumer stops at its first end result. In the reviewed
advance-at-EOF family the final consumed tick equals recorded advances plus
two. Do not apply that observation to EndGame recordings. The normal bound
is ten ticks per producer. A controlled reader can use a tighter bound.

Run the audit separately after the ordinary comparison. Supply the same
verified streams, result, reviewed recording profile and advance count.
Retain the original strict result, native mismatches, warning counts, reports
and unresolved outcomes. A suffix diagnosis never promotes a trial or proves
a complete game. Unknown fault attribution, an extra fault even after the cap,
missing scheduled reports, marker changes or outcome mismatches preclude it.

1. Use the existing parser to enforce zero-based contiguous states and views,
   checks every 50 ticks, ordered entry syntax and six lane counts per view.
   Reject malformed streams and data that disagree with the verified comparison.
2. Compare every state and computed check, including those after the requested
   cap. Require both state sequences to end at the reviewed tick and each check
   sequence to reach the last scheduled tick without extending past it.
3. On each side the last view must cover the last consumed state and be at
   most the stated number of ticks ahead. Compare every shared view and its
   ordered entries exactly, including shared unconsumed ticks. Only a nonempty
   suffix of whole views on one side and the entries belonging to those views
   qualifies. Extra views may have zero entries.

Test an unequal producer lead in both directions. Change a shared unconsumed
entry, append a state, remove coverage, add an orphan entry or record a fault
after the cap. Each must prevent the suffix diagnosis.

## Offline use

From the project root, take `entry` from `readBatch(batchRoot, work)` in
`tools/differential/report.mjs`. Supply the independently recorded advance
count and the candidate's verified startup warning count. Omit `limits`
for ordinary playback. This example uses the controlled lead-one candidate.

```js
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lines } from './tools/differential/tables.mjs'
import { compareCase } from './tools/differential/compare.mjs'
import { auditAdvanceEnd } from './tools/differential/end-audit.mjs'

const load = root => Object.fromEntries(['state','checks','views','entries']
  .map(k => [k, lines(join(root,k+'.txt'))]))
const {ref,dir,record} = entry
const {writer,reader} = JSON.parse(readFileSync(join(ref,'manifest.json'),'utf8'))
const audit = auditAdvanceEnd(load(ref),load(dir),compareCase(entry),{
  profile:'advance-eof', advances, limits:{candidate:1},
  startupWarnings:[writer.startupWarnings,reader.startupWarnings,candidateStartup],
  fault:record.fault
})
```

Run `node --test tests/differential-end-audit.test.mjs` for the synthetic cases.

## Replay and batch binding

Run `node tools/differential/end-report.mjs BATCH WORK` with a
verified candidate batch and its reference work directory. The report
is JSON on standard output. An invalid receipt stops the audit. A
negative diagnosis remains a valid report. Use a private directory for
the original recording. Share only screened results.

Recompute each ordinary comparison and require the same job, replay
hash, candidate and reported verdict. Require the two-army diagnostic
profile with an advance at EOF, no EndGame, no orders, only source
selection, checksum reports and advances. Sum advance deltas from
the replay. Check every recorded report against the original digest
at its beat. A missing scheduled report remains a failure. A producer
limit other than the default needs an explicit launch argument between
one and ten. Zero selects another scheduling algorithm.

Read the writer and reader startup warning counts from their screened
manifest. For prior runs without those counts, require a reviewed
supplement bound to the same manifest and recording or leave the
attribution unknown. Classify the candidate warning only when the same
startup check as the original candidate runner accounts for it. Reject
a changed count. Record all outstanding warnings and unresolved results.
Include all four consumed stream digests, using UTF-8 and LF after
each row, and the lengths of the two published but unconsumed suffixes.
The latter are diagnostics only. Keep the strict verdict visible.
