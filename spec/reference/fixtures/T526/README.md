# T526 · Neroxis mixed sessions on sim-108

Both completed private games reached matching outcomes and score data. All four opposite-client desktop playbacks reached the same two army results, both recorded ends and score. All eight mixed game and playback processes exited zero without a forced stop. The 32-bit peer bound its assigned UDP port on all interfaces. All supplied peer and controller destinations were loopback. The guarded mixed games used the existing local vault map, isolated profiles and explicit single-field mounts as described in the [procedure](procedure.md). They do not establish service admission, exclusive loopback listening or ordinary map acquisition.

| Trial | x64 role | Seed | Source after advances | Final advances | Defeat beat | Victory beat | Reader end |
| --- | --- | ---: | --- | ---: | --- | --- | ---: |
| [b01](b01.json) | Original host | 30412317 | 0 after 103 | 268 | Army 1 at 177 | Army 2 at 229 | 259 |
| [b02](b02.json) | Original guest | 111035446 | 1 after 109 | 276 | Army 2 at 185 | Army 1 at 237 | 267 |
| [m01](m01.json) | Player host | 26712848 | 0 after 101 | 267 | Army 1 at 177 | Army 2 at 229 | 259 |
| [m03](m03.json) | Player guest | 233598079 | 1 after 109 | 276 | Army 2 at 185 | Army 1 at 237 | 267 |

Every completed pair preserved distinct native identities and matched command bytes. The eight mixed diagnostic playbacks agreed through end on 2,112 state rows, plus 16 tail rows. The 48 scheduled comparisons matched both sources at beats 0, 50, 100, 150, 200 and 250. Every trace matched the expected 5,334 ordered registrations. There was no first simulation difference. Every ordinary game reported the expected FAF 3840 revision, and x64 reported fixes 0x1F. The precise terminal beat comes from the diagnostic readers. A per-tick live trace and explicit negotiated feature mask remain unobserved.

## Desktop differences

The first field fallback on Player was `/textures/environment/defaultbackground.dds`. Each fixed Player preflight had 57 fallback messages. The m01 host and its playback had 60 and 57. The m03 guest and its playback had 66 and 57. All six runs covered the same 38 T525 paths. No automatic load failure was observed for `/env/redrocks/props/trees/carotenoid01_s1_lod2_albedo.dds`. The [headless table](metadata.tsv) contains only the 11 T525 metadata hits for each run. The [summary](summary.tsv) counts all warnings across a trial, including diagnostic reads.

- The m01 Player host automatically requested background 03 after CreateLobby and before HostGame. The UEF lookup failed at line 312 and the short load at 313. No shared-path load or fallback was logged for that selection. The [m01 table](m01-requests.tsv) distinguishes this from field fallbacks. This was the first resource discrepancy. No other T526 ordinary log showed that 03 selection.
- The m03 Player guest and the same Player reading the host recording both failed [scorch 003](scorch-003.md) after self-destruction. See [m03 requests](m03-requests.tsv). Neither log announced a fallback for that request.
- Both x64 desktop profiles have the same preference-related traceback. Headless logs have a separate unavailable preference call. The m03 32-bit host also logged an unhandled message type 106 from the assigned guest. Its reciprocal playback logged SofDec 1060102 after score. See [warning categories](warnings.tsv). These two observations are specific to the measured attempts. No cause is assigned.

## Interrupted trial

The [m02 guest attempt](m02-interrupted.json) was interrupted during a user pause after both scores and ends but before the exit receipts and writer hashes. Both retained files parse to 276 advances with identical commands and 12 source reports. Their digests were first captured after resumption. The [guest log](m02-requests.tsv) recorded 63 fallbacks on the same 38 paths. The preflight guard detected the three transient game-suppressed shortcut flags after the pause. The coordinating reviewer restored the verified mask, and this reviewer independently verified zero deltas before the separate m03 session and again after both m03 desktop playbacks. No m02 exit, terminal beat or replay pass is claimed. The original m02 files remain unchanged.
