# T120. Can the longer Outer Beacon game finish?

In [T117](../T117/method.md), the AX server reached its prespecified
112,000-beat limit after six defeats. Armies 3 and 4 had no result.
It reproduced its [short prefix](../T115/findings.md) but outlasted
both full controls. The recorded cutoff, missing outcomes and strict
verdict stay with that attempt. An unset result does not imply a draw.

## One longer interval

Select AX, then any of A, X, SX and SA that also reaches 112,000
under [T119](../T119/method.md). Select by the actual closed server
result and complete evidence through the stop. No extension for
natural ends, broken profiles, crashes or an interrupted run. Preserve
every attempt, including a failed stop observer. A missing report
does not invalidate an independently complete server state trace.

1. Require the exact [model choice](../T115/inputs.tsv), production
   origin for every installed file, pinned ordinary server and reader
   with the same sidecar, seed 4165, eight AI players, speed 10 and
   default lead. Use fresh isolated profiles, working directories,
   credentials-free local mounts and no network. Recheck installation,
   driver and tool identities before and after each trial.
2. Start at zero again. Use the same match bytes, no replay or saved
   game as a server input, and a single new native stop limit of
   **224,000**. Keep the same 21,600-second host timeout per process.
   Use the [T117 procedure](../T117/method.md) for the independent
   reader on each newly closed recording. Use no substitutions.
3. Require the entire stopped server state and digest files as exact
   prefixes of the new files, including beat 112,000. Verify byte
   counts and line closure, 112,001 states and 2,241 checks per
   prefix. Check the setup, common orders and recorded reports
   separately, preserving the actual receipt times. In particular
   compare delivery at the former cutoff against the prior recording.
   Never supply a missing report or change a stored digest.
4. Check the independent reader's complete live trace, later states,
   check stream, warnings, controller order, game result sequence
   and actual end. A stop can lack a final result and remain useful
   for the prefix comparison. It cannot pass the full outcome test.
   Retain each strict verdict. For incomplete games report surviving
   armies by absence of a final result, with no imputed team winner,
   statistics or end time. Check stopped readers against the
   [forced-stop rules](../T33/outer-beacon.md).
5. Compare pairs that reach the same earlier cap over their entire
   shared live interval. Report every first disagreement and unmatched
   tail. Stop after this extension. An identical observation to a
   fixed beat cannot prove that the game will never end or that
   another edition eventually has the same result.
