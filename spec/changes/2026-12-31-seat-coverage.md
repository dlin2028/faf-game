# T541 · Occupied seats, AI selections and settings on Syrtis Six

Run [the six-start procedure](2026-12-31-six-player-match.md)
on the same two providers. Keep its reference field isolated.
Only the listed changes are permitted. Each seat lists numeric
faction, numeric team and the requested AI. Place Test1 to TestN
consecutively, leaving any remaining starts closed. Use the
unchanged 28,000 beat safety limit. Repeat these exact inputs.

* **sixseed** changes only the T539 simulation seed to 4166.
  The earlier recording lacks a report at 11,250. Preserve that
  result and determine whether this writer and reader combination
  can finish with complete report coverage on another seed.
* **five** uses seed 4165 and FullShare. Set starts 1–5 to
  (1, 2, turtlecheat), (3, 3, tech), (2, 2, adaptive),
  (4, 3, random) and (3, 2, rush). Preserve the extra armies.
  Check the last occupied seat, army results and deaths leading
  to shared ownership separately from the usual four-seat cases.
* **open** uses seed 4165 with PrebuiltUnits On, UnitCap 250
  and FogOfWar none. Set starts 1 and 2 to (4, 2, randomcheat)
  and (1, 3, turtle). These three options are strings. Compare
  beat zero, initial units if observed, map loads and all checks.

| Group | Input length | SHA-256 |
| --- | ---: | --- |
| sixseed | 2788 | `5f10c77703fd40166ddc146de0e9c96ff178d739e21462ec6fc16da54f7c0087` |
| five | 2489 | `0e447705204080a6e7a209061c4edd7259fe7cf0eb48b93c590fd160ff4fe0ce` |
| open | 1636 | `a845ca5e9ca0120b312172f806fea3b1187ce75136adeb4fab8d2bce7bf54dff` |

Measure the recorded and resolved AI separately. A random option
is evidence for its selection. It does not cover every potential
implementation. Preserve all original attempts. A failed script,
missing command, timing difference, stop or incomplete report
must remain visible. Compare writer products, both self reads
and both reciprocal reads. Supply only screened observations.
