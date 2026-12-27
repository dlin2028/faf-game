# Check both command streams independently

The [full series](README.md) requires checking every command. Extend
the comparison to report delivery within the shared live interval.
Reuse the closed T81 and T86 recordings. Do not run a game or alter
recordings. Record the input seals and keep raw data private.

* Authenticate each native file and match from its row. Decode the
  command section twice, first with the [standard reader](../../replay.md)
  and then by independent length and payload arithmetic. Require one
  selection of source zero at the beginning, only single advances and
  checksum reports thereafter, a final advance and physical EOF.
  Compare the exact ordered non-report command bytes up through the
  earlier last beat across editions. Reject any changed input.
* Independently count every report's preceding advances. Compare
  scheduled beat, payload, order and actual location with the parser,
  using the corresponding computed check even for a report after
  game end. Preserve a missing, additional or reordered report as a
  recording defect. Recapture no missing event. There is no arrival
  time for an absent report.
* For each field count shared measured beats with reports in both,
  the number at different delivery positions, and the first such
  beat. Count changed payloads separately. Record the first
  measured beat present in only one recording, within the shared
  live interval. Record later checks separately.
* Predict zero common payload changes off A29 and the first
  A29 change at 14,400. At unchanged live end and advance count,
  changed final report locations would refute delivery determined
  solely by these two bounds. Count these cases even if the
  verdict stayed fixed. Reject independently on a timing, authority,
  receipt, digest or byte-count discrepancy. Do not generalize
  delivery variability to native simulation differences.

Separately count each [old selector spelling](../T79/requests.tsv)
in A29 server and reader warnings on both editions. Inspect the
corresponding positive model reads. Include the carrier and extra
level from the [change table](../T85/ordinary-models.tsv).
A read cannot prove an instance used that request. Only the
[separate query test](../T100/method.md) can count calls here.
