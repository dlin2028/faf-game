# T54 · Does prop scale compress the interval between payments?

Use only the generated sim-26 installation, manifest SHA-256 `8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab`. Use the server and reader in the [pinned tool list](../../../reproduction/pins.json) one at a time. Work in fresh private directories with local profiles, an isolated vault and no listener. Use the generated Relay Plain field. Do not mount a reference installation or reuse any private recording.

## Baseline

1. Recreate the [T28 delayed trials](../T28/method.md) dsplit, dturn, osplit, oturn, dhold and ohold from the authored scripts and [public family IDs](../T28/products.tsv). Check the clean script, scenario, match, terrain and save hashes against [T28](../T28/pins.tsv). The builder and provider may differ. Compare historical public observations descriptively only.
2. Run each clean scene live through beat 360. Replay its new recording twice at focus -1 with army 0 view and entry checks. The observed replay samples the public T28 inventory, offers, activity, credits and stores from script tick 10 through 360. Record the D or O parent's typed `GetBlueprint().Display.UniformScale` after creation and before the split. Keep its value private. Export only the decision per family. Never read positions, poses, model contents, layouts, hidden state or unfiltered blueprints.
3. Require recorded input identity, actual generated reads, all 5,334 registration rows in order and an explicit stop. Compare every live state and 50-beat check with the clean reader. Compare clean and observed states, checks, view packets, ordered entries and action markers over the live interval. Reject observer drift, failed checks, missing samples, unverified substitutions and crashes. Record missing reports separately.
4. Count cumulative mass and energy increases after the tick 120 request. Verify matching payment amounts, one payment per request and an empty final inventory. Count script ticks between consecutive credits. Count Moving samples from each credit up to but excluding the next. Test whether all 33 intervals still last three ticks. Keep first credit and the approach before it separate.

## One conditional alternative

For each parent, proceed only if the observed setting is finite, positive, stable and less than one. A setting of one or more rejects the compression premise for that parent. A missing or unstable setting leaves the result open. Use the [T21 setting precedent](../T21/findings.md). Never infer a setting from a gameplay result.

Divide the existing independent spiral radius by the eligible setting once, before building both surface and rig. Keep the seed, angles, root, child IDs, slot order, tree size, other models and rules. Verify the unmodified generator reproduces the installed parent hash first. Use a private generated overlay. No search, per-scene changes or timing adjustments.

Compare the eligible scenes in both arms with their own live, clean and observed readings. Include intact, single, quiet and absent controls, plus a fresh authored case per eligible family reserved before observation. Hold the builder fixed. In the observed script forward each existing commander callback unchanged. Count `OnStartReclaim`, `GetReclaimCosts` and `OnStopReclaim`. Exclude observer quotes. Aggregate start-to-quote and quote-to-stop ticks only when each start and stop encloses exactly one quote. Retain unpaired results as inconclusive. Keep only aggregate counts and times.

An increase in gaps above three ticks with no Moving samples tests sensitivity to spacing. No increase rejects that prediction. A longer delay before the quote with stable quoted time and quote-to-stop duration is consistent with an aim delay. An increase after the quote weakens that explanation. Require the same public amounts, successful work, controls and deterministic replay. Report every regression. A closer match to historical timings alone cannot establish reference compatibility.

## Read the evidence

The [findings](findings.md) compare public gameplay and native agreement separately. Run `node --test results.test.mjs comparison.test.mjs` in this directory. The tests read the approved tables only.

Each entry in [results.json](results.json) covers one live game and its two readers. The top-level digests identify the installation manifest and tool files. The per-run `match`, `terrain`, `save`, `scenario`, `clean`, `observer`, `replay` and `model` fields are SHA-256 file identities. A dash means the parent was unused. The `reads` string follows T28 product order. G denotes an installed generated read, S denotes a private alternative read and a dash means no read.

* `states` and `checks` contain a count and the SHA-256 of the live, clean and observed lanes in order. `views` and `entries` cover the two readers in the same format. Each lane includes complete lines through beat 360, joined with LF and a final LF. The collector verified ordered entries within each packet and compared the complete lines before hashing. Later reader output lies outside the live interval.
* `exit` gives the server, clean reader and observed reader statuses. `mismatches` records the native reader mismatch count after agreement. `reports` lists recorded check beats verified against the server, source and allowed timing. `missing` counts absent reports separately. `unsupportedOwners` counts the project parser's local synthetic owner warnings.
* `warnings` counts startup notices in process order. Each row separates the unavailable application data directory, preference warnings, the empty field's zero-prop message and other warnings.
* `rows` holds public changes in the [T28 column order](../T28/observations.tsv) starting at the tick column. Carry each row forward until the next change or stop. `gaps` gives intervals between payments. `longStill` counts gaps over three ticks with no Moving sample, including the opening tick and excluding the closing tick.
* `work` lists observer availability, starts, quotes, stops, pairing errors, total ticks before the quote, total ticks after the quote and the sum of quoted seconds. Ignore durations if any pairing error occurs.

[Comparison rows](comparison.tsv) count differing public ticks against historical generated groups, historical reference measurements and between the two new arms. The two fresh cases lack historical inputs. Each tick counts once across all public fields. The remaining columns separate the first and last payments, movement and callback totals from differing native samples and publication beats. Entry counts compare ordered packet records by beat, lane and entity identity. Only the first changed type and beat leave the private directory. Type `e2` denotes a prop update.
