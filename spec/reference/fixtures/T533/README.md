# T533 · Local host and guest on Syrtis Plateau

Use the [T530 host procedure](../T530/procedure.md) on one PC.
Keep the [T529 Player](../T529/README.md) as North, UEF in slot 1.
South is the unmodified 32-bit peer, Cybran in slot 2. Use the
same generated field from each installation's declared source.
Keep explicit mounts and loopback destinations. The private
controller uses no signed-in FAF accounts. The guest bound UDP on
all interfaces. Preserve both native recordings and verify their
identities before and after each opposite-client playback.

## Match

The [first attempt](m01-interrupted.json) stalled during startup.
Both files record a self-destruct command with an empty selection
after 65 advances. Neither seat reported a result or GameEnded.
Both processes exited normally. Exclude the attempt from finished
games. Record the selected entities on every retry.

The [second lobby](lobby.json) reached established and ready on
both seats. The match seed was 23010780. The map seed is a separate
64-bit number in the [field recipe](../T525/map.json). The host
selected its commander and issued Ctrl+K after 109 advances.
[Both clients](m02.json) reported North's defeat and South's victory,
then game end. The readers place those events at beats 185, 237 and
267 respectively. The test exercises a short deliberate defeat.

Both [native files](local-files.json) are 13,527 bytes long, with
different headers and matching command regions. The opposite
[desktop playbacks](m02-desktop.json) reported both end events
and reached the result screen. Four diagnostic reads, one per
file and provider, agree on 1,072 through-end states, eight later
states and 24 computed checks. Six scheduled beats per read cover
0 through 250. The [postflight](postflight.json) rechecked the
protected inputs. The recordings remain private.

## Limits

The host logged [two failures](m02-requests.tsv) during setup,
both associated with [one menu image](menu-01.md). The [new
recipe](../../../changes/2026-12-31-host-paint.md) follows from that
observation. The shared diagnostic reader cannot certify every
live desktop tick. The peer already had the map. This case leaves
ordinary service admission, automatic map delivery, the negotiated
feature mask and full gameplay coverage open.
