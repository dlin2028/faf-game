# T760 · Playback after commander combat

Both untouched Player files from [the two unlogged T757 games](../T757/trials.tsv)
reached score on the installed 32-bit FAF 3840 desktop. In both
games North and South each reported **army 1 defeat −10, then
army 2 defeat −10**, followed by game end. Both games displayed
351 seconds. Each desktop exited normally after score, with eight
warnings, zero traces, zero errors and no observed desync or endpoint.

| Player file | x64 result beats in order | x64 end | x86 result beats | x86 end |
| --- | --- | ---: | --- | --- |
| m51 host | 3,481 and 3,481 | 3,511 | unavailable | unavailable |
| m52 guest | 3,485 and 3,485 | 3,515 | unavailable | unavailable |

[The observed desktop results](events.tsv) preserve both streams
in log order. Four [clean x64 reads](../T757/readers.tsv) per game
supply the index and timing comparison. Do not convert the whole-second
display to a tick. The x86 client also leaves state digests, ordered
Sync views, selected fixes and scheduled check values unobserved.
The two live games used x64 on both sides. This test measures local
playback on x86. An ordinary lobby exchange remains open.

## Reproduce

Use the [procedure](../../../changes/2027-01-02-x86-combat-playback.md)
and the private 32-bit application identity in [T688](../T688/inputs.tsv).
Check the [recording hashes](../T757/recordings.tsv), both command sources
and ordered reports before launch. Read just the Player file from m51,
then the Player file from m52, in separate fresh profiles at ordinary
speed. Check all 23 mounts, the field inputs, both end notices and score
before closure. The [desktop receipts](desktop.tsv) include the input
hashes, the reader, closure status and the sealed request digests before
and after each run. A dash marks the absence of an observed difference
or an unexposed value.

Run `node --test tests/neroxis-x86.test.mjs` to check both families of
screened results. The earlier [T754 control](../T754/README.md) has
a defeat and a victory, with a different army losing in each game.
The combat check keeps both defeats in the observed order even when
the two x64 result beats are equal.
