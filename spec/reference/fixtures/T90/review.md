# Independent check of the synthetic binding trials

On an authored, stationary owner with a tap rest offset of 2 and
a slider displacement of 4, a held identity key left an offset of 4
in relative mode. Omitting the tap binding or masking it left 6.
The held key removed the rest offset while preserving the earlier
slide. The active key gave 5 then 6. Sampling only the end would
have missed its effect. The [site readings](review-sites.tsv)
use world units relative to the owner.

These are local, capped scfa-re trials with sim-32 and FAF 3840.
Each pair contains a server run and playback of its recording at
focus −1. Neither role finished a game. The trials establish no
result for an original actor, ordinary service match or provider change.

## Clock and admission

The first U attempt spawned at tick 5 and armed at 7. Its requested
three ticks elapsed in two. Both roles missed the target.
The two vision radius warnings per role also remain in the record.
Revision 2 changed the radius from 1 to 2 and tested the scheduler
without spawning a synthetic unit.

Each role produced 13 consecutive pulses at ticks 6 through 18.
The nine [second waits](review-clock.tsv) took one fewer tick than
requested at starts 5 and 11. Only request 4 took three ticks at both
starts. No unit creation was needed for the offset. The test leaves
other starts and wait lengths open. Every revised controller spawned
at 5, armed at 8 and woke at 10. At ticks 9 and 10 animation time
was 0.5 and 1 second. The fraction followed the same values.

Every revised log had seven warnings. One was a startup fault in
SessionInit at the preference lookup. The assessor matched its full
warning signature, traceback and startup position against the
corresponding role on an unrelated synthetic field with the same
build, kit and package order. That field used a different roster and
a different stop beat. It controls the startup diagnosis only.
Each revised result requires this exception. The comparison cannot
exclude an effect common to all runs.

## Frozen tests

The [pair ledger](review-pairs.tsv) lists the rejection first. The
next ten pairs qualified before the negative slide was tested.
The final four pairs tested the reserve without changing predictions.

| Group | Pairs | Events per role | Live states per role | Scheduled checks per role | Later reader states | Later reader views |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rejected first U | 1 | 15 | 33 | 1 | 4 | 5 |
| Revised clock and controls | 10 | 449 | 330 | 10 | 40 | 50 |
| Reserved slide | 4 | 60 | 132 | 4 | 12 | 29 |

The server and reader produced identical event sequences in each pair.
The two [offset series](review-sites.tsv) begin one tick after setup.
Each control used a fresh owner. The slider ran before the animator
except at the late site. The mask column records the initial setting.

* Overwrite put the held key at 0. Moving the slider after the animator
  restored 4. Zero rest removed the distinction between unbound and
  held in relative mode. At the disable site the cue returned to 0
  and the tap to 6 on the second update.
* In the [release trial](review-release.tsv) both children followed the
  owner at offset 0 through tick 12. Detachment succeeded after that
  reading. The mask took effect by the next reading. At 13 and 14
  the retained child followed the tap at 6. The released child stayed
  at 0 and reported itself as parent. The samples cannot establish
  order within an update. Detachment and masking occurred together.
* The reserved slider displacement was −3. All four relative variants
  shifted by −7 at every sample compared with the first row. U and M
  stayed at −1, H stayed at −3 and A gave −2 then −1.

## Independent checks and limits

The reviewer checked the frozen design and base identities, 13 inputs
plus a receipt per attempt, tool digests, launch records and ordered
mounts. The reviewer decoded the rest transforms and clip keys, then
compared event rows with scalar predictions. U to H changed only the
three binding name bytes. H to A changed the final X key. M used A's
clip with the tap mask. A moving cue verifies playback even when the
tap did not move.

Only the reader recorded disk operations. The fixture counts include
repeated mappings. Each reader opened the terrain and mapped the save,
script and four blueprints, each blueprint twice. The clock needed
neither mesh nor clip. Other runs read the clip and each owner mesh
they used. The 5,344 registry rows retain the control's 5,334 rows in
order after excluding ten fixture entries. The recorded kit identity
and mount paths link the two roles. This review did not rehash the
installation or independently trace server reads.

Every pair matched all states at beats 0 through 32 and the sole
scheduled check at 0, including the stored report. The server stopped
at 32. The native stream has one source selection, one check and the
listed number of single-step advances. Later reader states and rebuilt
view rows have different counts and remain separate.

Each revised controller run differed from the clock on all 28 states
starting at 5. Within each of the first, controls and reserve groups the four
variants agreed on every live state, view and view entry despite the
measured tap differences. The first and reserve groups also matched
each other on these streams. The rejected and revised first U runs
matched on every live state but differed on views at 5 through 32.
The changed radius and schedule prevent attribution to either alone.

Run `node --test review.test.mjs` here to check the screened tables.
These checks cannot reopen private evidence. To challenge the scalar
rule on a new fixture, vary only slider precedence in relative mode.
With identity rotations predict the same offsets. Use a distinct
consumer before inferring any gameplay effect.
