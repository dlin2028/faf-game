# T664 · Single additional grant

Follow [the funded landing specification](../../../changes/2027-01-01-funded-landing.md).
The extra grant still leaves the microwave enhancement incomplete.
The 40 births, 38 damage callbacks and 460 target readings reproduce
[T663](../T663/README.md). Sim-127 again has 618 unequal states, 12
unequal checks and 858 unequal entries. The [complete correction](../T666/arms.tsv)
recovers all eight cases.

The first run provided two complete XSL0001 pairs. The UEL0001 early
probe stopped logging after marker 991 of 3,994, at tick 260. Exclude
the probe despite its complete live streams. The late pair had not run.
Retain the [first ordinary run](additional.tsv) separately. Use the
fresh four UEL0001 recordings as a group. The two batches use their
own [positions](schedule.tsv), each starting at one. Run `fundedFirst`
then `fundedSecond` to repeat this grouping.

Compare the [recording identities](reference.tsv), [repeat](repeat-comparison.tsv)
and [advances](repeat-advances.tsv). Restore [events](events.tsv)
through the shared T663 frame tables. Preserve [differences after
playback](tails.tsv) independently of live agreement.
