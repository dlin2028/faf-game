# T439 · Six alternate-roster games

Follow [the alternating settings](../../../changes/2026-12-29-stock-alternating.md).
The [reference](coverage.tsv) comprises six natural recordings with
121,528 states, 2,433 checks and 30 timed results. Only 2,432
reports were stored. S35 lacks beat 14,350. Preserve that missing
report independently of computed state agreement.

[Installed sim-98](sim-98.tsv) matches five games through the
end, with 24 matching timed results. S24 on SCMP_024 first differs
at 15,022 and the first unequal check is 15,150. It has 3,194
unequal and 1,090 missing states, 64 unequal and 22 missing
checks. It ends at 18,327 instead of 19,419. No army matches
both result and timing in S24. Keep the full original file and
the candidate [event records](sim-98-timed.tsv). The focused
reproduction uses exactly the same orders and seed.

The [reference provider](provider-reads.tsv) and
[installed provider](sim-98-provider-reads.tsv) measurements
identify their actual mounted inputs. [Participants](participants.tsv)
records army, team, AI and civilian slots. This is an offline
same-engine field test.
