# Sim-33 · Add 19 desktop textures

This opt-in experiment tests the [T93 observations](../../reference/fixtures/T93/README.md).
Its parent and complete model definition are [sim-32](../../forms/sim-32/edition.json).
Keep its engine, all nine FAF 3840 packages, mount order, 61 scenarios,
launcher, map names and model bytes. The default production selector
remains sim-32. No expansion of the supported map set follows.

## Specification before assembly

* The production inventory, content checker and package commands accept
  one optional leading `--edition sim-32` or `--edition sim-33`.
  Reject a missing argument, a repeated selector or a different edition.
  Keep the earlier reconstruction programs' edition defaults and supported
  versions. Add sim-33 as an explicit trailing selector in the isolated
  assembler and a leading selector in its desktop installer.
* For sim-33 append D11 after D10 in both texture admission and trace
  processing. Use [the screened tables and rejection rules](../../reference/fixtures/D11/README.md).
  Require the evidence digest before compilation. Validate the inventory
  by comparing all names, roles, sources and layouts. For the two older
  files set role to load and record the promotion source. Preserve their
  introducing table, measurements and drawing code. Expect 5,257 new-provider
  entries and 656 retained entries. All counts except generated file
  count and DDS roles must equal the earlier profile.
* Add each of the 19 load records once, with the D11 source and recorded
  seats. Pass only these records to [Tidewatch](tidewatch.mjs) using
  the parent Raster API. Apply [the addendum](TIDEWATCH-ADDENDUM.md)
  after [the main recipe](TIDEWATCH.md). Reject every unrecognized
  tuple before surface allocation. Use the unchanged [DDS contract](../README.md).
  Compare every level to an independent encoder and the
  [image ledger](images.tsv). Neither renderer receives original art.
* Keep the parent file list and append those 19 DDS paths under
  `content`. Preserve the parent manifest structure, revision and
  ASCII record order. Reject earlier manifests under this selector,
  including a mixture of old and new contents. Require 6,500 regular
  files excluding the manifest. Every earlier file must survive unchanged.
  No emitted path can be an alias, fallback or overlay of a retained file.
* For the [independent reconstruction](../../reproduction/sim-32.md) add
  just the two D11 texture TSV inputs and the drawing module to the 34
  parent brief files. Keep the drawing module in `paint/d11` next to the
  `paint/art` directory. Supply no reader observations, expected ledger,
  production files, private assets or old outputs to this writer. Apply
  the two exact role changes, merge new names in ASCII order, use the
  independent Raster and encoder, and repeat in another fresh directory.
  Expect 6,295 generated files totaling 2,667,240,233 bytes. Compare
  both outputs against each other and the corresponding production files.
* For installation, verify the full sim-32 ledger and each previous
  replacement before adding a second sorted table of 19 distinct,
  non-map DDS additions. Use the independent ledger's existing path,
  byte and hash fields, 3,160,248 bytes in all. Reject an overwrite or
  any change to a prior file. Pin the new table, complete ledger and
  install manifest separately. Add the 191 declared dependencies
  for a total of 6,486 files and 3,467,030,566 bytes before the manifest.
  Check a relocated tree and list scenarios. A manifest generated
  by a trial cannot serve as its own independent expected result.

## What would disprove the proposal?

The matched materials could be necessary, optional, or served via a
second lookup. Prove actual data use separately from clean logs and
matched simulation results. First replay the affected recordings with
fresh profiles on the independent candidate and retained controls.
Repeat the isolated menu prefix. Withhold one confirmed stable winner
in a separate, identified diagnostic. If the absence is invisible,
investigate alternate mounts before attributing an improvement.
Never skip the ordinary client integrity checks.

Reject promotion on any new warning class, bad provider, changed
input, mismatched result, unexplained missing path or divergent
comparison. Keep the unresolved energy alert and receiver timing
separate. Do not move to another mixed match on an unresolved
preflight. Original-map controls cannot demonstrate standalone or
service compatibility. Preserve the previous installation.
