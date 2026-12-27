# L38. Draining the store did not reproduce the host alert

Both solo shield trials reached zero for 178 consecutive samples.
Neither trial nor its idle control reproduced the [L30 host](../L30/textures.tsv)
diagnostic. Across all 12 accepted logs, the search at every severity
found zero energy-alert mentions, exact DEBUG lookups, INFO load failures,
pairs or unpaired events. There is no event to bracket or date relative
to depletion. This leaves the host cause and provider open. A missing
alert never qualifies replacement artwork or guessed dimensions.

## Which runs count

The [method](method.md) used a solo human on Relay Alert. Two attempts
stay outside the comparisons.

* **d001** reported victory at 53 under the default rule. It sampled
  tick 0 and 2 through 84. A requested stop required a forced kill
  (exit −1). The trace ended mid-row. An unexpected generated
  `scfa_diag.log` failed the inventory check after the stop. There
  was no after receipt. The short recording had 87 advances and four
  opcode 22 records checked only for framing. It supplied no playback.
* **d002** changed only victory in the launch module to `sandbox`.
  Waiting before the first forked check skipped tick 1. Despite the
  completion marker at 650, exit at 700 and a recording byte-identical
  to d003, its 650 samples fail the coverage requirement.

The corrected sampler checked the tick before waiting. **d003–d004**
ran idle then shield on D08. **d005–d006** repeated the pair on the
ordinary desktop. Only the shield creation flag changed between the
corrected scripts. **d007–d010** replayed d003 through d006 respectively
on the ordinary desktop. Each had a separate preparation helper.

Each [accepted log](logs.tsv) has one ordered sample per tick 0 through
650 and one completion marker. All processes in these runs exited 0.
Live desktops quit at 700 and playback desktops at 675. Each captured
helper ended with path statistics at queue tick 708. Its receipt records
verification and cleanup. A dash in the exit tick column means there
was no desktop exit marker.

## Reproduce the accepted inputs

Use the [private setup](method.md#private-desktop-setup) with sandbox
victory. Mount [alert.lua](alert.lua) at `/field/alert.lua`. Put the
[descriptor](relay_alert_scenario.lua) and
[idle script](relay_alert_script.lua) beside the renamed Relay terrain
and save. For the shield case, set `createShield` to `true` on line 1
in a fresh copy. Leave the launch module unchanged. Each playback
needs the field and script from its own live condition.

## Measured draw

The commander was present with no extra units. Creation and destruction
markers preceded samples 100 and 500. The completed land shield appeared
at (72.5, 16, 128.5) only from 100 through 499. It reported 200 energy
per second. The brain reported income 2 and both request and usage 20
from 101 through 500, one tick later at each boundary.

| Tick | Idle store | Shield store | Shield case observation |
| --- | ---: | ---: | --- |
| 99 | 4,000 | 4,000 | Equal prefixes through here |
| 100 | 4,000 | 4,000 | Shield present |
| 101 | 4,000 | 3,982 | First drop |
| 322 | 4,000 | 4 | Last positive before depletion |
| 323–499 | 4,000 | 0 | No cycling |
| 500 | 4,000 | 0 | Shield gone, usage still 20 |
| 501 | 4,000 | 2 | Usage zero, first rise |
| 650 | 4,000 | 300 | Final sample |

Exclude startup zeros at 0 and 1. From 99 onward the idle minimum
was 4,000. The shield store fell by 18 per tick until it hit the
floor at 323. The cases differ in 400 actor rows and 550 economy
rows. Mass and mass usage agree throughout. Within each condition
all actor and economy fields agree across executables, playback and
preparation. Lua focus was 1 live and −1 for both playback roles.

## File access and unrelated diagnostics

The logs show nine packages, authored content, the diagnostic field
and the engine hook. For d003 and d004 the before and after inventories
agree on all 188 inputs, including the observer, its 181 dependencies
and six trial files. Each accounted separately for `scfa_diag.log`
as generated output. The [pins and counts](observation.json) give
shared controls in stat, open, read, map order.

D08 recorded 12,278 data operations out of 30,349 rows idle and
12,318 out of 30,426 with the shield. Only opens, reads and mappings
count as data. Both traces mapped init, launch, descriptor, save and
script, opened terrain and mapped the authored UEF resources panel
and mass alert once each. The energy alert had zero stats, opens,
reads or mappings under any skin. Neither trace records failed probes.
Buffered order cannot time a call. These controls establish no
energy-alert provider.

Each log had four preference read or missing-file warnings, one
sound-language warning and one numeric warning. The desktops
also reported a preference type fault with a traceback. Only live
desktops reported a menu script fault with a second traceback.
Helpers instead reported a localization fault without a traceback.

* Each live desktop had 20 unrelated menu lookups and 55 failed
  loads. Fifteen paths failed once and five failed eight times.
  Playback desktops had none. Only shield desktops tried fallbacks
  for two unit, two environment and three effect resources. Live
  shield desktops had three additional texture fallbacks.
* Each helper reported 2,456 icon failures with adjacent matching
  follow-ups. The four states occurred 614 times each over 114
  families. Of 456 paths, 372 repeated, up to 87 times. The ordered
  failure digest matches both [L32 roles](../L32/findings.md).
  No helper access trace establishes a provider here.

## Recording checks and limits

The accepted v1.9 recordings share a 1,682-byte 3840 header, seed
173, the sandbox setup, five fixes, no mods or cheats, two configured
slots and one human source with timeout −1 and authority 0. Each
7,006-byte stream contains a source selection, resume, one `CustomName`
on entity 0, 707 single advances and 15 [reports](reports.tsv).
Source 0 reports occur at equal prior advance totals and referenced
beats from 0 through 700 by 50. Corresponding live files match across
executables. Only beats 0 and 50 share digests across conditions.

No mismatch text appeared. Report positions cannot show which checks
the engine compared, including startup and the report beyond desktop
playback exit. Advance at EOF supplies no victory verdict. These local
observations establish neither network isolation nor service compatibility.

An independent private recount rejected 17 altered inputs and detected
a synthetic pair plus a lone lookup. Run `node --test evidence.test.mjs`
here to check the public totals, offsets and sample digests. The test
rebuilds the measured sample fields in order, joined by vertical bars
with UTF-8 and one LF per row. Raw logs, traces and recordings remain
[private](../../rights.md).
