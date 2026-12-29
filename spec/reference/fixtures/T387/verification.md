# T387 | Reading the fresh stock references

## Identification and scope

Use the T289 workflow with the same stock mounts and isolated empty profiles.
The four stock field companions for each of six cases are pinned in
fields.tsv. The 23 tool and archive files are pinned in providers.tsv in
T289 order. All map-file identities were checked at staging and around
both native launches. Provider contents were rehashed in this run.

Use the T289 template named in cases.tsv. Keep the original numbered
StartSpot and PlayerName values. Apply the new MatchSeed, UnitCap string,
NoRushOption, Victory, CheatMult and BuildMult strings. Set faction, team and AI in seat order from inputs.tsv.
All other T289 options and template fields stay fixed. cases.tsv limit is
the server stop beat, whereas inputs.tsv cap is the requested UnitCap.
T111 identifies the base template before substituting the stock scenario
and this new configuration. Match and private run pins are in launch.tsv
and pins.tsv. Each final request adds manifestSha256 and replaySha256 to
the launch input in that order. To recover the input hash, omit both and
serialize as two-space indented JSON with a final LF, UTF-8 without BOM.
receipts.tsv gives final file hashes. Pair each untouched recording with
its own request and retain its exact bytes. The recording exchange stays
private at Snn/server/game.scfareplay.

## Evidence and limitations

* Each Snn-live.tsv is the server sequence. Snn.tsv is the fresh reader
  including its diagnostic tail. Compare from zero through the natural end
  inclusive. Snn-reports.tsv lists actual checksum records, routes,
  offsets and prior advance counts. The command hash in Snn-meta.tsv
  concatenates the full post-header records except opcode 3 in native
  order, then takes SHA-256. The authority is source zero. The only other
  commands in these AI games are source selection and one-step advances.
* Snn-events.tsv gives reader outcome event order. Snn-armies.tsv pairs
  final results by army. Under coverage.tsv, sameThroughEnd requires a
  natural finish, equal end beat, computed states and scheduled digests,
  zero lane desyncs and verified per-army outcomes. Strict status also
  checks the native stream. Preserve extra and missing reports, including
  reports outside the live interval. A tail match cannot repair a missing
  report.
* Activity rows are server statistics. The cap column is the last reported
  current cap for that army, which can change as allies are defeated.
  Category counts overlap. Keep the general built total separate. Naval
  counts come from the server's naval category. Neither field water nor a
  file read alone proves movement on water. The offset columns use the
  V2.2 map and army lookup. The selected no-rush setting is in the
  recording header. No direct offset-boundary or unit route instrumentation
  was added.
* diagnostics.tsv uses the pre-existing notice classifier and separate
  count of script-fault warning lines. Classification counts can overlap.
  Preserve warnings on both sides even for a strict stream pass. The
  resource table lists durations in milliseconds and byte lengths.
* This is an original-input server against a fresh original-input reader
  using the pinned scfa-re binaries. Installed provider playback, peer
  exchange and service operation require their own measurements.


## Exposure rows

Snn-exposure.tsv summarizes positive unit model and animation reads for
this game. It retains paths unseen in the 54 T289, five T358 and six T360 readers,
naval or air death clips and experimental providers. Count one earlier
game per exact archive and member path, independent of the number of
reads within that game. T254 action roles and T306 categories classify
the named unit folder. A shared model can serve other actors. A file
read by itself does not prove a firing event, an attachment lookup or a
particular animation phase. Use activity.tsv per case for server counts
and each installed-reader comparison for evidence of divergence.
