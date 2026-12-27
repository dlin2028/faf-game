# L40. Both skirmishes reached a result and needed a forced stop

Both [writers](writers.tsv) reported defeat for the idle UEF seat
at tick 2301 and victory for the Cybran AI at 2353, as
[predicted](method.md). **Neither live shutdown passed.** After
the score arrived, game time stayed at 3:58. The final pace sample
showed no simulation ticks. Each window accepted a close request.
The guard then killed the game. The game and launcher exited −1.
Neither timer reached 18,000. The [next test](../L41/method.md) changes
how the test window receives the close request after the score.

## Live input and files

W32 ran on sim-32 before W34 on sim-34. Both PowerShell plans matched
the commands in order, with the default window and original cap.
Before and after receipts covered 6,481 and 6,500 files respectively.
Both logs showed the nine packages in order, local content, engine
hook, FAF 3840, fixes `0x1F` and the rush AI brain. The headers
matched all 33 typed
[T01 options](../T01/settings.json) with the four requested changes.
Player cheats stayed off. The two AI multipliers were strings set to
`3.0`. Their gameplay effect is unknown.

The raw files matched byte for byte, including their 1,861-byte
headers. Source 0 controlled both armies. The [commands](commands.tsv)
include a resume and a name update at startup, six moderator callbacks
and no player orders. Each file ends with Advance number 2,387, without
an EndGame command. The skirmish inspector accepted this physical EOF
under `--advance-eof`. Canonical closure remains incomplete.

## Four native reads

The [readers](readers.tsv) ran first on the writing build (O), then
on the other build (X). Each used focus −1 and matched all 5,334
[T02 registrations](../T02/registry.tsv) in order. Each reproduced the
two live results and the build counts of 10 and 154. The first and
only Sync end was beat 2383. All 2,384 states through that beat and
the two later states matched across builds. The lane and Sync files
also matched. Each reader exited zero with game over, no mismatch and
no crash. Its seven warnings included a session initialization fault
in `GetPreference`.

Both files contain all 48 [reports](reports.tsv), source 0 once
every 50 beats from 0 through 2350. Every stored digest matched both
readers. Each report followed exactly as many advances as its beat.
That position falls outside the strict earlier-beat window in the
[replay specification](../../replay.md#play-and-verify).
Application by the decoder is unobserved. The desktops supplied
no independent live state or digest history. Stored result echoes
followed each result by seven advances. The statistics and end
echoes followed the Sync end by two advances.

Full statistics failed all four live comparisons. Each matched 135
of 153 leaves. The same [18 numbers](differences.tsv) differed,
including every fractional Sync value. For example, the second
army's mass income rate was 7.05 in live JSON and 7.5 in Sync.
Removing the first zero after the decimal point in each of those
live numbers and rounding to binary32 gives its Sync value.
This pattern does not establish the cause. The comparison kept
the original numbers.

The [physical reads](providers.tsv) matched as multisets after
substituting labels for the build, reader and recording roots.
Their order differed. Each had 9,744 data operations, including
the recording open. The other operations covered 5,116 distinct
inputs, including 38 local content files and 22 local models.
W34O made one fewer mesh metadata query. Warning text differed
in paths, with the same categories in order. Desktop mounts do
not establish every physical provider.

## Three packaged replay attempts

[Desktop](desktops.tsv) P32a stopped because the guard looked for
a new writer receipt during playback. The guard took no endpoint
samples. The desktop logged no echoes, score or timer exit. The
retained [helper](helpers.tsv) log contains all six echoes. The
helper process and exit are unverified. Ten relocated files kept
their recorded hashes.

P32b and P34 played the opposite recording. Both received all six
echoes and logged the score one line before the quit at tick 2383.
The game, launcher and verified helper exited zero in each case.
Both guards reported helper cleanup. Neither desktop sent direct
results. An independent desktop replay end remains unverified.
All five restoration statuses were zero. Endpoint sampling cannot
prove network isolation. Texture fallback messages count separately
from warnings. These runs tested neither the FAF service nor a
human opponent.

## Rechecking the evidence

A separate offline decoder reopened both recordings, the logs and
all four reader traces before comparison with the first scores.
It reproduced the scores and detected 31 changes per writer and
four per successful desktop replay. Controls covered settings,
authority, schedule, final digest, delivery, result timing, swapped
outcomes, missing end, changed state, provider, helper and quit order.

The [public tests](evidence.test.mjs) use screened tables. They
cannot reopen the private captures. Offsets start at zero, log lines
at one. Dots separate echo line numbers. A dash means absent or
inapplicable. The shared report table hashes each 16-byte digest
with SHA-256. The grid hashes lines of beat, tab, digest hash and LF.
