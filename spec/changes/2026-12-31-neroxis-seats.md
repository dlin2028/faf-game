# T599 · Higher occupancy on Neroxis fields

Extend [T547](2026-12-31-neroxis-eight.md) beyond eight occupied
spots. The measured 3840 game lobby offers 16 occupied slots,
bounded by scenario starts, and distinguishes observers, AIs and
civilians. Team 1 is free for all and 2 through 9 are teams.
There are 19 player colours. The earlier eight-seat recording has
ten replay armies after the neutral and civilian slots. Preserve the
separation between army rows and occupied slots. A parsed name, a
desktop menu option, a local run and a public admission are distinct
observations. Eight remains the demonstrated live maximum here until
a larger game has been verified.

## Fields

Use the [T525 dependencies](../reference/fixtures/T525/README.md),
offline, with one exact signed decimal seed per start count N. Compute
384000000000000000 plus N as an integer and encode it as eight signed
big-endian bytes. For the first attempt use the ten option bytes of
T547 with just byte zero changed to N. Lowercase unpadded Base32,
with the unchanged `neroxis_map_generator_1.23.0_` prefix, produces
these suffixes.

| N | Seed and option tokens | Proposed title |
| ---: | --- | --- |
| 10 | `avkd35zjyaaau_bieaeaajcucqagkz` | Syrtis Ten |
| 12 | `avkd35zjyaaay_bqeaeaajcucqagkz` | Syrtis Twelve |
| 14 | `avkd35zjyaaa4_byeaeaajcucqagkz` | Syrtis Fourteen |
| 16 | `avkd35zjyaaba_caeaeaajcucqagkz` | Syrtis Sixteen |

Check the full name and decimal seed token, N starts, 512 units,
two teams, POINT2, and all remaining T547 parameters. Parse before
generation. Generate twice in separate fresh directories using only
the name. Require the seven expected files, exact relative paths,
lengths and SHA-256 on each. Require one unique playable start per
declared army. Compare actual terrain, water, playable area, props,
resources, individual offsets and radius, army order and extra
civilian records. Preserve nonblocking prop and texture dependencies
separately from observed blockers. Record all differences and reject
a substituted, stale, renamed or partial map.

If generation fails for capacity, preserve the failure. Retry the
same seed with only the size byte changed from 8 to 10 (640) then
12 (768). Record a new complete identity before using any such field.
Do not alter files or game settings to force a pass. Keep all old
field recipes, tools, installations and vaults intact. Never distribute
an original map or make a service request during this experiment.

## Seat checks

Process the ten-start case first. Test the highest available count
next. For each verified field check the full roster and a last seat
closed. Use the [T548 setup](2026-12-31-neroxis-eight-games.md)
and one-based starting slots. Assign Test1 through TestN in numeric
order, always preserving the original seat number. Check that the
odd/even starts are opposing pairs before using the existing team
assignment. Repeat the eight T548 faction, personality and team
choices in 9 through 16. The groups are distinct players even when
faction and AI repeat. Keep match seed 4165 and all 33 defaults.
First cap at 28,000. Keep an unresolved cap separate from a completed
game and never equate a missing result with defeat. Use both native
writers and both readers and record every comparison as in T548.

Require explicit confirmation of starts, participants, player names,
teams, colours, orders and authority, map and setup details, mount
order, loaded inputs, states, checks, stored reports, termination and
timed army results. Include a negative test for over-capacity and
substituted maps. Keep legacy checks with their own limits. The existing
eight-seat local picker and the replay-selection guard each need
separate verification. Admit a larger roster only for a validated
corresponding field. Do not infer broader support from a permissive
parser. Record remaining runtime and service limits separately.
