# T354 seeded ground travel

Extend the [T347 probes](2026-12-29-terrain-crossings.md) and
[T348 beach](2026-12-29-gradual-crossing.md). Use the 675 screened
[T347 decisions](../reference/fixtures/T347/eligibility.tsv) and
[watch routes](../reference/fixtures/T347/routes.tsv). Travel is a new
windowed selection. Keep all preceding plans and scripts unchanged.

## Selection and implementation

Use a verified installed provider and a positive unsigned 32-bit script
seed. Maintain the Actor Lab match seed 9821. Defer T347 defer rows.
Reject missing, duplicated or reordered roster entries. For eligible
rows check the resolution, model and scale against the installation
audit. Group V2.2 controls by exact model and scale. Build each chain
from slot to root then reverse. In particular URL0101 uses the same
controls as URB3103. Retain all measured watch names, including
UEL0001 slots 24 and 23, and the registered XRL0403 acting through
XRL0404's model. Sample foot watches in order, land emitter slots
and for beach entrants also wet emitters. Include shared parents
once in first-visit order. If no point is known, read only slot zero.
Do not count sampled root, parent or emitter points as contacts.

Plan watch-wide first using the T347 order, field and timing. Its four
lanes contain a single six-cell mover. Next queue remaining watch
assignments, then the other eligible actors. Prefer a first unequal
ancestor actually on a sampled chain, then changes on the measured
walk group, then the rest. Break ties with the unsigned LCG used by
the firing planner, one draw per eligible ID in table order and ID order
as fallback. Record the earliest applicable slots per route. These
structural leads only affect selection. Split out the T347 separate
actors into their own trials. Keep Hover and AmphibiousFloating on
the beach. Ordinary Amphibious and Land use alternating flat and
slope groups. Fill up to four actors per field in priority order.
Number groups from zero and select the requested contiguous interval,
preserving the same actors, IDs and orders for overlapping windows.
Reject empty or out-of-range selections.

For later groups derive one group-wide schedule from unsigned
seed plus group, using the same 1664525 / 1013904223 LCG modulo
2^32. Three successive draws give replacement tick, stop tick
and shared bend sign. Choose dry replacement 140–170 and stop
215–250, or beach replacement 175–195 and stop 305–335. Use high
16 bits modulo the inclusive range size and high bit for the sign.
Keep move at 12. Follow T347 dry lanes with a shared +12 or -12
Z bend, T348 wet lanes with a shared +8 or -8 X bend on the
return. Keep the same cap, placement and order protocol. Use the
same site and timing to isolate one actor on a subsequent paired
rerun. Reject altered lane, field, membership or invalid timing.

## Verification

The ordinary and measured twins retain T347 state, ordered event
and aligned actor checks. Track actual progress, heading changes,
already stationary actors, interrupted stops, boundary approach or
non-progress and witnessed traversals. Retain the first depth, layer
and callback changes separately. Count clocks only when read, and
contact callbacks separately from collision bounds. Keep an absent
contact unobserved. Report per-provider observed counts alongside
the exact paired comparisons. No order or static candidate can
satisfy a behavioral check.

Test complete unique enumeration of all 87 eligible IDs, field and
isolation rules, watch-wide reuse, UEL0001 selection, root-only
actors, timing variation, deterministic overlapping windows and a
single-actor pair retaining the original lane. Reject a bad pin,
seed, offset, actor, stale resolution and changed placement. Run the
existing ordinary and probe tests and the first fresh batch. The
sandbox cap, dry boundary traversal or matched finite samples alone
do not establish gameplay completion or untested layer behavior.

## Reproduction

Run from the project root. Use the [paired procedure](../../tools/differential/README.md)
for each fresh window. The first plan covers groups zero through two.
Omit both window arguments to schedule the entire roster.

```powershell
$tool = 'tools/differential/main.mjs'
$pin = '52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e'
node $tool plan --family travel --seed 3840 --kit out/sim-91 --pin $pin --offset 0 --batches 3 --out C:/lab/travel-0
node $tool plan --feedback C:/lab/travel-result/report.json --reduce travel-3840-1-4ae940eed166-p --actor uel0001 --out C:/lab/travel-one
node --test tests/differential-travel.test.mjs
```

[Planned case pins](../reference/fixtures/T354/plans.tsv) identify the
48 generated scripts and 24 groups for that installation. The independently
reconstructed sim-90 attachment inventory produces the same schedule.
Preserve the installed kit pin separately. A group ID uses the seed,
zero-based index and first 12 hex digits of SHA-256 of the serialized
input in key order kind, subject, seed, group, field, lanes. Each lane
contains id and lane. The first suffix is -a, the second -p. Retain
the original slot index and XZ when running an isolated lane. Use the
new result to judge whether the original discrepancy persists.

The report's travel totals count observed actors in measured trials,
including repeat trials if supplied, and report distinct IDs separately.
Clocks count actual clock values. Missing clocks, commands and attachment
samples cannot establish a contact. Treat a stopped dry approach as a
measured outcome. The underlying path decision remains unobserved.
