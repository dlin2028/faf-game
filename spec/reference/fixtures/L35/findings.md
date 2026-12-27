# L35. Local skirmish and replay evidence

**The private sim-32 game reached a result.** Its native reader
ended at beat 323. The packaged desktop replay requested exit at
tick 323. The five packaged starts stopped on timers before any
direct results. The [method](method.md) remains a diagnostic.

## Four private starts

The first two [starts](starts.tsv) opened the online launcher.
The guard requested closure on both. The second recorded an
unexpected established connection. The first saved 83 advances.
The second saved an empty recording. Both failed the offline check.

The early control added `/nolauncher` to the private command.
The local receipt matches the predicted sim-32 manifest, launcher,
engine and init hashes. Its `-ShowPlan` arguments match all three
packaged custom starts in order. The original shell invocation
is unknown. The diagnostic added `/testinput` and a time limit.
All 24 logged steps reproduce the input hash. A right click
preceded Ctrl-K.
The recording contains a Move after 119 advances and a delayed
self-destruct request after 163, both for the same unit. The
early recording has only the self-destruct request.

Both games used Relay Plain, seed 10393 and the five default 3840
fixes. A single source controlled the human UEF seat on team 2
and the easy Cybran AI on team 3. Each log records an AI brain.
Both games reported a human defeat and AI victory. The accompanying
exit log reports success and restored settings without a case ID.
The separate guard exit for the local run is unknown.

## Two native reads

| Recording | Defeat | Victory | Sync end | State and Sync rows | Final advances | Checks matched |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Early | 193 | 245 | 275 | 278 | 279 | 6 of 6 |
| Local | 241 | 293 | 323 | 326 | 327 | 7 of 7 |

Each [reader](readers.tsv) matched the live result beats and actors.
Each emitted statistics and one end flag at the Sync end beat.
Against each live statistics table, 140 leaf values matched and
10 numbers differed. The cause is unknown. Each reader exited
zero with no reported desync, mismatch or crash. Each retained
seven warnings, including a session initialization fault in
`GetPreference`. The local reader's physical accesses resolved to
the predicted package and archive members, the recording or its
reader directory. The live mount set remains unverified.

The writer placed every [check](checks.tsv) after exactly as many
advances as its beat number. Offsets count bytes from zero.
The two SHA-256 columns independently identify the 16 bytes in
the recording and the decoded reader check. The recording ends
with an advance. Stored result echoes follow the live results by
seven advances. The statistics and end echoes occur two advances
after the native end.

## Nine timed desktop exits

All [nine receipts](desktops.tsv) match their predicted edition,
requested tick and engine quit log. All record exit zero, no
stop flag and a zero restore status. Each session has private
profile, cache, temp and vault directories. No log shows the
launcher page. Neither a menu switch nor sampled endpoints prove
network isolation.

The three custom starts and two direct starts each saved seven
more advances than the requested tick. Each logged eight warnings.
Only the custom starts logged a discarded game object, also seen
in both completed private games. Each playback logged seven
warnings. The tables count traceback markers separately.

Desktop04 echoed two of six events. Desktop07 echoed all six
and logged score data after the quit request. Desktop08 and
desktop09 echoed all six and logged score data before that
request. Desktop09 played the local recording. The other three
played the early recording. No packaged run sent direct results.
Echoes alone cannot establish an independent native end, a visible
score screen or full live state agreement.

The offline tests check the screened tables. They do not reopen
the private inputs. A dash marks an absent or inapplicable event.
