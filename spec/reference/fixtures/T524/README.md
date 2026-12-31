# T524 · XSL0304 after carrier loss

Use the [sim-112 installation](../../../reproduction/sim-112.md)
without overlays. Repeat the [1,760 earlier cases](../T521/README.md)
and the ordinary and observed scripts of each [T523 pair](../T523/README.md).
Use the [differential procedure](../../../../tools/differential/README.md).
Match every script and native recording by digest.

## Correction

The three walker deaths used incomplete root, torso or child motion.
In the zero-scout case the timer at tick 265 sampled root Y below
the waterline. The reference sampled it above the waterline.
The resulting lifetime draw displaced later calls. Other variants
use different slots and timings. Preserve group 428's matching
root and apply the [23 measured contributions](../T523/inputs.tsv)
on the affected paths. A torso-only adjustment introduced a new
state difference on the two-scout variant.

All [eight walker recordings](cargo.tsv) match across 4,008 live
states and views, 88 checks, 37,648 entries, 13,014 markers and
197 helper draws. The [first differences](first.tsv) at script
tick 265 and live beat 272 no longer occur. The two-scout probe
gains marker agreement where live states already matched.
The one-scout ordinary case gains live agreement with its already
matching markers. Six live recoveries and six marker recoveries
span seven distinct [recordings](changes.tsv).

## Regression coverage

The [198 batches](recordings.tsv) contain 884 pairs. All 1,768
recordings match through their caps. This includes 827,612 live
states and views, 18,172 computed checks, 10,944,140 ordered entries
and 6,173,784 markers. Ten scheduled reports are missing from
the native sources. The [separate transport tests](verified-totals.json)
retain all 69 ordinary and 20 observed comparisons, 4,385 poses
and 72 projectile launches. The [comparison](comparison.tsv) has
no through-cap or ordered event regressions.

The [roster](operations.tsv) has observations on 605 of 675 IDs.
Of 6,133 applicable operations, 2,312 match, 100 remain blocked
and 3,721 remain untested. The [structural comparison](sim-112.json)
groups 364 paths into 305 first differences. T246 loads ten models
with 18 groups. There are 124 observed nonexact action paths.
Those are leads for further tests.

## Shutdown

Twenty-two recordings pass all strict comparisons. Twenty-three
have equal tails. States and checks match through shutdown while
12,152 view rows and 96,272 ordered entries differ after the
respective caps. The [lost strict match](tails.tsv) concerns
UAS0202. The tested interval ends at beat 200. At beat 220 the
candidate contains rows after the reference stops. The difference
is five view rows and 50 entries. Neither side read an XSL0304
action in this trial.

[Rerun both scripts](tail-repeat.tsv) twice per edition with
the same pinned tools, replay and script identities, in edition
order 111, 112, 112, 111. The ordinary recording ends its reference
view tail after 19 rows. Sim-111 recorded 24 then 22 in the repeats.
Sim-112 recorded 24 then 21. Both probes also remained exact through
their caps. All state and check tails agree. View and entry counts
can vary within a single build. Keep the primary regression in the
strict totals. The measurements do not establish the cause.
