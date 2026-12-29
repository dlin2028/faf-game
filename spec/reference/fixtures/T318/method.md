# T318 · Construction, sea loss and radar acquisition

Run the [paired test workflow](../../../../tools/differential/README.md)
once per family. Use the reviewed [construction and firing](../../../../tools/differential/ARMS.md),
[sinking](../../../../tools/differential/SINK.md) and [radar](../../../../tools/differential/SHIELD.md)
orders. For each case check the generated job and script against
[inputs](inputs.tsv). Both readers consume the same native recording
for that case. The observation variant and ordinary variant have
separate recordings. The reference and candidate both preserved all
shared markers and in-cap streams across variants.

The two installed manifest digests are

| Edition | SHA-256 |
| --- | --- |
| sim-89 | `3e9605f6be3bc74a934a5882b8721b1c219c3c7091702c38d42e1660618f9731` |
| sim-90 | `076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1` |

[Scores](scores.tsv) count live state rows, scheduled checks, army 0
views and ordered entries through the inclusive cap. `reportedDiff`
counts mismatching native reports. `missingReports` lists expected
report ticks absent on disk. Marker ticks use the script clock.
Tail columns count differences after the cap. No case established a
natural end or a strict replay pass. The powered ordinary recording
lacks the native report at 300 on both installations even though all
seven computed checks match.

## Results

* T312 builds UAB1101 and fires seven times. Both editions pass. See
  [weapon births](../T312/arms-shots.tsv) and [ordered arm poses](../T312/arms-poses.tsv).
  In separate disposable runs raising only UAL0301 slot 19 local Y
  by 0.125 changed the first arm sample at 5 and all seven births.
  Both ordinary and measured trials first changed live state at 85.
  This extends the earlier walking test where that mutation survived.
* T315 loses a passenger and a ship. In sim-89 the first unequal live
  states are 272 and 31 respectively. Across both ordinary and measured
  cases 958 states, 22 checks and 2,458 ordered entries differ. In
  sim-90 all four live comparisons pass. Seven ship markers still
  differ, starting at script tick 11 on UES0202 slot 14 X. Preserve
  [numeric reads](../T315/samples.tsv), [ordered helpers](../T315/random.tsv)
  and the [projectile](../T315/projectile.tsv) as separate observations.
* T325 uses a radar station to acquire a stationary shielded target
  without issuing an attack. Both editions match 1,358 markers,
  1,204 states, 28 computed checks and 15,550 ordered entries.
  The [timeline](../T325/timeline.tsv) records changes in the 294
  consecutive script samples for each probed case. Contact begins
  at 61. The active shield collapses at 100 and recovers at 221.
  The target finishes with 1,000 hull points when enabled and 300
  when disabled. All 14 [birth positions](../T325/shots.tsv) agree with
  [slot 19](../T325/poses.tsv). WXYZ uses the observed body and
  projectile orientations reordered from Lua XYZW. Slot directions
  do not determine roll. Velocity at creation is zero. Later velocity
  and low energy were outside these trials.

Use [the T305 limits](../T305/method.md) for scope. The private
reference files, diagnostic logs and recordings stay outside Git.
