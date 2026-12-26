# Applying a later set of shape records

The [first independent build](reproduction/README.md) used the sim-20 tables. Keep those two inputs and its results unchanged. Later editions can replace a complete record or add a new path. They do not remove a design. Every edition is cumulative relative to sim-20 and requires just one change file, not any intermediate releases.

1. Read the base `meshes.jsonl` and `clips.jsonl` using [the design format](README.md). Normalize line endings to LF. Retain exactly one terminal LF. Do not parse and reserialize numbers when comparing the design inputs. In particular, retain minus zero.
2. Apply the selected edition's `changes.jsonl` in ascending ASCII path order. A row with an SCM path replaces the complete mesh at that path or inserts a new mesh. An SCA does the same for a clip. Reject duplicates, rows identical to the base, fields from a different family, unknown file types, unsafe paths, empty rows and malformed input.
3. Sort each resulting family by path, retaining the exact text of every selected row. Join with LF and finish with one LF. Check both SHA-256 values and record counts against the edition. The [independent encoder](reproduction/reproduce.mjs) consumes the two resulting tables in the same order as before.
4. Require the complete list of generated paths, byte sizes and SHA-256 results to match the new build. Compare every unchanged row with the historical results too. The authoring tools can propose a change file and inspect their own output. An independent result must use only these design records and the encoder. A rerun on new data is a regression test. It does not imply a second independent author reviewed the update.

A change in a model can affect simulation. A byte comparison with the project's models measures reproducibility only. It cannot predict a stock game result.
