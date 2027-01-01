# T699 · Building from a Seraphim transport

Run the [two orders](../../../changes/2027-01-01-seraphim-release.md)
with the `releaseSeraphim` family. The [reference identities](reference.tsv)
pin both recordings of each attempt. Across four reads the live
window contains 1,524 states and views, 32 [checks and reports](checks.tsv),
49,512 ordered entries and 8,920 markers. All four sim-130 reads
match the live streams. Both probes differ at attachment reads.
The [four diagnostic runs per case](arms.tsv) include the installed
baseline and [three interventions](../T700/README.md).

## At the operation

* The rider attaches at script tick 41 and detaches at 252.
  [Build orders](construction.tsv) at 253 and 255 first increase
  progress at 258 and 260. Completion occurs at 280 and 282.
* The [construction calls](requests.tsv) each comprise one emitter
  and two beams. At 256, slot 13 still uses fold key 75. At 258,
  release key 3 has advanced the arm. Each beam targets product
  3 at selector −1.
* Both [exhaust requests](landing.tsv) at 257 use the held pose.
  On all four observed calls the release clock reads zero.
  Applying its first key changes [eight of thirteen slots](landing-contrast.tsv)
  per observation. The two feet are separate from the exhausts.
  These calls leave contact decisions unobserved.

## Reconstructing the samples

Use [the test helper](../../../../tests/helpers/release.mjs) with
699. [Operations](operations.tsv) keep their one-based event positions.
[Polls](polls.tsv) point to unique [work](work.tsv) and [bank](bank.tsv)
records. Each [stage](stages.tsv) gives a [timeline](timeline.tsv)
key and thirteen ordered [local](local.tsv) and [world](world.tsv)
key pairs. Expand these to the [five table digests](measurements.tsv)
and recover the original marker sequence. Check every [actual
consumer](consumers.tsv) against that sequence. Distinguish
[loaded paths](access.tsv) from the slot calls.

Slots 0, 1 and 2 provide the common body and torso. Use the measured
body from the preceding observation at ticks 33 through 40. For
every active channel compute its local delta from unscaled rest,
scale the relative translation once and combine with scaled rest.
Apply the heading at 2 and negative pitch at 5 through the stop tick.
The displayed angles can persist after the contribution ends.
Compose with the evaluated parent. Use fold key 75 on the four
landing frames. The 34 off-integer frame indices fall within
the 0.001 snap interval. The trials do not test an interior blend.

This procedure reproduces 6,578 XYZ and forward measurements from
506 observations. World WXYZ and the controller order are inferred.
A forward vector leaves roll unmeasured. Keep two earlier reader
issues per input, zero additional faults and the later
[reference](tails.tsv) and [candidate](candidate-tails.tsv)
output separate from agreement through beat 380.
