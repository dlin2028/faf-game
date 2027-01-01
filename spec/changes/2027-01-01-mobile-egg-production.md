# T736 · Production through XRL0403

The factory flag in [T306](../reference/fixtures/T306/capabilities.tsv)
does not establish a normal production queue. Direct build orders are
available to XRL0403. Each of the following five targets produces one
unit on completion. The ZXA0002 template has zero build rate and no
direct production options. Keep that case separate. The temporary
ZXA0001 gift helper is outside this test.

| Build order | Expected product | Nominal work ticks |
| --- | --- | --- |
| XRL0004 | URL0205 | 89 |
| XRL0002 | URL0309 | 174 |
| DRLK005 | DRLK001 | 334 |
| XRL0005 | URL0304 | 478 |
| XRL0003 | XRL0305 | 534 |

## Reproduce the command

Use the [Syrtis test field](2027-01-01-storm-replacement.md) with
seed 9821 and the [T722 funding schedule](2027-01-01-factory-clearance.md).
In separate matches, create one XRL0403 on Land at tick 5 for
army 1 with identity orientation and center (701,36.9609375,500).
Use the same fire holds. Give a mobile build order at tick 80 with
the selected ID and a one-unit placement centered on
(708.5,36.9609375,500.5), empty metadata and final flag false.
Verify both builder capability and placement at issue. Center distance
is about 7.517. Subtract the body and skirt allowances 6 and 1 before
comparing with range 2. The four footprint corners have the same
ground height as the builder. The nearest prop and marker origins
are at least 20.5 and 15.5 map units from the segment in the
maximum norm.

Use one ordinary and one observed arm per build. Start with XRL0004.
Run a separate pair with a mid-work cancellation and retry on the same
spot. After the poll at 120 clear commands and issue stop. At 140
repeat the same build order, checking the site before issue. If the
live unfinished target still occupies the site, retain a false placement
answer and reissue at the same XZ. Do not
delete anything to force clearance. Report a retained partial product
or blocked retry as observed. Do not credit a restart without observing
which progress and identity survived. Stop sampling after 798 and
record the end at 799. Compare through completed beat 800.

## What establishes production

Retain each entity ID, army, focus, ordered build requests, fraction
and construction state, first and last observed tick, completion and
removal. Distinguish a discarded object from a missing observation.
Require an accepted order, strictly increasing work on the intended
target and exactly one live output of the mapped type, same army,
at the completed target's position. Do not count a builder, build bot,
friend or uncompleted target as a produced unit. Test the one-shot
production behavior separately from regular factory queue behavior.
No retry can count a duplicate as a clean completion.

Observe the parent chain, body XYZ WXYZ, slot 0 and any build or
attachment point that is actually read, before, during and after
work. Separate watches from natural calls. Follow action clocks,
held phases, slider motion and disappearance after completion. Preserve
the output position at birth and after it separates. Measure build
effect calls and random draws where observable. Keep unknown values
explicit. Compare the reference and candidate with matching inputs,
script, cap, recording, live simulation and ordered entries. Reject
altered mappings, late or missing orders and missing samples. Require
paired neutrality for credited probe coverage. Retain the earliest
unequal operation, its field and inputs. Report launcher warnings,
missing checks and post-playback output separately.
