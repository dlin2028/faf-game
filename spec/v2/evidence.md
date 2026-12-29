# V2 measurements and coverage

Start with the [implementation contract](README.md). The baseline
tables preserve the 28 December review of sim-67 at
`0a68565ab5c81ee669b1c282eaddaaa5233a0ecd`. The [sim-72 report](../reproduction/sim-72.md)
compares a new build to the reference and sim-71.

## Moving points

[Four parent chains](data/test-points.tsv) account for the
remaining T114 differences on sim-71. The [phase summary](data/phase-summary.tsv)
and [per-tick comparison](data/phase-check.tsv) cover an offline
diagnostic **before aim**. The earlier builds matched none of the
173 moving positions. The reference calculation matched 126.
It missed all 52 URL0402 positions, including five at rest.

The [controller measurements](data/motion-controls.tsv) resolve this
residual. Each row follows the [body and clock](data/observations.tsv)
at the same unit and script tick. The two observed columns give
world XYZ and signed forward. Computed columns give local XYZ and
WXYZ before and after aim, then world WXYZ. Each word is a binary32
bit pattern, most significant digit first. `=` repeats the pre-aim
frame. A dash means no aim on this path. The recorded headings
are zero. See the [composition and timing rules](../changes/2026-12-28-moving-attachments.md).

| Unit | Point | Moving samples | Stationary samples | Parent and endpoint checks |
| --- | --- | ---: | ---: | ---: |
| UEL0301 | Engineer pod 19 | 39 | 13 | 156 |
| UAL0401 | Head 5 | 41 | 11 | 156 |
| URL0001 | Turret 7 | 46 | 6 | 156 |
| URL0402 | Muzzle 35 | 47 | 5 | 208 |

### Repeat the comparison

Run `node --test tests/moving-attachments.test.mjs`. The
[evaluator](evaluate.mjs) extends the review's offline calculation
with local and world checks after each aim contribution. It uses
the recorded body and clock. It cannot establish that either one
would arise in a game.

Use [T06](../reference/fixtures/T06/build-inputs.mjs) to generate
final1 through final3. Keep an ordinary copy. In another copy of
each field insert [the observer](observe.lua) immediately before
the unique line with five spaces and `WaitTicks(45)` in
`creationlab_script.lua`. Keep the observer bytes including the final
LF. Append three bytes `0d 0a 0a` before the wait line. Recheck the [six scripts, recordings and other inputs](data/observed-runs.tsv).
Use the same seed 9821 recording in each pair. Use fresh profiles,
working directories and caches. Mount the selected test map first
at `/maps/creationlab`. Keep the pinned package order. Run the
ordinary headless reader with these arguments.

```text
--replay RECORDING --focus -1 --blueprint-order order.txt --disk-trace disk.txt --view-packets 0 views.txt --view-packets-entries entries.txt /init INIT /prefs empty.prefs /cachedir CACHE /log game.log /nosound /notelemetry /nobugreport /nosteam --digests checks.txt --state-digests states.txt
```

The comparison used sim-71 with only the [four generated files](../reproduction/sim-72-changes.tsv)
mounted ahead of its content. The traces confirmed every expected
model and action read. Filter the informational log lines with the CLOCK, T190, M190,
V190, W190, A190 and F190 tags. Keep their prefix and order.
All 2,866 observer records matched in order,
including 676 world positions and forward vectors. Each group of
three runs matched 183 live states, 183 views, 47,668 ordered entries,
six checks and each 5,334-row registration stream. Common shutdown
rows agreed. Three packet counts differed. These recordings stop
at command exhaustion. They cannot establish final outcomes.

Independent live roll, quaternion sign and intermediate controller
reads inside the engine remain open. Test the same points at fire,
target changes, collisions, controller handoffs and cancellation.
Do not assume that the script stage is the consumer stage.

## Unit and dependency coverage

The reference review checked 458 loaded models and 179 clips.
The baseline supplied 495 generated files and 142 retained FAF
inputs on these paths. The [unit index](data/unit-index.tsv) has
420 direct queries, nine candidates and 246 IDs without T06
coverage. Use the candidate field only to plan a load check.

