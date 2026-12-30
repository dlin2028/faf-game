# T441 · Six stock fields with alternate opponents

The [six natural games](coverage.tsv) close this field selection.
All 136,628 source states, 2,735 scheduled reports and 36 timed
army outcomes are present. Use the [scenario settings](../../../changes/2026-12-30-stock-six.md)
and the [ordered provider measurements](provider-reads.tsv).
Both readers use private stock fields and the same pinned engine.

[Installed sim-98](sim-98.tsv) matches S38, S31, S27 and S40
through the end. In total, 32 of 36 timed results match. Retain
the [ordered intervals](sim-98-windows.tsv) for both failures.

* S28 first differs on check 8,150 and state 23,958. There are
  6,824 unequal and 502 missing states, 137 unequal and ten
  missing checks. Four timed results differ. See [T458](../T458/README.md).
* S52 has 19 unequal states in three intervals, 15,039–15,053,
  21,502–21,503 and 28,088–28,089. Only check 15,050 differs.
  All eight timed results match.

Keep the [installed mounts](sim-98-provider-reads.tsv),
[per-army outcomes](sim-98-timed.tsv) and
[warnings](sim-98-warnings.tsv) separate from the live verdict.
These trials measure offline compatibility with this roster and seed on
each field. They do not provide redistributable stock maps.

## Sim-100 recheck

[Sim-100](sim-100.tsv) reproduces the same six live verdicts.
The first states, checks, unequal rows, missing rows and timed
result counts agree with sim-98 in each case. See the
[installed provider reads](sim-100-provider-reads.tsv) and
[observed intervals](sim-100-windows.tsv).
