# T518 · Private host and guest with sim-108 Player

[Player](../T512/README.md) hosted and joined the pinned 32-bit
FAF 3840 peer. Both mixed games ended normally. Both clients then
played the opposite writer's recording in each game. The four
playbacks reached the score screen and showed both game end events.

The [private protocol](../../../changes/2026-12-31-private-mixed.md)
used one machine, a local controller and the original SCMP_012 map.
Player received only the four map files in addition to the packaged
inputs. The other seat used its own original game and data. Both
peers received loopback destinations. The 32-bit client bound its
assigned UDP port to all interfaces. These games do not establish
service admission, remote connectivity or original-free map support.

## Orders, results and playback

The self-destruct order came from the x64 seat. Source 0 is the
host and source 1 the guest. The table gives command advances before
that order, total advances and the final beat seen on replay. The
desktops established the outcomes. Their logs do not supply an
independent state trace or precise live terminal beat.

| x64 provider and role | Seed | Source | Before | Total | End | Defeat | Victory |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| [Original host](b04.json) | 34604522 | 0 | 112 | 277 | 267 | Army 1 at 185 | Army 2 at 237 |
| [Original guest](b05.json) | 102393240 | 1 | 113 | 280 | 271 | Army 2 at 189 | Army 1 at 241 |
| [Player host](m01.json) | 26418000 | 0 | 113 | 280 | 271 | Army 1 at 189 | Army 2 at 241 |
| [Player guest](m02.json) | 108468315 | 1 | 113 | 280 | 271 | Army 2 at 189 | Army 1 at 241 |

The two writers in each pair produced distinct files and equal
command regions. Typed headers had six reordered tables. Each
source supplied all six scheduled values from beat 0 through 250
in steps of 50.

Play both files from each game on the pinned headless reader in
observer mode, once with each provider. Compare the state stream
including shutdown, checks, ordered registration, Sync, lane
lengths, terminal beat and army results. Across the four mixed
recordings these comparisons agree on 1,088 states through game
end, 24 scheduled values and eight subsequent rows. Count each
file once despite the eight reader executions. Opposite desktop
playback adds a separate check on the actual clients.

## Limits and failures

The [preflight](preflight.json) found the four L30 paths unavailable
and a different system executable. The [selected inputs](inputs.tsv)
exclude that executable. The first two startup attempts
([b01](b01-startup.json), [b03](b03-startup.json)) failed before
device creation. The [isolated control](b11-startup.json) reached
Idle with temporary application data under the temporary home.
Its shutdown watchdog forced exit before any match. See the
[startup comparison](startup-delta.json). The completed
[controls](post-baseline.json) and [mixed trials](post-mixed.json)
kept the 39 selected identities, 6,370 Player content files and
eight recordings intact.

Both live mixed games logged revision 3840. The x64 client reported
fixes 0x1F. No override forced features and no log identified the
actual negotiated mask. The x64 live and replay logs each have
seven warnings and a preference traceback. The 32-bit client has
six live warnings and five during playback. Those counts also
occur in the original-data controls.

On the Player guest, two messages before simulation identified
one missing [background](menu-03.md). Player playback of the
original guest-role control also missed a [scorch texture](scorch-004.md)
after the order. The results do not establish visual fidelity.
No extra live games were used to force a random menu choice.
