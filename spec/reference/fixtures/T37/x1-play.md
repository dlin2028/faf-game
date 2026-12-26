# Opposite-seat replay after the arm exchange

After the [independent field trials](x1/findings.md), repeat the six [T36 opposing-seat tests](../T36/other.md) using [the frozen X1](x1.tsv). The [twelve comparisons](x1-play.tsv) use two substitutions per trial. First substitute only the generated XSL0001 model. Then include its generated walk as well. Both conditions use their own ordinary playback in addition to the observed view. The complete registry, required data reads and recording identity were verified each time.

All twelve reproduce all 551 live states, 12 scheduled checks, army view rows and ordered entries in that interval. The isolated tests restore adaptive, random and techcheat and preserve adaptivecheat, randomcheat and rush. They agree through shutdown on the measured state and check files. The native observer also wrote a final view row on some runs. The raw totals differ by one in three pairs. Preserve both totals and compare view records only on the predeclared live interval. A match on these trials establishes no equivalence outside that interval.

Run `node --test x1-play.test.mjs`. The integrated sim-14 manifest is `fc2aa9e62ec5accf8ebca35612b58c46fc4324ca946d1e83132599553aee5831`. Its only changed content file relative to sim-13 is the XSL0001 level-zero model. See [T25](../T25/findings.md) for complete-provider results.
