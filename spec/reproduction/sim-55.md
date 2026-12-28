# Sim-55 · Transport controls

Ten of twelve passenger recordings now agree throughout the
ride, up from one. The changes recovered 3,795 ordered entries
and lost none. UEL0106 and XSL0202 still differ during motion.
Use this edition for private tests.

## Install

```powershell
.\build.ps1 -Edition sim-55 -LocalLauncher -Output 'out\Boarding Play'
.\build.ps1 -Edition sim-55 -LocalLauncher -Output 'out\Boarding Play' -Verify
node spec/inventory/check-generated.mjs --edition sim-55 'out/Boarding Play/content' --exclude-root field --exclude-root maps
```

Pick a new directory. Launch `Maps.cmd` after verification.
Keep older installations with their recordings. The default
remains sim-32. Apply the
[19 changes](sim-55-changes.tsv) after [sim-54](sim-54.md).
The eight model replacements correct passenger sockets.
The three fold replacements bind the missing roots. The
eight new folds supply actions observed at load time.

Two [independent builds](editions.md) reproduced all 6,308 files
(2,669,000,729 bytes). Add the [191 runtime inputs](../reference/runtime-inputs.tsv)
for the independent check. The sim-54 checker rejected the
replacement UAL0106 fold. The generated files agreed with the
ordinary installation. Both supported shells passed the native
and local launcher checks.

| Profile | Manifest SHA-256 |
| --- | --- |
| Historical | `47454fc78c1907f6977989a56a63ff78cece0049d2f6b4e51330e21f35b0e272` |
| Local | `0d08b3b456da8ce39e4f6fdbf1807df2a0deca8ef9358d4ce0e48b11573c6072` |
| Native | `56fb66eb7ab97af3d92228d4b8e26d249291d5fab2bde7fbc43a9c9968ea7e38` |
| Independent | `cac36f7d4f77013abc701a02e82460d5d65477a63d12d03a708688549a18ed6c` |

## Pickup and release

Use the [boarding orders](../changes/2026-12-28-passengers.md)
and [recording identities](sim-55-recordings.tsv). Compare
[ordered entries](sim-50.md#attack-recordings), state, views and
scheduled checks through beat 420. Repeated reference captures
agreed through that cap. Ignore later engine advances. Each case
has 421 states, 421 views and nine checks. Eleven have 3,577
entries each. UAL0303 has 4,138.

The transport completed one pickup and one release per
passenger. All twelve traveled on the carrier and arrived alive
on Land. The separate observer saw the expected socket and
carrier hook on every trip. Adding the observer preserved all four
comparison streams.

### What changed the outcome

The transport selects an exact socket or falls back to a land
offset. During the fold it also updates the passenger's parents.
A root held still throughout a fold can replace a moving parent.
A missing root leaves the walk in control.

Supply the indicated inputs over sim-54 and use the same
recordings in every row. Retest the final combination in the
installed edition without overrides.

| Inputs | Exact rides | Differing states | Differing views | Missed checks |
| --- | ---: | ---: | ---: | ---: |
| Sim-54 | 1 | 4,048 | 4,048 | 84 |
| Eight models only | 1 | 3,946 | 3,946 | 82 |
| Eleven folds only | 3 | 3,412 | 3,412 | 71 |
| Models and folds | 10 | 746 | 746 | 15 |

Seven passengers needed both the corrected socket and a fold.
With both changes their 2,666 differing states all agreed.
XSL0104 recovered 102 states with the socket alone. URL0106
still matches using the original Land fallback behavior.

Two passengers had the right socket and an existing fold.
Holding the root at rest restored 275 states on XSL0101. On
UAL0106 the same experiment left 361 differing states. The
whole-action mean correction of −2.468905080377226e−8 on
quaternion X restored all 361. The span was exactly zero.

Of 43,485 ordered entries, 42,739 agree. UEL0106 still differs
on 365 states from beat 56 and XSL0202 on 381 from beat 40.
The new UEL0106 lift and XSL0202 body and torso motion use
[aggregate constraints](../changes/2026-12-28-passengers.md#playback).
No reference keys or sequences of poses enter the designs.

### Ground clearance

On the first design UAL0303, XAL0305 and URL0303 drove their
feet below ground by up to .121 world units. Their knees start
behind the hips. Using the direction from hip to knee in the
owner's rest frame corrected the bend. The [regression checks](../../tests/passengers.test.mjs)
cover 1,093 poses across eleven folds, counting keys and the midpoints
between them.
Every skin clears ground. Both knees and both shoes lift on each
of the ten articulated walkers. XSL0104 retracts two side guards.
No socket carries skin weights. The correction retained all ten
matching recordings.

## Ordinary replay test

Both [T114](../reference/fixtures/T114/method.md) passes read the
eight revised models across the four fields. None loaded a revised
or new fold. Use playback order 1, 1, 2, 4, 3, 3, 4, 2.
Both passes retained 59,875 of 60,092 entries. The first
three runs still differ on 80, 42 and 95 entries from beats
14, 13 and 12. Each misses check 50. Only final4 agrees
through the cap.

Both [earlier passenger tests](sim-54.md#single-passenger-recordings)
retained all 7,154 entries. The eleven aiming and hold-fire
checks still agree. The [combat groups](sim-54.md#ordinary-replay-test)
retain all 53 exact recordings out of 79. No group changed its
counts of differing states or checks.

## Longer runs

The [T04 sweep](../reference/fixtures/T04/runs.tsv) matched
228 of 229 recordings. Only `matrix-ai-techcheat` differed,
on 152 states from beat 399 and four checks from beat 400.
None of the 229 recordings read any of the 19 changed files.

Both longer recordings first differ at 62, miss check 100 and
stop early at the same point as sim-54. Each used the revised
URL0107 model. Neither read a new or revised fold.

| Recording | Delivered states | Different | Missing | Different checks | Missing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [T03](../reference/fixtures/T03/samples.tsv), private SCMP_012 | 8,558 | 8,496 | 2,258 | 170 | 45 |
| [T07](../reference/fixtures/T07/samples.tsv), Relay Plain | 5,414 | 5,352 | 1,014 | 107 | 20 |

The [eight-seat match](sim-51.md#full-game-on-sim-50) used
sim-50. Cross-play with an ordinary service peer and interchangeable
replays remain unverified.
