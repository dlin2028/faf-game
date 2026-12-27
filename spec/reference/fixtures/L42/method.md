# L42. Which numbers crossed the local game controller?

The published [L40 differences](../L40/differences.tsv) permit two
different explanations for all 18 values. An extra zero after the
decimal point in a formatted string fits every row. Moving just
the fractional part one decimal place to the right and rounding
differently also fits every row. Compare the original decimal text
and ordinary parsed numbers separately. No new games, controller,
network, session, resource change or score correction.

## Fixed inputs

Use only retained, closed project-authored trials. Check published
recording identities before reading. Verify the game version,
producer, seed, two armies, command authority, result beats, end,
recorded reports, reader, Sync, lane, state and check identities
against the corresponding observations. Use the unfocused reader
with a 50-beat period under the same release mapping. Keep each
writer and receiver distinct. Use the original study's evidence
for the launches. A missing recording, control or direct send
leaves the associated comparison unavailable. Never replace it
with a playback echo or an inferred string.

| Evidence | Articles | Expected unequal numbers per comparison | Leaves |
| --- | --- | ---: | ---: |
| [L40](../L40/findings.md) | W32 and W34 | 18 | 153 |
| [L41](../L41/findings.md) | W32 and W34 repeat | 18 | 153 |
| [L35](../L35/readers.tsv) | early and local | 10 | 150 |
| [L34](../L34/reads.tsv) | a003 and a004, both writers | 7 | 150 |
| [L36](../L36/findings.md) | a011 and a012, both writers | 7 | 150 |
| [L37](../L37/findings.md) | a016 and a017, both writers | 7 | 150 |

Start with L40 and L41, using the two own-build headless readers
per study. Do not count the identical recording four times as
independent evidence. Evaluate L35, L34, L36 and L37 in that
order as holdouts for the two formatting hypotheses. The counts
are already known. The exact raw tokens in these holdouts have
not been used to select either prediction. Identify repeated
statistics, equal files and duplicated paths separately. Never infer
a statistical sample size from the number of repeated views.

## Recover the text and the measurement

1. Identify the desktop's direct `JsonStats` send, before
   parsing its data as JSON. Require exactly one. Keep the inner
   bytes. For a controller pair also decode the matching inbound
   message from the retained socket record if present. Require
   source, receiving socket, type, count, sequence, two results
   and end to agree. Compare whole decoded strings, then numeric
   tokens by path. Distinguish a controller event log from a byte
   capture. A decoded event can establish the received argument,
   never unobserved transport bytes. A missing socket observation
   on a local game is expected.
2. Use the [T51 frame checks](../T51/README.md). Require
   `StatsToSend` exactly once at the first positive `GameEnded`
   and retain its entire typed tree. The [Sync writer](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/sim/SimTick.cpp#L853-L878)
   serializes Lua values. Keep the exact binary32 bit pattern for
   each number. Reject malformed tables, torn frames, inconsistent
   lane sizes or a mistaken event outside the top level.
3. Tokenize the JSON independently of conversion to binary64.
   Reject duplicate keys even after unescaping, ambiguous indexes,
   nonfinite numbers, trailing input, malformed strings and
   unexpected structure. Keep array indexing explicit. Map a Lua
   sequence indexed 1 through n to the corresponding JSON array.
   Check object keys and one-based army identity separately. Bind
   the full path as ordered components. Require a one-to-one
   correspondence, equal types and no unpaired leaves. Compare
   strings, booleans and numbers without tolerance. Never discard
   a discrepancy because the printed value rounds to the same
   binary32. Separate integers, fractions and other types.
4. For every positive nonintegral Sync value with ordinary decimal
   predictions, compare each rule below with the direct raw lexeme
   and, separately, its numeric value. Keep a counterexample even
   if a different digit sequence would parse to the same float.
   Score integer invariance and all nonnumeric values separately.
   Record negative fractions, exponents and other excluded cases
   without silently extending a rule.

## Two prospective decimal predictions

Use exact rationals and round to nearest, ties to even at the last
specified significant digit. Write ordinary decimal with no
insignificant terminal fractional zeros. For a general format
classify exponents below −4 or at least the precision after
rounding as exponential notation. Keep those apart. The
[ordinary Lua conversion](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/lua/LuaObjectVm.inl#L560-L576)
uses 14 significant digits. This does not establish which operation
formed the direct message.

* **Text.** Format the exact value to 14 significant digits.
  Insert one zero immediately after the decimal point. Also
  record the unmodified 14-digit string as a control.
* **Fraction.** Split the exact value into whole and fractional
  parts. Add the whole part to one tenth of the fraction, then
  format to 15 significant digits. No intermediate binary rounding.

For example, both predict 7.05 for 7.5. Test the nearest binary32
to 0.1 separately as a synthetic case. Classify a measurement as
distinguishing only when the two predictions differ. Report the
count of such paths and distinct input bit patterns. A single
contrary raw observation rejects a universal text rule. If both
remain consistent, keep both. If a live log and socket already
agree, the transport alone cannot account for their shared
difference from replay. An offline comparison cannot locate the
producer's arithmetic or prove a simulation mismatch.

Recount independently. Reject a swapped army or path, changed
low digit retaining binary32, missing zero, second zero,
exponent, unknown type, duplicate key, duplicate or absent
message, changed result order, wrong end, extra leaf, altered
frame or changed recording. A valid exponential token must remain
visible outside ordinary-decimal scoring. Publish only aggregate
counts, screened synthetic examples, identities and counterexample
classes. Keep raw statistics, commands, usernames, path values,
profiles and controller records private.
