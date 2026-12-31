# T612 · Foot contact during boarding

Follow the [contact specification](../../../changes/2026-12-31-boarding-contact.md).
Use the two families `boardingContact` and `boardingApproach`
with the [paired runner](../../../../tools/differential/README.md).
Both use the flat field and seed 9821. Recordings, mounts and script
digests are in [ride](reference.tsv) and [approach](approach-reference.tsv).
The first ride probe failed to parse. Only the corrected p2 enters
the measurements. Keep private recordings and unsuccessful runs
outside the candidate installer.

## Short controls

For Ride load a URL0001 onto URA0104, unload and walk after release.
For Approach stagger six carriers and twelve walkers. Compare the
[actual commands and observations](approach-observations.tsv)
including the 18 foot comparisons during nine overlapping walks and
folds. Convert XYZW to WXYZ only once. A script poll may see a newer
body than the detector. Subtract the committed body at the callback
for local height. At detector 90 the slot 23 height for rider 8 is
0.1953221559524536 in the reference. The first later script poll is
at 91. The [crossing checks](crossings.tsv) do not replace the actual
[callback observations](contacts.tsv). Of 5,742 projected XYZ triples
in the short controls, 57 use measured root coordinates because the
probe did not record velocity.

| Trial | Baseline contacts | Reference contacts | Baseline treads | Reference treads |
| --- | ---: | ---: | ---: | ---: |
| Ride | 10 | 11 | 10 | 11 |
| Approach | 142 | 134 | 54 | 50 |

The [ordered comparison](arms.tsv) first differs at tick 37 in Ride
and 56 in Approach. Missing and extra callbacks shift later rows.
The [aligned counts](aligned.tsv) distinguish those shifts from
genuine changes. In Ride three contacts are missing and two are
extra. In Approach the eight extra contacts split evenly between
Land and Seabed. Only the four Land contacts add tread operations.

The ends arm removes endpoint tracks only. The legs arm changes the
six parent tracks in each fold and release. The full arm does both.
Both legs and full recover all 3,268 and 6,459 probe markers, while
ends preserves 2,373 and 5,232 differing ordered rows. Keep the
reference absence of both endpoint contributions in the final change.
The [access record](loads.tsv) distinguishes the two actions and
the unchanged walk. No live state or scheduled check differs here.
Shutdown tails still vary.

## Fourteen

Replay the [two T602 recordings](../T602/README.md) on the original
seven-map installation with the two-file diagnostic directory. Use
normal reader flags and no observation hooks. Verify the file-access
trace. The first pair searched the installation before the diagnostic
directory and reused the installed action. Preserve those results as
negative controls. In the corrected pair put the diagnostic directory
first. Both readers read AFold once from it. Neither reads AUnfold.

Both [corrected reads](playback.tsv) then match all five reference
stream digests, including the counts 576 at 12,250 and 561 at 12,290.
The first pair retains 577 and 562. Every read reaches 17,546 states
including two shutdown states, 351 checks and all 14 timed results.
The 16 script faults and 24 failed adjacency callbacks are shared.
This intervention ran on sim-118 Player. It is separate from final
package verification and from service multiplayer.

The [screened reconstruction](fourteen/README.md) describes the two
moving legs, the velocity-adjusted body and the fold hold. Its paths
prefixed by `../cross/fourteen/` name private reviewer receipts.
Use the public [reader digests](../T602/fourteen.json) and
[lane comparison](../T602/lane-observations.json) here. Only the
narrow probes retained full-stream agreement. The two intrusive
probes first changed state at 12,287. The initial timing observer
missed text IDs, and the corrected timing read confirmed seat 42.

Run `node --test tests/differential-boarding-contact.test.mjs tests/paired-boarding-effects.test.mjs tests/neroxis-boarding.test.mjs`.
