# T754 · Two x64 recordings on the installed 32-bit FAF desktop

Both [local playbacks](desktop.tsv) reached score on the original
32-bit FAF 3840 reader. Both observers reported the [same army
outcomes](events.tsv) as the x64 readers. The desktop emitted both
end events, displayed 43 seconds, accepted a close request after
score and exited with code 0 in each case. Neither attempt required
a forced stop. Six warnings, zero traces and zero errors were
recorded per run. No desync or endpoint was observed.

| Player writer | First result | Second result |
| --- | --- | --- |
| m51 host | North lost | South won |
| m52 guest | South lost | North won |

## How to repeat

Follow the [x86 procedure](../../../changes/2027-01-02-x86-two-seat-playback.md).
Use the [T688 private runtime pin](../T688/inputs.tsv), its 23 ordered
mounts, separate writable paths and the private map root. Verify the
actual terrain, save and script use. Verify the [T746 recordings](../T746/recordings.tsv)
and both command sources before playback. Keep each unlogged game’s
Player file untouched. Both pairs carry the five fixes explicitly.
Use only the named reader with the original setup and native replay
switch. Preserve the process, endpoint and desktop checks. The reader
must reach the results and score before closure. Recheck the input
identities afterwards. The before and after hashes cover the same
verified request and input identities, including each recording.
Both new playbacks passed, so the fallback control was unnecessary.

The 32-bit reader exposed neither exact result and terminal beats
nor the selected fixes, state digests, ordered Sync views and
scheduled check values. A dash marks an unavailable value or the
absence of an observed difference. The seconds display cannot
supply those missing beats. The earlier x64 measurements remain
separate. This test covers local replay consumption. Ordinary
lobby admission, automatic delivery and a live 32-bit peer issuing
a move are still open.
