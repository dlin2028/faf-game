# T539 · Six occupied starts on Syrtis Six

Follow the [six-seat procedure](../../../changes/2026-12-31-six-player-match.md)
and the [field reproduction](../T538/README.md). Each side generated
the field independently. The reference used a private mount. No
player had to sign in. The Library loaded its installed copy.
See the [mounts](mounts.tsv) and [process identities](identities.tsv).

Both [writers](six.json) ended at 11,255. Armies 2, 6 and 4 lost at
8813, 10,473 and 11,173. Armies 1, 3 and 5 won at 11,225. Build
totals in start order were 700, 175, 535, 242, 479 and 333.
All [11,256 live states and 226 checks](six-live.tsv) matched.
Neither recording stored the report at 11,250. Each stored 225
correct payloads, with [186 placement differences](six-reports.tsv)
starting at 150. Both self-reads and both opposite reads matched
all 11,258 states, 226 checks, ordered results, Sync bytes, lane
sizes and registration order including shutdown.

[All six placements](placement.tsv) use two rock types. Each reader
[loaded both models](blockers.tsv) from the shared FAF provider.
The [file operations](prop-operations.tsv) establish the reads.
They do not establish contact by a particular unit.

The [first 50 warnings](warnings.tsv) matched by category across
all six processes. The 31 script faults included 27 discarded objects,
three AI location lookups and one platoon fault. The writers alone
reported four further adjacency callback warnings after victory.
No engine, AI or reporter code was changed to suppress a fault.
Keep this result separate from the second seed in [T541](../T541/README.md).

```powershell
node tools/neroxis-rosters.mjs 'out/Neroxis Library' 'out/six-1' six
node --test tests/neroxis-rosters.test.mjs
```

The strict writer and reader check fails on the missing source
report. Review the retained run with the same command and
`--review`. Cross-reading needs the two private recordings.
