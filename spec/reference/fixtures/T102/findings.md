# T102 · Arsenic Ford exchanged on sim-33

Both local games ended at 4,123. The production package P and
independent rebuild I each replayed both files with zero unequal
states or checks. The [six roles](roles.tsv) passed in the
[planned order](method.md). In the name P-on-I, P wrote the file
and I read it.

| Writer | Recording bytes | Advances | Reports | At measured beat | Largest delay |
| --- | ---: | ---: | ---: | ---: | ---: |
| P | 32,853 | 4,134 | 83 | 13 | 14 |
| I | 32,804 | 4,127 | 83 | 4 | 85 |

The [two recordings](recordings.tsv) differ in length and placement
of the reports. Both headers occupy 2,002 bytes. Add four bytes for
the only source selection, seven per advance and 23 per check.
Read [report positions](reports.tsv) as the number of preceding
advances for each writer. For example, I reported 3,800 after
3,885 advances. The stored check matched the one computed at
3,800. No report was missing, duplicated, out of order, early,
late or from another source.

All [four readers](readers.tsv) reproduced the complete 4,124-state
game and agreed on both shutdown states. The live and reader
streams matched [T51 on sim-24](../T51/controls.tsv). Lane sizes,
4,126 frames and the 614,953 bytes of Sync payload agreed with
[T86 on sim-32](../T86/outcome.tsv). Team 2 won. Both writers
counted 184 and 69 builds in slot order. The last [army results](../T86/armies.tsv)
were victory 10 at 4,093 and defeat −10 at 4,041. All readers
registered the same 5,334 names and read 38 models. I's local
reader made one extra metadata lookup.

Each role logged eight warnings including the existing preferences
fault. The earlier [T86 totals](../T86/fresh-warnings.tsv) were
five per server and seven per reader on A16. The isolated servers
added a profile directory warning and two warnings about empty
preferences. The readers added the directory warning. These changed
the totals without adding a warning class.

The [public checks](exchange.test.mjs) compare the screened
receipts, timing and earlier controls. They cannot regenerate a
private recording. Both providers used the same pinned engine,
FAF 3840 packages and independent Atlas design. This result covers
one local case. Original maps, ordinary FAF peers, the desktop alert
and lobby service remain separate tests.
