# T803 · More stationary sight measurements on Syrtis

Eight [complete recordings](arms.tsv) agreed with [installed sim-132](readers.tsv)
through 10,908 states and views, 226 computed checks and stored reports,
141,942 ordered entries and 19,544 markers. All four pairs kept the
same live behavior when observed. No army result occurred. The writer,
reference reader and installed reader each logged one warning per case.
No live mismatch was found. All eight [post-cap comparisons](comparison.tsv)
differ on extra views and entries. The earliest is beat 967 of the
ordinary power recording, after its 950-beat cap. Keep [between-arm
tails](tails.tsv) separate.

| Group | Observers | Offsets in world units | Middle target seen | States per arm | Reports per arm |
| --- | ---: | --- | ---: | ---: | ---: |
| Factories | 45 | 8, 12, 22 | 44 | 1,651 | 34 |
| Death weapon only | 25 | 8, 12, 22 | 13 | 951 | 20 |
| Other armed structures | 48 | 12, 22, 32 | 40 | 1,751 | 36 |
| Hover and amphibious units at rest | 29 | 12, 22, 54 | 9 | 1,101 | 23 |

All 147 [observers](observers.tsv) acquired near sight one tick after
creation and lost it three ticks after removal. None saw the far
target or had radar contact. [Body intervals](bodies.tsv) expand to
18,924 XYZ and WXYZ poses. Both endpoints are inclusive. All three
targets had no contact in the first 15 samples each. Each observer
was enabled throughout its 18 samples with the declared radius.
Use the first [contact reading and every transition](transitions.tsv)
within each observer window, keyed by group, index, target and tick.
An entity number can recur in a later window.

The [enrolled trials](enrollment.tsv) give [147 new sight observations](exercises.tsv).
The measured scope increases from [2,766](../T802/README.md) to
2,913 of 6,133 operations on 603 IDs. Another 3,120 remain untested
and 100 blocked. This does not measure moving observation, firing,
water vision or animation.

## Excluded one-shot producers

Both [attempts](partial.tsv) ended their script at tick 115 when
target 1 disappeared. Their native streams continued through beat
250. The [common prefix](partial-streams.tsv) matched, but neither
script produced the required end marker. The probe also lacked the
[stored report](partial-reports.tsv) at 250. No installed read or
credit follows for these five observers.

[Three observers appeared](partial-status.tsv). Far contact began at
21 and continued into the next two [windows](partial-contacts.tsv).
Producer entities 1, 3 and 5 were removed at 38, 74 and 110.
Entities 2, 4 and 6 appeared at 20, 56 and 92 and [remained in both
native streams](output-presence.tsv) through beat 250. The ID to
product assignments are inferred from the [model reads](output-loads.tsv)
and [T736 recipes](../T736/recipes.tsv). No product pointer was
queried. The [target observations](target-evidence.tsv) do not
identify an attacker or damage amount.

## Reproduction

Follow [the schedule](../../../changes/2027-01-02-land-sight.md)
with the [pinned inputs](identities.tsv) and [paired test runner](../../../../tools/differential/README.md).
Plan `--family landSight` or the individual families. Keep all
attempts. Use the four complete pairs in order in a separate case
list for the installed run. Use fresh directories.

```powershell
node tools/differential/main.mjs run --cases $complete --work $work --kit $kit --pin $pin --bin $bin --out $out --logsync
node --test tests/differential-land-sight.test.mjs tests/differential-land-sight-recordings.test.mjs tests/differential-sight-recordings.test.mjs tests/differential-vision.test.mjs
node tools/differential/operation-progress.mjs --through T802
node tools/differential/operation-progress.mjs --through T803
node tools/differential/operation-progress.mjs changes --current
```
