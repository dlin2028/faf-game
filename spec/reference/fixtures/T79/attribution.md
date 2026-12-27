# T79 · Five requesting models in the sim-30 A29 recording

The [selector observer](observed.tsv) recorded 9,448,174 operations.
All 60 errors matched the [warning sequence](warnings.tsv) on the
original server and all three readers. The [other statuses](statuses.tsv)
include 2,716 ordinary misses and zero invalid calls. No request was
[unresolved](unresolved.tsv).

| Unit | Failed selector | Calls | Caller | T06 field |
| --- | --- | ---: | --- | --- |
| UAA0203 | Turret_Muzzle04 | 32 | PlayFxMuzzleSequence | final2 |
| URS0201 | AA_Barrel_L01 | 1 | PlayFxMuzzleSequence | final3 |
| UES0202 | Back_Turret02_Projectile03 | 2 | PlayFxMuzzleSequence | final1 |
| URA0104 | Char02 | 3 | CreateFlash | final3 |
| XSL0303 | Exhaust_Center | 22 | CreateTerrainTypeEffects | final4 |

Every [failed request](requests.tsv) reports the unit directly and
uses argument 2, a string under the extended rule. CreateFlash called
CreateLightParticle. The other callers used CreateAttachedEmitter.
Each model matches exactly one [T06 actor and recording](actors.tsv).
The [positive reads](reads.tsv) agree across all three readers. Each
read XSL0303 twice and each other requesting model once.

The [prior-pair table](prior.tsv) is empty. Forty earlier query tables
contain seven string observations with the same spellings on UEA0104,
URA0107 and XAA0305. Each concerns a different model. The
[separate short controls](short.md) measured all five pairs on the
models above. Their indices come from those tests.

## Reader and warning checks

The [original game](../T71/fresh.tsv) ended at beat 45,127. The
[eight results](../T71/armies.tsv) agree with the original recording
and its outcome receipt. Team 3 won with army 4. The original reader,
T16 ordinary repeat and T16 observer all exited 0, ended without a
crash and reported no mismatches. The two T16 repeats ran one after
the other in separate private profiles.

The [reader streams](readers.tsv) agree byte for byte on 45,130 states,
903 computed checks and 5,334 registrations. The live prefix matches
the 45,128 server states through the game end. The tail covers beats
45,128 and 45,129. Each [recorded report](reports.tsv) comes from source
0 and matches its scheduled check. The delay ranges from 0 to 20
advances with seven same-beat reports. The last report covers beat
45,100 after 45,111 advances. The recording ends after 45,143 advances.

The [warning totals](notices.tsv) are 311 on the server and 313 on
the original reader. Each T16 repeat adds one profile startup notice.
All 313 reader categories agree in order after excluding that notice.
The three readers share the same set of normalized operations and
paths. [Operation counts](access.tsv) differ on three entries for the
ordinary repeat and two for the observer. Both made six extra reads
of a projectile resource and one extra metadata check on a mesh
package member. The ordinary repeat made one fewer metadata check on
a prop. [The count differences](access-differences.tsv) leave the unit
model reads unchanged.

## Recheck the screened results

Run the [warning](warnings.test.mjs), [repeat](repeats.test.mjs) and
[request](requests.test.mjs) checks with Node's test runner. They use
public fixtures. They cannot replay or remeasure the private recording.
The stream digests cover the exact original bytes. For the
registry, join each T02 ordinal and identifier with a space and end
each row with CRLF. The category digest covers one category per line
in order with the startup notice removed.

The [error order](error-order.tsv) gives the request group at each
warning ordinal. For the error digest expand it to the model filename,
reported unit, native binding, argument, rule, selector type, exact
name, a dash for the missing index and the status. For the status
digest use the status and count in first-seen order. For these two
digests use tabs between fields and omit the header. Hash categories,
errors and statuses as UTF-8 with an LF after every line using SHA-256.

These results concern one local, independent sim-30 recording under
FAF 3840. They establish no cross-provider simulation agreement, model
geometry or FAF lobby result.