- The [selector comparison](data/selector-exceptions.tsv) covers
  exceptions among 1,817 declared pairs. Sim-67 lacked 48 names
  present in the reference. Sim-72 places 33 at the expected
  slots. Fifteen remain missing. Preserve all 28 reference
  absences, including eight outside the initial sim-36 gap list.
  Of these 28, 21 were checked in generated sim-72 models.
- The [control paths](data/control-paths.tsv) cover 2,095 model and
  slot pairs. Use the [880 affected frames](data/local-controls.tsv)
  for orientation and translation. Check the case and the full
  chain before using a row. These measurements do not cover all
  controls. Confirm the active variant and consumer.
- The [action index](data/declared-actions.tsv) has 237 field
  associations. The baseline pairs 143, leaving 92 actions and
  two models unconfirmed. In [the path comparison](data/action-paths.tsv),
  T means varying translation, R varying rotation, C a held
  contribution and a dash no contribution. The endpoints column
  lists slots whose first and last contributions differ.
- The static scan of 606 unit definitions located 467 distinct
  quoted actions. FAF provides 130. Of the remaining 337,
  [47 headers](data/extra-clip-headers.tsv) lacked catalog
  coverage at sim-67. [Crown](../reproduction/sim-70.md#firing-trials)
  confirmed a load for the UEB2401 opening. [T217](../reference/fixtures/T217/method.md)
  adds four strategic launch reads. [T218](../reference/fixtures/T218/method.md)
  adds three construction reads. The XSL0401 activation was absent
  during that build and walk. [T221](../reference/fixtures/T221/method.md)
  confirms five upgrade reads. The terminal URB4207 opening
  did not load. [T224](../reference/fixtures/T224/method.md)
  confirms the UAB2108 and XSB2108 openings. This gives 15
  confirmed reads. [T232](../reference/fixtures/T232/method.md)
  and [T233](../reference/fixtures/T233/method.md) add the
  URA0401 landing and UAB4201 opening. Of the 47, 17 have
  positive reads, two were negative and 28 still need a trial.
  Trace names constructed at runtime separately.

[T220](../reference/fixtures/T220/method.md) covers nine group
models, 21 child types and 146 ordered registrations. It verifies
584 final poses on independent fields. [T222](../reference/fixtures/T222/method.md)
adds 509 registrations and 1,527 final poses. Together the trials
cover 40 groups, 655 ordered children and 61 child types.

## Weapon coverage

The [T223 audit](../reference/fixtures/T223/method.md) joins
all 876 ordered muzzle declarations to direct evidence where
available. The 171 named differences and two numeric differences
on sim-80 form [121 groups](weapons/groups.tsv). T16 exercised
41 differing weapon creation signatures. Neither long recording
used a differing named launch path. Track measured failures by
recording, separately from this structural survey.

[Sim-81](../reproduction/sim-81.md) resolves 19 named paths,
including seven from T16. Recompute the groups on the installed
edition. The 152 remaining named differences span 82 models.
T16 used 34 of those paths. Both numeric differences remain.

[Sim-82](../reproduction/sim-82.md) resolves another 36 named
paths. The 94 T16 and 35 T03/T07 signatures all use matching
paths. There are 116 remaining named differences across 66
models, plus the same two numeric differences. The installed
audit groups these into 91 rows. Fourteen further recordings
exposed 12 failures. The earliest is XSB2301 at beat 5.

[Sim-83](../reproduction/sim-83.md) restores 15 recordings,
including XSB2301 and the UAA0310 edge placement. The 84
remaining named differences span 52 models. URL0306 has the
only unresolved binding and issued no projectile requests in
the pointer trial. Both numeric differences remain.

[Sim-84](../reproduction/sim-84.md) restores 26 more
recordings. [Sim-85](../reproduction/sim-85.md) restores 24
and keeps six controls exact. Of 701 confirmed present named
paths, 699 match. The remaining two are URL0306 Turret and
XES0205's root. The first had eight callbacks. The second
tracked a target for 58 samples. Neither created a projectile
through the listed selector. XAB1401 accounts for the only
remaining numeric difference in ten checks. Its death event
requested an entity-relative offset.

The [aircraft and engineer checks](../reproduction/sim-86.md)
cover 263 signed position and direction pairs. The root of
the sinking object, the selected effect point and a paused
passenger action each have an observed simulation effect.
The [AI comparison](../reference/fixtures/T246/method.md)
separates the two readers' agreement from the historical
writer's checks. All fields in that set are independent maps.

The [current firing audit](weapons.mjs) joins 1,648 launches
on 171 distinct paths, 170 beam impacts on three paths and
129 projectile query signatures. They all resolve to matching
paths. Sets overlap. Of the confirmed named paths, 472 still
lack a projectile query, launch or beam observation in this
audit. Six shared missing names and six declarations without
a confirmed model remain separate. One matching path does
not establish all aim, target, range or motion states.

## Map coverage

The review verified the identities of 216 primary files on 54
maps. Standalone reconstruction remains open. Of 277
[army settings](data/no-rush.tsv), 151 have nonzero offsets on
33 maps. Test build and order boundaries for each army.
[Playable crops](data/playable-areas.tsv) affect SCMP_013 and
SCMP_015. Test both sides of the script change on each map.
Neither the hashes nor the bounds describe a complete field.

## All simulation attachments

Use the [V2.2 inventory](attachments/README.md) and the
[measurement notes](../reference/fixtures/T251/method.md).
The static screen covers 675 IDs, with 655 resolved, 13
conditional and seven open. These map to 565 models at 574
model and scale combinations. Their 7,139 distinct numeric
slots give 7,212 comparisons after scale variants. A model
read does not identify which alias or point was used. Among
565 models, 441 have query evidence and 231 have a T246 model
read. The union is 443. The other 122 are unobserved in both.

| Check | Sim-86 | Sim-87 |
| --- | ---: | ---: |
| Exact scaled positions and signed rotations | 5,152 | 5,242 |
| Exact direct parents | 6,546 | 6,572 |
| Exact paths including ancestors | 5,152 | 5,242 |
| First mismatch in a local frame | 1,796 | 1,706 |
| First mismatch in a parent | 226 | 226 |
| Unavailable path | 38 | 38 |
| Distinct first mismatches including unavailable paths | 915 | 882 |
| Exact declaration paths of 5,274 requests | 3,501 | 3,581 |
| Exact paths of 5,034 grouped queries | 3,803 | 3,856 |
| Present actions of 273 observed paths | 265 | 273 |
| Exact bound channels | 4,593 | 4,672 |
| Unbound on both sides | 2,940 | 2,940 |
| Omitted channels | 4,091 | 4,030 |
| Different channels | 1,367 | 1,349 |
| Additional channels | 21 | 21 |

Of the 5,274 requests, sim-87 still has 237 binding differences,
1,208 local differences, 130 parent differences, seven unavailable
models and five unresolved requests. All 99 intentional misses and
seven special requests remain separate. For the grouped queries
there are 665 local differences, 32 parent differences, 220 correct
misses, 184 special requests, 73 correct counts and four undisclosed
inputs. These categories do not establish a gameplay divergence.

The 13,012 channel checks cover 545 ID and action pairs on 276
IDs. T265 resolves the mixed-provider cases by checking the
unchanged packages against the new action hashes. Across 64
updated pins, nine match, seven have no binding and 48 omit
reference channels. Of 477 action paths, 133 are retained,
325 generated with matching timing and 19 unobserved paths
are unavailable. Clock agreement alone cannot confirm channel
activation, priority, masking, interpolation or a gameplay result.

The seven [A29 actions](../reference/fixtures/T260/coverage.tsv)
reproduce all 34,521 active pairs of position and forward vector
on the reference bodies. Sim-86 matched 21,806 positions but no
complete pair there. In [A22](../reference/fixtures/T266/method.md)
the head now agrees at release. The additional arm observations
identify a separate difference even though the game reaches
the same end. Use [the edition report](../reproduction/sim-87.md)
for ordinary recording results.

## Boarding and sinking

[Sim-88](../reproduction/sim-88.md) combines
[the active measurements](../reference/fixtures/T262/method.md)
with the preceding audit. The 33 left arm differences on the
additional A22 observations now match. The 154 combined readings
include the last translated pose before removal. All 100 sampled
platform poses match and the 12 linked rider transitions in
A29 reproduce the next complete body pose.

| Check | Sim-87 | Sim-88 |
| --- | ---: | ---: |
| Exact scaled frames of 7,212 | 5,242 | 5,347 |
| Exact direct parents | 6,572 | 6,585 |
| Exact paths including ancestors | 5,242 | 5,347 |
| First mismatch in a local frame | 1,706 | 1,602 |
| First mismatch in a parent | 226 | 225 |
| Unavailable paths | 38 | 38 |
| Distinct first mismatches | 882 | 866 |
| Exact paths of 5,274 declarations | 3,581 | 3,656 |
| Exact paths of 5,034 grouped queries | 3,856 | 3,905 |
| Exact bound channels of 13,012 | 4,672 | 4,800 |
| Unbound on both sides | 2,940 | 2,940 |
| Omitted channels | 4,030 | 3,940 |
| Different channels | 1,349 | 1,311 |
| Additional channels | 21 | 21 |

The [T283 pins](attachments/mixed-88.tsv) settle 41 previously
unobserved mixed checks on the changed files. All 273 measured
actions remain present. All previous exact request paths remain
exact. The remaining differences require separate checks against
actual reads, including activation and phase. The table measures
the available paths independently of the ordinary replay score.

### Numeric death effects and target ordinals

[Sim-89](../reproduction/sim-89.md) applies the [waterline and
target observations](../reference/fixtures/T278/method.md).
It compares all 675 declarations, including the 176 IDs
with an identified waterline route. A route can be eligible
without a live death. Of the 174 resolved model and scale
pairs in this subset, 122 had a T246 read.

| Check | Sim-88 | Sim-89 |
| --- | ---: | ---: |
| Exact scaled frames of 7,212 | 5,347 | 5,776 |
| Exact direct parents | 6,585 | 6,709 |
| Exact paths including ancestors | 5,347 | 5,776 |
| First mismatch in a local frame | 1,602 | 1,227 |
| First mismatch in a parent | 225 | 171 |
| Unavailable paths | 38 | 38 |
| Distinct first mismatches | 866 | 596 |
| Exact paths of 5,274 declarations | 3,656 | 3,989 |
| Exact paths of 5,034 grouped queries | 3,905 | 4,068 |
| Exact bound channels of 13,012 | 4,800 | 4,910 |
| Unbound on both sides | 2,940 | 2,940 |
| Omitted channels | 3,940 | 3,840 |
| Different channels | 1,311 | 1,301 |
| Additional channels | 21 | 21 |

The [T285 pins](attachments/mixed-89.tsv) resolve the six
previously unknown comparisons on changed paths. No previous
exact request regressed. The [T287 target set](../reference/fixtures/T287/coverage.tsv)
now has 282 exact ordinals of 291, including UEB4202.
Four names are absent on both sides. The [five remaining
differences](../reference/fixtures/T287/priority.tsv) affect
three units. None has been linked to a failing shot.
The count covers rest frames. The wheel and upgrade paths
still need observations during an actual target read.

## Provenance

The review used the [pinned engine and inputs](../reference/runtime-inputs.tsv),
the FAF 3840 reference setup and the project-generated fields.
The specification reviewers supplied screened control measurements,
an independent observer and a numeric comparison procedure.
The implementation uses the measured functional paths, the
project's articulation solvers and independent meshes. No original
game code, raw assets, recordings or private engine logs are
included here. Keep the [rights review](../reference/rights.md)
and [acceptance criteria](../GOAL.md) separate from sample counts.
