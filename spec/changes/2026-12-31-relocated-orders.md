# T506 · Read issued orders on two relocated installations

Extend the [two-reader comparison](../reference/fixtures/L43/method.md)
to the independent sim-107 manifest in [T505](2026-12-31-player-build.md).
Use the existing identity register for production installations. Add
one reader label, `sim-107` with launcher `Independent`, only for the
verified reconstruction digest. Keep the production register separate.
Require the existing full checks of serialized manifest, inventory,
file identities and link count at both ends. Reject a changed digest,
unexpected path, schema, mount or runtime read. No substitution of
production inputs for the independent ones.

## Native and skirmish cases

1. Take the six [L39](../reference/fixtures/L39/pairs.tsv) host and
   guest pairs. Check each complete byte count and SHA-256, header and
   command stream separately. Each writer has its own header. Do not
   normalize the input. Require the same command stream within a pair,
   both authority sources, one move order and the delayed self-destruct
   toggle at the recorded counts of preceding advances. Count these
   command types separately.
2. Add the [L41](../reference/fixtures/L41/findings.md) Relay Plain
   skirmish. Its 22,890 bytes have digest
   `18a12b2b4cf8efb8453738cfd3eec5731343d0299f834a3d7d9f96ebb5de10e1`.
   Expect 2,387 advances, one authority, zero issued orders and 48
   reports. Army 1 loses at 2,301 and army 2 wins at 2,353. End at
   2,383.
3. For each recording use `node tools/compare-replay.mjs native-peer
   FILE LOCAL INDEPENDENT NEW_FOLDER`, switching to `skirmish` for
   L41. Use fresh destinations. Require both T505 pins, the same
   installed field, a full state for each beat through the measured
   end inclusive, a check every 50 beats from zero and one ordered
   report per authority per scheduled check. Compare later samples
   separately. Require identical event order, results per army and
   tails. Verify the file again after all readers close.
4. Report the first missing or unequal input, state, check, authority
   or outcome. Reject a mutation to a digest, report position,
   command count, end, event or later sample. Compare both writers'
   outcomes within each pair. Keep native records, logs and profiles
   private. Publish only measured identities, counts and outcomes.

The headless readers share the pinned scfa-re tool. Both installations
are local. This test exercises command playback and independent content
reconstruction on two authored maps. It leaves service admission and
ordinary FAF 3840 client exchange open.

## When a historical writer differs

L41 was written on sim-32. Keep that recording intact even if the
new content agrees internally and disagrees with its writer. Compare
the previously qualified sim-32 and sim-34 state and check files
with fresh Historical sim-100 and sim-106 reads and both T505 reads.
Use the same pinned headless inputs. A new state, report, event or
terminal regression requires investigation before player promotion.
If a prior release already exhibits the mismatch, identify that
history and keep the old installation available for that recording.

Use fresh isolated overlays of independent generated data to test
a specific suspected cause only. Retain prior hashes and do not
change a published build. Avoid attributing equal tick numbers to
a common cause without a controlled reproduction. Never weaken
the report checks or replay authority requirements to admit an
old recording.

## Named checksum diagnostics

Both relocated readers and Historical sim-100 and sim-106 report
46 unequal stored checks for the L41 skirmish. The warning carries
the recording's authority name, which the server-only diagnostic
parser rejected. For a skirmish, accept a named warning only when
its exact suffix identifies the source of a recorded checksum at
that beat with the identical stored digest. Compare the label as
literal text, including punctuation. Reject control characters,
an absent source, changed digest, incorrect beat, missing line or
reordered mirror. Do not publish names in the receipt. Retain the
existing server form and separate native, state, digest, authority
and end checks. A well-formed mismatch remains a failure.
