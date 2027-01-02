# T802 · Direct sight from 40 unarmed land structures

All 40 [observers](observers.tsv) acquired the target six units away
one script tick after creation. None saw the target at 22. The 24
structures with radius 14 or 20 also saw the target at 12. The 16
with radius 10 did not. No radar or retained-only contacts occurred.

Near sight cleared three ticks after removal for 38 observers.
For XEB0104 it cleared at tick 1,017 after removal at 1,010. For
XEB0204 it cleared at 1,053 after removal at 1,046. Both middle
contacts cleared after three ticks. The two readers reproduced
these intervals. This trial cannot attribute the longer near
contacts to a particular controller or helper.

## Playback

The [reference recordings](arms.tsv) and [installed sim-132 reads](readers.tsv)
each agreed through 1,501 states and views, 31 computed checks and
stored reports, and 18,918 ordered entries. Both armies remained
unresolved. Each writer and reader reported one startup warning.
There were 84 ordinary and 5,286 observed markers. All agreed.
The probe left the live behavior and the 84 shared markers unchanged.
The [reference pair](tails.tsv) first differed on extra views and
entries at beat 1,516. On the [same recording](comparison.tsv) the
installed reader first emitted extra views and entries at 1,516
for the ordinary run and 1,523 for the probe. Neither matched
strictly through shutdown.

The [pose intervals](bodies.tsv) expand to 720 observer and 4,482
target samples. Use both endpoints and the original decimal spelling.
Body orientation is WXYZ. Actor numbers can recur after removal.
The [40 exercises](exercises.tsv) include the 5,157 samples from
first creation through the end of the final clearance interval.
The 45 earlier target readings check for contact before creation.
The [enrollment](enrollment.tsv) binds the ordered exercises to the
scripts, recordings, manifests and measured event streams. No
attachment query, movement, radar or water exercise is credited.

## Reproduction

Follow the [schedule and selection](../../../changes/2027-01-02-structure-vision.md)
and [paired procedure](../../../../tools/differential/README.md) with the
[recorded inputs](identities.tsv). Plan with `--family structureVision`.
Use fresh output for each execution and the same generated Syrtis
field. Collect both private reference arms and run the installed
candidate with synchronous logging.

```powershell
node tools/differential/main.mjs run --cases $cases --work $work --kit $kit --pin $pin --bin $bin --out $out --logsync
node --test tests/differential-vision.test.mjs tests/differential-structure-vision.test.mjs tests/differential-sight-recordings.test.mjs tests/differential-logsync.test.mjs tests/differential-operation-progress.test.mjs
node tools/differential/operation-progress.mjs --current
node tools/differential/operation-progress.mjs changes --current
```

At this milestone the [prior coverage](../T787/README.md) increases
from 2,726 to 2,766 matched operations on 603 IDs. Of the 6,133
pairs, 3,267 remain untested and 100 are blocked. Omit `--current`
to reproduce T787. These counts credit only the measured conditions.
