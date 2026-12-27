# T71 · Full matches on sim-30

**44 of 54 local Atlas recordings passed strict verification.** All 54 reached a natural result. The unmodified scfa-re reader reproduced all 615,796 live state digests and 12,344 computed checks. The [result captures](outcome.tsv) contain 615,904 frames including the two additional frames per match. All [277 army results](armies.tsv) agreed, with 138 victories and 139 defeats. The fixed rosters recorded 85,217 builds. The [plan](README.md) records three rejected requests before any simulation began. All eight groups subsequently ran on the pinned installation.

## Recording failures

The [recordings](fresh.tsv) contain 12,338 reports. Of these, 12,336 cover a scheduled live check. The two additional reports correspond to the next check after the first result. Eight recordings omit a final live report. The other checks passed, including payload, sequence, source and timing. The [timing records](runs.tsv) show 644 reports at the measured beat and 11,694 later. The largest delay was 94 advances.

| Field | Last live beat | Advances | Missing report | Extra report |
| --- | ---: | ---: | ---: | ---: |
| A48 Sea of Reed | 13,151 | 13,152 | 13,150 | — |
| A31 Cassia Gardens | 10,011 | 10,012 | 10,000 | — |
| A39 Moonwash | 6,699 | 6,711 | — | 6,700 |
| A32 Teal Anchorage | 13,255 | 13,256 | 13,250 | — |
| A47 Redglass Hills | 6,759 | 6,760 | 6,750 | — |
| A34 Ochre Run | 10,855 | 10,856 | 10,850 | — |
| A17 Switchback Vale | 10,751 | 10,752 | 10,750 | — |
| A02 Glasswater Narrows | 13,203 | 13,204 | 13,200 | — |
| A04 Brass Escarpment | 7,907 | 7,908 | 7,900 | — |
| A38 Peridot Yard | 9,299 | 9,310 | — | 9,300 |

Keep these failures in the standard recorder series. [T69](../T69/findings.md) tests a separate experimental change to recording time. Changing the acceptance interval to include shutdown would mask the additional reports.

## Changes since sim-26

With identical match input, 49 fields retained every live digest, check, winner and end beat. On the other five fields the first different state preceded the first different check. **A29 changed winner from team 2 to team 3.** Team 2 won all other fields. These comparisons use [separate new matches](compare.tsv) on each edition.

| Field | sim-26 end | sim-30 end | First differing state | First differing check | Differing states | Differing checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A29 | 39,383 | 45,127 | 14,399 | 14,400 | 24,985 | 500 |
| A30 | 24,283 | 24,159 | 17,881 | 17,900 | 6,279 | 126 |
| A52 | 23,655 | 20,563 | 11,977 | 12,000 | 8,587 | 172 |
| A07 | 13,891 | 13,483 | 9,492 | 9,500 | 3,992 | 80 |
| A28 | 14,343 | 13,871 | 7,145 | 7,150 | 6,727 | 135 |

Across the common interval, 50,570 of 610,052 states and 1,013 of 12,229 checks differed. Count the two tails separately. Sim-26 alone had 4,096 states and 81 checks. Sim-30 alone had 5,744 states and 115 checks.

The [warning log summary](fresh-warnings.tsv) shows 60 failed named attachment lookups on A29 in each role. No other field reported one. The [short lookup controls](attachments.md) check a specific set of 20 names. Success on those controls leaves additional requests and the causes of the changed outcomes open.

Run `node --test spec/reference/fixtures/T71/*.test.mjs` from the project root to verify the published records. The matches used independent fields and a single local build at a time. Claims about unmodified FAF 3840 peers, other maps or replay interchange require separate evidence.
