# T33 · Play the independent Atlas fields to a result

The [short map trials](../../../atlas/trials/README.md) stop after
75 beats. The T23 and T25 late trials only use three Atlas fields.
Test all 54 independent fields separately at capacity. Use the frozen
sim-11 provider with manifest
`4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7`
and the ordinary T23 native tools. Use one unmodified server per game,
no desktop, controller, spectators, extra mounts, reference data,
mods, network opponents or altered packages. Request seed 4165,
speed 10, T01 defaults and no additional orders. Allocate slots in
declared order with the same repeating faction sequence 1, 3, 2, 4,
alternating fixed teams 2 and 3 and AI keys rushcheat and easy as in
T23. Stop at beat 28000 only if there is no earlier result. Never
count a bounded stop or failed process as a completed game. Retain
warnings and investigate new missing providers.

Use profile standalone-3840 with the ordinary ordered player indices.
Army in the result and StartSpot in the recording are the one-based
player slot. ArmyName must be read from the independent scenario's
declared start list at that index. Check the full numeric-key list in
the recording against the [catalog](../../../atlas/catalog.tsv), and
check the participating armies against those expected labels. In
particular the first StartSpot on Evening Locks is 1 and its ArmyName
is ARMY_8. The result is still for army 1. Do not reorder players or
accept a recording's self-declared sequence as the expected value.
Reject a missing, duplicated or inverted label, a string in place of
a numeric slot or an inconsistent assignment. Preserve checks on
other fields and non-Atlas profiles.

Test every intact recording in a fresh independent reader. Require
a matching manifest and field, valid full registry and disk reads,
game end and result, same-order seat and faction data, at least two
opponents building beyond initial spawn, no crash, every live state
and independent scheduled check, and each verification command checked
separately. Keep missing, differing and excess commands distinct.
A replay with a missing scheduled report fails the strict check even
if complete live and playback samples agree. Record timeouts, draws,
nonterminal results, changed final states, incomplete instrumentation
and early stops without dropping them from the total.

Two independent workers can split the table by zero-based catalog
index modulo two. Keep the original A01 through A54 identifiers and
the manifest and replay digests in the published summary. Compare
total build activity, first failure and coverage, plus grouped warnings.
No pending case contributes a pass. A full result here concerns a
standalone game on a new map, never an equivalence to a stock map.
