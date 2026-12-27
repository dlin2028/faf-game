# Research queue

Read [GOAL.md](GOAL.md), [STATE.md](STATE.md) and the scoped
[evidence index](KNOWLEDGE.md) first. This page orders open questions.
Leave owned and queued trials running. Work on independent questions
while a trial is pending. A proposal below is a research direction.
Write the exact fixture and admission criteria before running it.

## 1. What do the original multiplayer maps supply?

**M1 · Can a desktop replay qualify without the recorded warnings?**
[Both local roles](reference/fixtures/L30/findings.md) reproduced
the earlier [reader results](reference/fixtures/L29/findings.md)
with one original field. One preflight missed a texture fault.
Separate missing required textures, optional probes with a valid
fallback and receiver timing. [T93](reference/fixtures/T93/README.md) established positive use
for [D11](reference/fixtures/D11/README.md). Test the affected recordings on an isolated
candidate with unchanged simulation inputs. Predict the same results,
no missing required texture and no new fault. Stop before a live game
on an unresolved preflight. Check every log with a second parser.

**M2 · Does the map-only result transfer?** The [T89 survey](reference/fixtures/T89/survey.md)
reproduced the predicted onset and count for every start. The five
[pilot substitutions](reference/fixtures/T89/findings.md) isolated
the effect on this build. A new seed, roster or authored site is
still an independent test. Start with M2a.

**M2a · Does the removal effect transfer to another beat?**
[T97](reference/fixtures/T97/findings.md) separated a removal at 250
from a credit or idle beat. Shift the queue by 50 ticks while keeping
the split fixed. Predict a single changed check at 300 if sampling the
removal matters, at 250 if the earlier timing is special. Reserve an
adjacent credit phase. Check for equality of work, stores, child
lifetimes and commands relative to the order. Stop on any changed
control or extra difference. Never recover original arrangements.

**M3 · What does the initial state measure?**
[T92](reference/fixtures/T92/findings.md) separates a remote water
effect from a resource marker effect. [T94](reference/fixtures/T94/findings.md)
found the same partitions for initial state and navigation. The
stronger held prediction failed. Retire the water grid. A useful
new test would compare the stages of navigation initialization and
state publication on the already defined inputs with an independent
observer. If counts are incidental, a different state might precede
navigation. Require the ordinary unobserved stream to remain equal.
Stop if that comparison needs new engine behavior or private map
reconstruction.

## 2. Which shared mechanisms explain simulation differences?

**D1 · Does the consumer select which rounding reaches play?**
[T96](reference/fixtures/T96/findings.md) confirmed transfer on a
moving fork, including the held change. Take a fresh control and
switch only the consumer to the plain path. Predict one additional
negative step at the attachment and after release. A changed owner,
mixed timing or altered recording keys invalidates the comparison.
Check every published entry against the observed ID using
[the corrected reader](reference/fixtures/T96/reader.md). Confirm
the effect on an unrelated actor before applying it more broadly.

**D2 · When does a controller change become observable?**
[T90](reference/fixtures/T90/review.md) distinguished an active key,
a held identity, masking and omission with identical state and view
streams on one fixture. Compare an unused active key to a key on
the attachment path. Require the same inputs outside the authored
motion. Predict a difference in the consumer only for the latter.
A stale sample, changed registration or uncontrolled clip stops
the comparison. Keep required motion active. [T88](reference/fixtures/T88/findings.md)
rejected the earlier constant samples on the production paths.

## 3. Do the recording and settings results hold?

**R1 · Producer timing.** [T73](reference/fixtures/T73/findings.md)
placed 12,344 reports correctly in full-capacity games. The changed
server executable and the option are confounded. A narrower falsifier
uses the same private executable with the option off on an earlier
missing and an earlier extra case. One late report would reject an
unconditional build fix. An unchanged end and equal live streams
are required even with complete reports. Stop on a gameplay change
or failed admission. Keep the independent raw scanner as a second
check. No release or peer protocol change follows from this test.

**R2 · Version or nondeterminism.** [T81](reference/fixtures/T81/findings.md)
separated equality during playback from sensitivity to the edition.
Compare T86 with T81. Check the first changed scheduled beat and the
size prediction independently. Preserve every exception. Stop on
an unequal setup or absent outcome. Repeat the earliest case in
isolation on both editions to distinguish scheduling from content.

**R3 · Option interactions.** Let the T67 assessor finish the frozen
pair schedule. Separate repeated setup or script failures from
time limits and genuine state divergence. Reopen both single-factor
controls and a held-out combination before generalizing. Do not start
another copy of this queue.

## 4. What can establish real lobby interoperability?

**P1 · Supported launch path.** L28 distinguishes automatic controller,
ordinary custom mode and service pairing. Verify a supported FAF 3840
selection and eligible client path independently, with ordinary
authorization intact. A signed-in approved service match has separate
requirements under [S3 and S5](GOAL.md#acceptance-criteria). Until then
use only offline or private local tests, with no contact with players or
public services. Reject selection by an override or a different revision.
Any later success needs a separate opposite-role result and intact
cross-replays. No local success can stand in for that observation.
