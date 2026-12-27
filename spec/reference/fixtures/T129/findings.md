# T129. Both missing-return predictions failed on Ferryman Steps

Every observed build choice returned a nonempty blueprint. Every observed
placement returned a table. All 374 placements in the 13 fixed playbacks
matched the most recent earlier choice of the same type on that army
and requested the same blueprint. The [original predictions](method.md)
each matched only the three playbacks that predicted zero missing returns.
Both missed all ten positive cases. Each fresh role gave two matches and
four misses. The exact repeat of EE02-00 contributes no additional score.

| Scored role through tick 233 | Cases | Choices | Placements | Two numeric keys, third nil | Permission checks | False |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fixed playback | 13 | 489 | 374 | 327 | 58,968 | 1,224 |
| Fresh server | 6 | 257 | 221 | 205 | 27,216 | 360 |
| Fresh reader | 6 | 257 | 221 | 205 | 27,216 | 360 |

## What the logs distinguish

On EE02-00 the adaptive personality occupied home 2 in army 2. On R-S
it occupied that home in army 6. Both had two build warnings and one
target fault. EE02-S and R-00 put that personality at home 6 and had
neither diagnostic. The errors do not identify an army.

**Exploratory finding.** After scoring, we separated short location tables
by builder presence. Exactly the 17 forecast slots among 78 fixed army
observations had a builder present and a short `T1EnergyProduction`
return. Eight occurred at tick 127 and nine at 131. The other 310 short
tables had no builder. Each fresh role had five such builder-present returns
among 36 observations, two at 127 and three at 131, plus 200 short returns
without a builder. These six games reuse tested setups. An absent third key
alone does not establish an invalid location or a cause of the Lua fault.
The [pinned placement routine](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/ai/CAiBrainLuaGetters.cpp#L1074-L1231)
can return a selected template entry directly. It reads the first two
coordinates for X and Z. Its resource path constructs a separate result.

Every army in a given case had the same number of boolean denials,
12 per target fault. The [marker comparisons](markers.tsv) changed 216
call rows each on EE18-33, DD63-33 and U-33, and 432 on U-I16, each against
its 00 roster. Only input positions to `CanBuildStructureAt` differed.
Both results were true on every changed row.

## What qualified

The [first observer](bindings.md) failed after the two ordinary controls.
The process exited zero, ended early at beat 31 and disagreed on all 34
states. Only check zero survived. All 19 later rows stayed unrun.
On the second plan, the [two probes](probes.tsv) found every brain in all
three phases at tick zero, with 108 `cfunction` readings and no `function`
readings. The revised observer preserved the complete original playback
histories, warning order, selected AI and all 5,334 registrations.

All six fresh pairs matched their original 234 live states and five checks.
Each fixed, server and fresh reader [call sequence](calls.tsv) agreed within
its case. No observed call occurred at or after tick 233. All reported beats
and digests matched. [Delivery](reports.tsv) changed on 21 of 30 reports.
Every startup report preceded advancement. Fresh EE16-00 delivered beat 100
at exactly 100 advances, outside the native comparison window. Four fresh
[reader tails](histories.tsv) differed on two overlapping states apiece and
added 13 states in total. The cap leaves the game outcome unknown.

Runs had separate process and output directories. Readers and servers
reused immutable map copies by variant and script. This differs from a
literal fresh map tree per observation. The independent recount checked installation and tool identities from
receipts. The launch program checked the files directly. The evidence covers measured
instance lookups on this FAF 3840 setup. Retained function references can
bypass them. These results do not identify an unmeasured caller, repair
the fault or establish compatibility with another build.

## Recount

The [attempt log](attempts.tsv) lists both plans. Required state comparisons cover
the full original reader for fixed recordings and the live interval for
fresh pairs. [Army counts](armies.tsv) and [grouped events](events.tsv)
separate role, actor, tick, request and return shape. Permission rows use
the requested blueprint as type. State hashes cover the ordered hexadecimal
digest values separated by LF with no final LF. Call hashes cover compact
JSON arrays of normalized calls in entry order. Coordinates stay private.

Run `node --test evidence.test.mjs` in this directory to check the screened
tables and [72 rejection tests](refusals.tsv) ledger. Only the private
offline verifier reopens captures and executes those corruption tests.
