# T32 historical playback

The two-file overlay resolved **45 calls** to `CreateSlider` for `Barrel_L`
on `uel0303` at slot 20. The original sim-10 observer recorded one failure.
The full sim-12 observer never reached this call. The [observations](sliders.tsv)
count only that unit, API and argument for hits and errors. The other errors,
invalid operations and ordinary misses cover the whole observer stream.

## Full packages

The [readers](historical.tsv) used the original sim-10 Ember Terraces recording,
focus of -1, the same four field files and all 5,334 registry entries in order.
Each read the UEL0303 level-zero model once. The ordinary executable and
observer are the pinned T16 pair.

The sim-11 and sim-12 manifests differ only in the two generated UEL0303
models. Their ordinary readers matched on all 11,055 states and 222 checks.
The sim-12 observer matched both readers. All three exited with code 1
without reaching game end. None crashed or timed out.

The [interval comparison](intervals.tsv) shows the first differences
against the sim-10 live server at state 62 and check 100. Each full package
differed on 8,906 live states and 179 checks. Comparing to the original reader
adds two differing states in its shutdown tail. Both full packages lacked
the slider warning even though only sim-12 had the new binding.

## Two-file overlay

The assessor mounted only the two generated UEL0303 models from sim-12
after sim-10's rule packages and before its content. Both package manifests
stayed unchanged. The overlay rows name the base and donor manifest digests
separately. Both readers loaded level zero from the overlay once each.
Neither read the original level-zero copy. The observer matched the ordinary
reader on every state, scheduled check, registry entry and warning count.
It logged no other resolver error or invalid operation.

The [first new warning category](historical-warnings.tsv) was a checksum
mismatch at beat 10,550. The first state difference occurred at beat 10,532.
The game ended at 10,907, compared with the original 11,051. Across the
overlap with the original reader, 378 of 10,910 states and eight of 219
checks differed. The overlay reader exited with code 1.
The selector trace has no beat. The comparison measures the effect of the
two-file change and cannot assign a state difference to a particular call.

## Report coverage

The [coverage table](reports.tsv) counts 221 ordered reports. The recording lacks
the original live check at 11,050. That gap explains why 178 reported checks
differed during sim-11 and sim-12 playback while 179 computed checks differed.
The overlay finished earlier. Its observed interval covered 219 reports.
The reports for 10,950 and 11,000 fell beyond it. The missing report at
11,050 remains a failure for the original trial.

Run `node validate-historical.mjs` in the T32 fixture directory to check
the supplemental tables against the earlier evidence.
